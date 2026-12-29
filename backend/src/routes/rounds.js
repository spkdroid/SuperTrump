const router = require('express').Router();
const { pool } = require('../db');
const { calculateScores, resolveBidType } = require('../scoring');
const { requireUser, requireAdmin, canManageGame } = require('../middleware/auth');
const { publishGameEvent } = require('../live-events');

// Round creation lives in games.js -> POST /api/games/:id/rounds.
// This router handles individual round look-up, edit, and undo.

function denyIfCannotManage(req, res, game) {
  if (!game) {
    res.status(404).json({ error: 'Round not found' });
    return true;
  }

  if (!canManageGame(req.authUser, game.owner_user_id)) {
    res.status(403).json({ error: 'Only the game owner or admin can modify this game' });
    return true;
  }

  return false;
}

function normalizeIds(ids) {
  if (!Array.isArray(ids)) return null;
  const normalized = [...new Set(
    ids
      .map((id) => Number.parseInt(id, 10))
      .filter((id) => Number.isInteger(id) && id > 0)
  )];
  return normalized.length === ids.length ? normalized : null;
}

function inferLastRoundMultiplier(round, partnerCount) {
  const bidWon = Boolean(round.bid_won);
  const normal = calculateScores(
    Number(round.bid_amount),
    round.bid_type,
    bidWon,
    partnerCount,
    false
  );
  const doubled = calculateScores(
    Number(round.bid_amount),
    round.bid_type,
    bidWon,
    partnerCount,
    true
  );

  return round.bidder_score === doubled.bidderScore &&
    round.bidder_score !== normal.bidderScore;
}

// GET /api/rounds/:id
router.get('/:id', async (req, res, next) => {
  try {
    const rRes = await pool.query('SELECT * FROM rounds WHERE id = $1', [req.params.id]);
    if (!rRes.rows.length) return res.status(404).json({ error: 'Round not found' });
    const rpRes = await pool.query(
      `SELECT rp.*, p.name AS player_name, p.avatar_color
       FROM round_players rp JOIN players p ON p.id = rp.player_id
       WHERE rp.round_id = $1 ORDER BY rp.role`,
      [req.params.id]
    );
    res.json({ ...rRes.rows[0], participants: rpRes.rows });
  } catch (err) { next(err); }
});

