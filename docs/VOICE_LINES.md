# Round Announcer Voice Lines

After each new round is saved, the app announces who won it. Player names and
phrases are recorded as separate clips, and the app joins them during playback.

- **Voice:** Liam (ElevenLabs), American English, calm and casual, recorded with the `eleven_v3` model
- **Format:** MP3, mono, 48 kbps, with silence trimmed and volume matched
- **Files:** `frontend/src/assets/voice/`
- **Text used by the app:** `frontend/src/utils/voice-lines.js`

## How an announcement is built

1. **The result:** an opening line, then the bidder and partners. They are named
   whether the bid is won or lost. The other team is never named.
   > "Bid made. Round goes to... Madhu R, Sunil and Doss."

   > "Bid lost. Tough one for... Madhu R, Sunil and Doss."
2. **The next round:** who bids first and who deals, from the app's "Deal & play
   order" list. The first player on the list bids first. The last one deals.
   > "Next round. Bidding first... Mani. And the dealer is... Kumar. Let's play."

The next round is not announced after the last round of a game, or if the first
bidder or dealer has no recording. Opening lines are picked at random.

## Bid won

| File | Line |
|---|---|
| `won-1.mp3` | Bid made. Round goes to... |
| `won-2.mp3` | That's a win for... |
| `won-3.mp3` | Nice bid from... |

## Bid lost

| File | Line |
|---|---|
| `lost-1.mp3` | Bid lost. Tough one for... |
| `lost-2.mp3` | That's a loss for... |
| `lost-3.mp3` | Not this time for... |

## Joining word

| File | Line |
|---|---|
| `and.mp3` | and |

## Next round

| File | Line |
|---|---|
| `next.mp3` | Next round. Bidding first... |
| `dealer.mp3` | And the dealer is... |
| `start.mp3` | Let's play. |

## Team lines

Used without names when the bidder or a partner has no recording, such as a new player.

| File | Line |
|---|---|
| `team-won.mp3` | Bid made. The bidding team wins the round. |
| `team-lost.mp3` | Bid lost. The bidding team loses the round. |

## Player names

| File | Name |
|---|---|
| `name-madhu-r.mp3` | Madhu R |
| `name-vijayalingam.mp3` | Vijayalingam |
| `name-sunil.mp3` | Sunil |
| `name-mani.mp3` | Mani |
| `name-sivakumar.mp3` | Sivakumar |
| `name-sezhian.mp3` | Sezhian |
| `name-nataraj.mp3` | Nataraj |
| `name-singaravelan.mp3` | Singaravelan |
| `name-kumar.mp3` | Kumar |
| `name-ponnusamy.mp3` | Ponnusamy |
| `name-gururaj.mp3` | Gururaj |
| `name-malar.mp3` | Malar |
| `name-nagarajan.mp3` | Nagarajan |
| `name-doss.mp3` | Doss |
| `name-iyenar.mp3` | Iyenar |
| `name-elango.mp3` | Elango |
| `name-madhu-m.mp3` | Madhu M |
| `name-govindarajan.mp3` | Govindarajan |

## Changing or adding a recording

You need Node, ffmpeg and an ElevenLabs API key. The key is only used for
recording. Never commit it; the app itself does not need it.

- **Fix a pronunciation:** change how the name is spelled in `SAY_AS` in
  `scripts/record-voice.mjs`, then re-record that clip:

  ```bash
  ELEVENLABS_API_KEY=your_key node scripts/record-voice.mjs name-mani
  ```

- **Add a player:** add the name to `PLAYER_NAMES` in
  `frontend/src/utils/voice-lines.js`, exactly as it appears in the app. Add it
  to the table above, then record the missing clip:

  ```bash
  ELEVENLABS_API_KEY=your_key node scripts/record-voice.mjs
  ```

Then run `node --test tests/*.mjs` to check that every line is recorded and
listed here.
