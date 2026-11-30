<p align="left"><img src="public/logo.svg" alt="Bharosa Vaani - Aap boliye, hum likhenge" width="380"></p>

# Bharosa Vaani

**Aap boliye, hum likhenge.** You speak, we write it down.
(भरोसा वाणी · ভরসা বাণী · "the voice you can trust")

Bharosa Vaani is a voice-first web app for OPD registration at a crowded clinic counter. Instead of filling the registration slip by hand, the patient speaks. The app asks one question at a time in Bengali, Hindi or English, reads every answer back, and waits for a "yes" before it writes anything down. At the end it shows a clean one-page slip that the counter can print for the doctor.

Built for the India Runs on Voice hackathon (Scaler x Wispr Flow), Round 2, theme: Healthcare access.

> **Intake only.** Bharosa Vaani never names a disease, never guesses a cause and never suggests a medicine or a treatment. It writes down what the patient said, in the patient's own words, and nothing else.

> **A prototype, not an official government service.** The look is a plain public-service style, but this app is not made, approved or endorsed by any government body, ministry or health scheme. It uses no government emblem or scheme logo. All artwork, including the logo, is original.

## Run it

### With Docker (one command)

```bash
docker compose up
```

Then open <http://localhost:3000>. No secret keys and no `.env` file are needed. There is nothing to configure.

### Without Docker

You need Node.js 18 or newer. There are no packages to install.

```bash
node server.js
```

Then open <http://localhost:3000>. To use another port: `PORT=8080 node server.js`.

### Which browser

Use **Chrome or Edge**. They are the browsers that can listen through the Web Speech API. In other browsers the app still runs, but it switches to a typed-answer box.

The microphone only works on `https://` or on `http://localhost`. This is a browser rule, not ours. If you open the app on a plain `http://` address from another machine, the app tells you so and switches to the typed-answer box. The **Watch a demo** button works everywhere.

## No microphone? Watch the demo

The first screen has a **Watch a demo** button. It plays one scripted sample conversation from the first question to the finished slip, in English, Hindi or Bengali. It runs through exactly the same code as a real conversation: each sample answer is fed in as if the microphone had heard it. **Skip to the slip** jumps to the end.

The sample patient is invented and the slip is marked as a demo sample.

## How a conversation goes

1. **Language.** The first screen greets in Bengali, Hindi and English. Tap a language, or tap the microphone line and say "Bangla", "Hindi" or "English". The language can also be changed later from the header without losing the answers.
2. **Eight questions, one at a time.** Name, age, gender, village or area, the main problem in the patient's own words, since how many days, medicines being taken now, and any known allergy.
3. **Read-back after every answer.** "I heard, Rina Das. Is that right? Say yes or no." Yes moves on. No asks the same question again. Yes and No can also be tapped.
4. **Review.** All eight answers are read back together. Say "yes", or say what to change ("change the age"), or tap **Change** next to a line.
5. **The slip.** A printable page with a token number, date and time, and the answers exactly as they were spoken. The token number is also spoken. **Print or save the slip** opens the browser's print window (choose "Save as PDF" to keep a file). It prints on one A5 page.

These spoken commands work at any step, in all three languages: **repeat**, **go back**, **start again**. The whole reply has to be the command, so a complaint like "back pain" is treated as an answer and not as "go back".

### The "Tell the doctor first" box

If the patient's main-problem sentence contains a phrase from a short fixed list (chest pain, trouble breathing, heavy bleeding, fainting or unconscious, fits, in three languages), the slip shows a box at the top that repeats that phrase so the counter can show the doctor first.

This is a **plain keyword match, not medical triage**. It does not judge how serious anything is, and it will miss anything phrased differently. The list lives in `RED_FLAGS` in `public/js/config.js` and **must be reviewed by a doctor before any real use**.

## What changed in version 2

- **New name, tagline and logo.** The product is now Bharosa Vaani. The name, tagline and descriptor live in one object, `BRAND`, at the top of `public/js/config.js`.
- **A recorded voice for every fixed sentence.** The greeting, the eight questions (full and short versions), the confirmations and the error messages are played from 132 small audio clips in `public/audio/` (44 per language, 2.7 MB in total), so they sound the same on every device, even one with no Hindi or Bengali voice installed.
- **A better device voice for the rest.** The patient's own answer cannot be pre-recorded, so it is read back by the device's voice. The app now scores every installed voice and picks the best one instead of the browser's default (see "How the voice works").
- **Wording rewritten for speech.** Warmer, shorter sentences in the polite form; no slashes, brackets or digits inside spoken Hindi and Bengali; numbers spoken as number words in the patient's language.
- **A new look.** Blue and white public-service style, original illustrations and icons, a progress stepper, an animated microphone with a listening waveform, a success state, and a redesigned printable slip.
- **Voice settings.** The **Voice** button in the header shows which voice is in use, lets you pick another, and plays a sample.
- **Language switch in the header**, usable in the middle of a conversation.