// PUT /api/rounds/:id - edit a saved round and rebalance scores
router.put('/:id', requireUser, async (req, res, next) => {
  try {
    const roundRes = await pool.query(
      `SELECT r.*, g.owner_user_id, g.status
       FROM rounds r
       JOIN games g ON g.id = r.game_id
       WHERE r.id = $1`,
      [req.params.id]
    );
    const existingRound = roundRes.rows[0];
    if (denyIfCannotManage(req, res, existingRound)) return;
    if (existingRound.status !== 'active') {
      return res.status(400).json({ error: 'Rounds can only be edited while the game is active' });
    }

    const {
      bidderId, bidAmount, bidType: requestedType, trumpSuit,
      partnerIds, opponentIds,
      pointsWonByBiddingTeam, partnerCardsAsked, notes, isLastRound,
    } = req.body;

    if (!bidderId) return res.status(400).json({ error: 'bidderId is required' });
    const bid = parseInt(bidAmount, 10);
    if (isNaN(bid) || bid < 28 || bid > 56) {
      return res.status(400).json({ error: 'bidAmount must be between 28 and 56' });
    }
    if (!requestedType) return res.status(400).json({ error: 'bidType is required' });

    const bidType = resolveBidType(bid, requestedType);
    const nextPartnerIds = normalizeIds(partnerIds);
    const nextOpponentIds = normalizeIds(opponentIds);
    if (!nextPartnerIds) return res.status(400).json({ error: 'partnerIds must be an array of unique numeric IDs' });
    if (!nextOpponentIds) return res.status(400).json({ error: 'opponentIds must be an array of unique numeric IDs' });

    const pts = parseInt(pointsWonByBiddingTeam, 10);
    if (isNaN(pts) || pts < 0 || pts > 56) {
      return res.status(400).json({ error: 'pointsWonByBiddingTeam must be 0-56' });
    }

    const allIds = [Number.parseInt(bidderId, 10), ...nextPartnerIds, ...nextOpponentIds];
    if (new Set(allIds).size !== allIds.length) {
      return res.status(400).json({ error: 'A player can only appear once in a round' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const gamePlayersRes = await client.query(
        `SELECT player_id FROM game_players WHERE game_id = $1`,
        [existingRound.game_id]
      );
      const gamePlayerIds = new Set(gamePlayersRes.rows.map((row) => Number(row.player_id)));
      if (allIds.some((id) => !gamePlayerIds.has(Number(id))) || allIds.length !== gamePlayerIds.size) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Round participants must match the game players' });
      }

      const oldPlayersRes = await client.query(
        `SELECT player_id, role, score FROM round_players WHERE round_id = $1`,
        [existingRound.id]
      );
      const oldPlayers = oldPlayersRes.rows;
      const oldPartnerCount = oldPlayers.filter((row) => row.role === 'partner').length;
      const preserveLastRound = typeof isLastRound === 'boolean'
        ? isLastRound
        : inferLastRoundMultiplier(existingRound, oldPartnerCount);

      for (const player of oldPlayers) {
        await client.query(
          `UPDATE game_players SET current_score = current_score - $1
           WHERE game_id = $2 AND player_id = $3`,
          [player.score, existingRound.game_id, player.player_id]
        );
      }

      await client.query(
        `UPDATE players SET
           rounds_played        = GREATEST(0, rounds_played - 1),
           rounds_as_bidder     = GREATEST(0, rounds_as_bidder - 1),
           rounds_won_as_bidder = GREATEST(0, rounds_won_as_bidder - $1),
           updated_at = NOW()
         WHERE id = $2`,
        [existingRound.bid_won ? 1 : 0, existingRound.bidder_id]
      );

      for (const player of oldPlayers) {
        if (player.player_id !== existingRound.bidder_id) {
          await client.query(
            `UPDATE players SET rounds_played = GREATEST(0, rounds_played - 1), updated_at = NOW()
             WHERE id = $1`,
            [player.player_id]
          );
        }
      }

      const bidWon = pts >= bid;
      const { bidderScore, partnerScoreEach, partnerTotalScore } =
        calculateScores(bid, bidType, bidWon, nextPartnerIds.length, preserveLastRound);

      const updatedRoundRes = await client.query(
        `UPDATE rounds
         SET bidder_id = $1,
             bid_amount = $2,
             bid_type = $3,
             trump_suit = $4,
             partner_cards_asked = $5,
             points_won_by_bidding_team = $6,
             bid_won = $7,
             bidder_score = $8,
             partner_score_each = $9,
             partner_total_score = $10,
             notes = $11
         WHERE id = $12
         RETURNING *`,
        [
          bidderId, bid, bidType, trumpSuit || null,
          partnerCardsAsked || null, pts, bidWon,
          bidderScore, partnerScoreEach, partnerTotalScore,
          notes || null, existingRound.id,
        ]
      );

      await client.query(`DELETE FROM round_players WHERE round_id = $1`, [existingRound.id]);

      const insertRP = (pid, team, role, score) =>
        client.query(
          `INSERT INTO round_players (round_id, player_id, game_id, team, role, score)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [existingRound.id, pid, existingRound.game_id, team, role, score]
        );

      await insertRP(bidderId, 'bidding', 'bidder', bidderScore);
      for (const pid of nextPartnerIds) await insertRP(pid, 'bidding', 'partner', partnerScoreEach);
      for (const pid of nextOpponentIds) await insertRP(pid, 'opposing', 'opponent', 0);

      await client.query(
        `UPDATE game_players SET current_score = current_score + $1
         WHERE game_id = $2 AND player_id = $3`,
        [bidderScore, existingRound.game_id, bidderId]
      );
      for (const pid of nextPartnerIds) {
        await client.query(
          `UPDATE game_players SET current_score = current_score + $1
           WHERE game_id = $2 AND player_id = $3`,
          [partnerScoreEach, existingRound.game_id, pid]
        );
      }

      await client.query(
        `UPDATE players SET
           rounds_played        = rounds_played + 1,
           rounds_as_bidder     = rounds_as_bidder + 1,
           rounds_won_as_bidder = rounds_won_as_bidder + $1,
           updated_at = NOW()
         WHERE id = $2`,
        [bidWon ? 1 : 0, bidderId]
      );
      for (const pid of [...nextPartnerIds, ...nextOpponentIds]) {
        await client.query(
          `UPDATE players SET rounds_played = rounds_played + 1, updated_at = NOW() WHERE id = $1`,
          [pid]
        );
      }

      await client.query(
        `UPDATE games SET updated_at = NOW() WHERE id = $1`,
        [existingRound.game_id]
      );

      const bidderRes = await client.query(
        `SELECT name FROM players WHERE id = $1`,
        [bidderId]
      );

      await client.query('COMMIT');

      const round = updatedRoundRes.rows[0];
      publishGameEvent(existingRound.game_id, {
        type: 'round_updated',
        title: `Round ${existingRound.round_number} updated`,
        subtitle: `${bidderRes.rows[0]?.name || 'Bidder'} bid ${bid} ${bidType}`,
        round_id: round.id,
        round_number: existingRound.round_number,
        bid_amount: bid,
        bid_type: bidType,
        bid_won: bidWon,
        bidder_id: bidderId,
        bidder_name: bidderRes.rows[0]?.name || null,
        points_won_by_bidding_team: pts,
        round,
      });
      res.json(round);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rounds/:id  - undo a round and reverse all scores
router.delete('/:id', requireUser, requireAdmin, async (req, res, next) => {
  try {
    const rRes = await pool.query(
      `SELECT r.*, g.owner_user_id
       FROM rounds r
       JOIN games g ON g.id = r.game_id
       WHERE r.id = $1`,
      [req.params.id]
    );
    if (!rRes.rows.length) return res.status(404).json({ error: 'Round not found' });

    const round = rRes.rows[0];
    const rpRes = await pool.query(
      'SELECT player_id, score FROM round_players WHERE round_id = $1',
      [req.params.id]
    );

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (const rp of rpRes.rows) {
        await client.query(
          `UPDATE game_players SET current_score = current_score - $1
           WHERE game_id = $2 AND player_id = $3`,
          [rp.score, round.game_id, rp.player_id]
        );
      }

      await client.query(
        `UPDATE players SET
           rounds_played        = GREATEST(0, rounds_played - 1),
           rounds_as_bidder     = GREATEST(0, rounds_as_bidder - 1),
           rounds_won_as_bidder = GREATEST(0, rounds_won_as_bidder - $1),
           updated_at = NOW()
         WHERE id = $2`,
        [round.bid_won ? 1 : 0, round.bidder_id]
      );

      for (const rp of rpRes.rows) {
        if (rp.player_id !== round.bidder_id) {
          await client.query(
            `UPDATE players SET rounds_played = GREATEST(0, rounds_played - 1), updated_at = NOW() WHERE id = $1`,
            [rp.player_id]
          );
        }
      }

      await client.query('DELETE FROM rounds WHERE id = $1', [req.params.id]);

      await client.query(
        `UPDATE games SET current_round = (
           SELECT COALESCE(MAX(round_number), 0) FROM rounds WHERE game_id = $1
         ), updated_at = NOW() WHERE id = $1`,
        [round.game_id]
      );

      await client.query('COMMIT');
      publishGameEvent(round.game_id, {
        type: 'round_deleted',
        title: `Round ${round.round_number} undone`,
        subtitle: `Bid ${round.bid_amount} reversed`,
        round_id: round.id,
        round_number: round.round_number,
        bid_amount: round.bid_amount,
        bid_won: round.bid_won,
      });
      res.json({ message: 'Round deleted and scores reversed' });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
