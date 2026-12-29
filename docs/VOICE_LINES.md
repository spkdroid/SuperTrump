# Round Announcer Voice Lines

After each new round is saved, the app announces who won it. Player names and
phrases are recorded as separate clips, and the app joins them during playback.

- **Voice:** Liam (ElevenLabs), American English, recorded with the expressive `eleven_v3` model as casual sports commentary
- **Format:** MP3, mono, 48 kbps, with silence trimmed and volume matched
- **Files:** `frontend/src/assets/voice/`
- **Text used by the app:** `frontend/src/utils/voice-lines.js`

## How an announcement is built

1. **The result**
   - **Bid made:** an opening line, the bidder and partners, and a closing line.
     > "Yes! They got it! That round goes to... Madhu R! Sunil! and Doss! Let's go!"
   - **Bid lost:** one short line. No player names are read out.
     > "Ooh, not today! The bid's busted! The defense takes it!"
2. **The next round:** who bids first and who deals, from the app's "Deal & play
   order" list. The first player on the list bids first. The last one deals.
     > "Okay, next round! First to bid... Mani! And dealing this one... Kumar! Cards out, let's play!"

The next round is not announced after the last round of a game. Lines with
several versions are picked at random.

## Opening lines: bid made

| File | Line |
|---|---|
| `won-1.mp3` | Yes! They got it! That round goes to... |
| `won-2.mp3` | Called it, and nailed it! Nice work from... |
| `won-3.mp3` | Oh, what a hand! Give it up for... |

## Bid lost

| File | Line |
|---|---|
| `lost-1.mp3` | Ooh, not today! The bid's busted! The defense takes it! |
| `lost-2.mp3` | Denied! Get that out of here! What a stop by the defense! |
| `lost-3.mp3` | Oh no, they came up short! Tough break for the bidding team! |

## Joining word and closing lines

| File | Line |
|---|---|
| `and.mp3` | and |
| `outro-1.mp3` | Let's go! |
| `outro-2.mp3` | Nice job, guys! |
| `outro-3.mp3` | How about that! |

## Next round

| File | Line |
|---|---|
| `next-1.mp3` | Okay, next round! First to bid... |
| `next-2.mp3` | Here we go again! Kicking off the bidding... |
| `next-3.mp3` | All right, new round! Bidding first... |
| `dealer.mp3` | And dealing this one... |
| `start-1.mp3` | Cards out, let's play! |
| `start-2.mp3` | Deal them up, here we go! |
| `start-3.mp3` | Game on, everybody! |

The next round call is skipped if the first bidder or the dealer has no recording.

## Team line

Used without names when a winner has no recording, such as a new player.

| File | Line |
|---|---|
| `team-won.mp3` | Yes! They got it! The bidding team takes the round! |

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