Everything from version 1 is still there: intake only, demo mode, typed fallback, tap Yes/No, the spoken commands, and every failure path in the table below.

## How the voice works

Each sentence the app says is made of parts:

| Part | Spoken by |
| --- | --- |
| Fixed words: questions, "I heard,", "Is that right?", messages | A recorded clip from `public/audio/<language>/` |
| The patient's own answer, and the token number | The device's speech voice (Web Speech API) |
| A clip that is missing or will not play | The device's speech voice says the same words |
| No device voice for the language | The recorded parts still play; the answer is shown on screen, and a message says it could not be read aloud |
| Neither works | Text only, with a short reading pause, and a message says so |

**The recorded clips were made by a text-to-speech tool when the app was built, not by a human speaker.** The voice is a calm female voice with an Indian accent. The tool lists that voice for English; Hindi and Bengali came out of the same voice, so their accent and pronunciation may be imperfect. See "What has been tested" for what was and was not checked. The clips are plain mp3 files, shipped in the repository; nothing is generated and no key is needed when the app runs.

To replace a clip with a better recording (for example a real person's voice), run `npm run audio:check`. It prints every file name with the exact words to record. Save the new mp3 under the same name, then run `node tools/audio-check.mjs --write` so the app knows the clip's length. To switch the clips off and let the device voice say everything, untick "Use the recorded voice for questions" in the Voice panel.

**Choosing the device voice.** Browsers often put a poor voice first. The app gives every installed voice a score (`public/js/voices.js`):

- the exact language and country first (`hi-IN` before any other Hindi), then the same language from anywhere;
- natural or neural voices before older ones (names with "Natural", "Neural", "Online", "Google", "Premium" or "Enhanced");
- a woman's voice where the name shows it, because the app speaks in the first person as a woman. On Edge this gives Microsoft Swara for Hindi, Tanishaa for Bengali and Neerja for Indian English; on Chrome, Google हिन्दी and Google বাংলা.

The voice list is read again whenever the browser reports new voices, because Edge adds its online voices a moment after the page loads. The device voice speaks a little slower than normal (rate 0.92, or 0.78 in slow mode) with a slightly raised pitch (1.05). A voice picked in the Voice panel is remembered only until the page is closed.

**Numbers.** In Hindi and Bengali, a number in an answer is turned into number words before it is spoken (34 becomes "चौंतीस" or "চৌত্রিশ"), so the voice does not read it in English. A long number such as a phone number is read digit by digit. The screen and the printed slip always keep the answer exactly as it was heard.

## When things go wrong

| What happens | What the app does |
| --- | --- |
| Nothing usable was heard, or the browser reports low confidence | It never guesses. It says it could not hear clearly and asks again. |
| Two failed attempts on the same question | It slows its voice down and asks a shorter, simpler version of the question. |
| A third failed attempt | It marks that line "to be filled at the counter" and moves on. The patient is never stuck. |
| The patient says "no" three times on the same question | Same: the line is left for the counter. |
| An unclear reply to "is that right?" three times | The answer is kept but printed as "heard but not confirmed, please check at the counter". |
| Silence | It repeats the question once. After a second silence it stops and shows "Tap to continue". |
| Age outside 0 to 120, or "how many days" with no length of time in it | It says why and asks again. |
| The browser cannot listen, the microphone is blocked or missing, the page is not on https/localhost, or the speech service cannot be reached | A clear message appears and a large typed-answer box takes over, so the whole flow can still be finished. |
| A recorded clip is missing or the browser refuses to play it | The device voice says the same sentence. |
| The device has no voice for the chosen language | The recorded questions still play. The patient's answer is shown on screen but not read aloud, and a message says so. |

## Privacy

- Answers are held in the page's memory only. Nothing is written to storage. After the page has loaded, the only requests this app makes are for its own audio clips from the same server.
- Closing or reloading the page erases everything, including the token counter and the chosen voice.
- One thing to be honest about: speech recognition belongs to the browser. In Chrome and Edge it is an online service of the browser maker, so while the microphone is on, the browser sends the sound to that service to get text back. Edge's online "Natural" voices also send the text they speak (the patient's answer) to Microsoft's service. Bharosa Vaani does not control or see either.

## What has been tested, and what has not

Tested automatically:

- `npm test` runs 52 tests (38 from version 1, all still passing, plus 14 new ones). They cover yes/no and command matching in three languages, number words, the age and days checks, the "tell the doctor first" keyword match, every branch of the question flow, the three demo scripts from first question to slip, the static server (pages, file types including audio, path safety), voice scoring and choice, text prepared for speech, the 0 to 100 number words in Hindi and Bengali (each one is read back correctly by the parser), that all 132 clips exist with a length that fits their words, and that no clip says the product name.
- The server was started and the page, scripts, styles, logo and audio clips were fetched with the right content types.
- The real page was opened in a headless Chromium at phone width (390 px) and laptop width (1366 px), in English and Bengali, and taken through welcome, question, read-back, review and slip by typed answers, with no script errors. The demo was started in all three languages and skipped to the slip. An audio clip was loaded and started playing in that browser. The slip was printed to PDF: one A5 page in English and in Bengali.

