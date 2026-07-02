function toInt(value, fallback = 0) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getTrophyCount(player) {
  const totalScore = toInt(player.total_score);
  const gamesWon = toInt(player.games_won);
  const roundsAsBidder = toInt(player.rounds_as_bidder);
  const roundsPlayed = toInt(player.rounds_played);

  return [
    totalScore >= 100,
    totalScore >= 250,
    totalScore >= 500,
    totalScore >= 1000,
    gamesWon >= 1,
    gamesWon >= 5,
    gamesWon >= 10,
    gamesWon >= 25,
    roundsAsBidder >= 5,
    roundsAsBidder >= 15,
    roundsAsBidder >= 30,
    roundsPlayed >= 10,
    roundsPlayed >= 25,
    roundsPlayed >= 50,
  ].filter(Boolean).length;
}

function getRankTitle(trophyCount) {
  if (trophyCount >= 13) return 'Legend';
  if (trophyCount >= 10) return 'Diamond';
  if (trophyCount >= 7) return 'Platinum';
  if (trophyCount >= 4) return 'Gold';
  if (trophyCount >= 2) return 'Silver';
  return 'Bronze';
}

function getBadgeMeta(trophyCount) {
  const tier = getRankTitle(trophyCount);
  const meta = {
    Bronze:   { icon: 'mdi-medal-outline', color: 'brown-darken-1' },
    Silver:   { icon: 'mdi-shield-star-outline', color: 'blue-grey' },
    Gold:     { icon: 'mdi-trophy-outline', color: 'amber-darken-2' },
    Platinum: { icon: 'mdi-crown-outline', color: 'primary' },
    Diamond:  { icon: 'mdi-diamond-stone', color: 'info' },
    Legend:   { icon: 'mdi-fire', color: 'secondary' },
  }[tier];

  return {
    badge_title: tier,
    badge_icon: meta.icon,
    badge_color: meta.color,
  };
}

function decoratePlayer(player, rank = null) {
  const trophy_count = getTrophyCount(player);
  const badge = getBadgeMeta(trophy_count);

  return {
    ...player,
    rank: rank ?? player.rank ?? null,
    trophy_count,
    rank_title: badge.badge_title,
    badge_icon: badge.badge_icon,
    badge_color: badge.badge_color,
  };
}

function comparePlayers(a, b) {
  return (
    toInt(b.trophy_count) - toInt(a.trophy_count) ||
    toInt(b.total_score) - toInt(a.total_score) ||
    toInt(b.games_won) - toInt(a.games_won) ||
    String(a.name || '').localeCompare(String(b.name || ''))
  );
}

module.exports = {
  comparePlayers,
  decoratePlayer,
  getBadgeMeta,
  getRankTitle,
  getTrophyCount,
};