**Not tested yet:**

- **Nobody has listened to the recorded clips.** They were checked by machine only: each file exists, is a valid mp3 and has a believable length for its words. Whether the Hindi and Bengali clips sound natural and are pronounced correctly is unknown until a person listens. If a language sounds wrong, untick the recorded voice in the Voice panel or replace the clips.
- **A real microphone on version 2.** The listening code is unchanged from version 1, but no real speech has gone through this version.
- **Real device voices.** The voice-picking rules were tested against lists of voice names, not on a real Edge or Chrome with those voices installed. The headless test browser has no voices at all.
- **A real screen and a real printer.** The screenshots come from a headless browser on Linux with Noto fonts. Windows and Android use other Bengali and Devanagari fonts, so line breaks may differ.
- **`docker compose up` for version 2.** Docker was not available where this was built. The Docker files changed only in names and comments, and `public/audio` is inside the `public` folder that the image already copies, but version 2 has not been run in Docker.
- **The Bengali and Hindi wording, including the number words.** It was written by the developer and still needs a check by a native speaker of each language.

## Honest limits of this prototype

- Listening needs internet in Chrome and Edge, because their speech recognition is an online service.
- The app listens for one answer at a time and stops at the first pause, so a long, slow answer can be cut short. The read-back catches it and the patient can say it again.
- Names and village names are often misheard by any speech engine. The read-back is the only protection.
- The read-back joins a recorded voice with the device's voice, so two different voices are heard in one sentence. On a device with a good natural voice this is mild; on others it is noticeable.
- Choosing the language by voice listens in Indian English only, so tapping the language is more reliable.
- Number words are understood for 0 to 100 in Hindi and Bengali (any number in English or in digits).
- The slip is not connected to any hospital system. It is a printed page and nothing more.
- The token number is a simple counter that starts again at 1 when the page is reloaded.
- This is not a medical device and it has not been reviewed by a doctor.

## Project layout

```
docker-compose.yml     starts the app on port 3000 with one command
Dockerfile             small Node image, no build step
server.js              plain Node static file server, no packages
package.json           scripts only: npm start, npm test, npm run audio:check
.env.example           the two optional settings (no secrets exist)
public/
  index.html           the single page, with the welcome illustration
  styles.css           blue and white styles and the print layout for the slip
  icon.svg             page icon (the logo mark on navy)
  logo.svg             logo with the name, used in this README
  audio/<lang>/        44 recorded clips per language (bn, hi, en)
  js/
    config.js          BRAND, languages, the question list, every sentence, keyword lists, demo script
    logic.js           conversation state machine and text matching (no browser code)
    saytext.js         text prepared for speaking: number words, the clip list (no browser code)
    voices.js          scores and picks the device voice (no browser code)
    clips.js           list of recorded clips and their lengths (written by the tool)
    speech.js          plays clips, speaks, listens
    icons.js           line icons
    app.js             draws the screen and runs each turn: speak, then listen
test/
  logic.test.js        tests for logic.js
  voice.test.js        tests for voices.js, saytext.js and the clips
  server.test.js       tests for server.js
tools/
  audio-check.mjs      lists every clip with its words, checks the files, rewrites clips.js
```

### Changing things

Everything a non-programmer might want to change is in `public/js/config.js`:

- `BRAND` is the product name, tagline and descriptor in three languages. No recorded clip says the name, so a rename needs no new audio. The name also appears as plain text in this README, in the `<title>` and `<noscript>` lines of `public/index.html`, in `public/logo.svg` and in comments.
- `QUESTIONS` is the list of questions, in order. Add, remove or reword a question there.
- `STRINGS` holds every sentence the app says or shows, in all three languages. `SPEECH` holds the few sentences that are spoken differently from how they are written.
- `RED_FLAGS` is the "tell the doctor first" keyword list.
- `YES_WORDS`, `NO_WORDS` and `COMMANDS` are the words the app understands.
- `DEMO_SCRIPTS` is the sample conversation.

If you change the wording of a spoken sentence, its recorded clip no longer matches. Re-record that clip, or delete the file and run `node tools/audio-check.mjs --write`; the device voice then says the new wording.

## Tests

```bash
npm test
```

Needs only Node.js 18 or newer.

## What it depends on

- **The browser's Web Speech API** for listening, and for reading the patient's own answer back. No API key, no account, no cost to the clinic.
- **Recorded audio clips** shipped in this repository for the app's own sentences. They need nothing at run time.
- **Node.js** to serve the files.

If the browser's speech service stops working or becomes unavailable, the typed-answer box keeps the whole flow usable and the recorded clips still play. The speech layer sits in one file (`public/js/speech.js`), so another speech engine can replace it without touching the conversation logic.
