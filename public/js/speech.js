// Bharosa Vaani - the browser's voice and ears.
//
// A thin wrapper around the Web Speech API so the rest of the app only deals
// with two promises:
//   speakLine(line, langCode) -> resolves when the line has been spoken
//       (recorded clips for the fixed words, the device voice for the rest)
//   listenOnce(langCode)   -> resolves with ONE of:
//       { type: 'heard', text, confidence }
//       { type: 'unclear' }                 sound arrived but no usable words
//       { type: 'silence' }                 nobody spoke
//       { type: 'blocked', reason }         the microphone cannot be used
//       { type: 'aborted' }                 we stopped it ourselves
//
// No keys, no accounts, no libraries. The speech engines belong to the
// browser. In Chrome and Edge the recognition engine is an online service of
// the browser maker, so listening needs internet even though the app does not.

import { pickVoice, rankVoices, VOICE_TUNING } from './voices.js';
import { forSpeech, clipText, clipFile } from './saytext.js';
import { CLIPS } from './clips.js';

const Recognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

/** What this browser can do, checked before anything is tried. */
export function support() {
  return {
    recognition: Boolean(Recognition),
    synthesis: Boolean(synth && typeof SpeechSynthesisUtterance !== 'undefined'),
    // Browsers only allow the microphone on https or on localhost.
    secure: typeof window !== 'undefined' ? window.isSecureContext : false,
  };
}

// ---------------------------------------------------------------------------
// Speaking
// ---------------------------------------------------------------------------

let voices = [];
const voiceListeners = new Set();
const preferred = {}; // langCode -> voice name the user picked (memory only)
let useClips = true; // recorded clips for the fixed sentences
let generation = 0; // changes when speech is stopped, so old work gives up
let playing = null; // the clip being played right now, if any

function loadVoices() {
  if (synth) voices = synth.getVoices() || [];
}
if (synth) {
  loadVoices();
  // Chrome and Edge fill the voice list a moment after the page loads, and
  // Edge adds its online "Natural" voices later still. Choose again each time.
  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', () => {
      loadVoices();
      for (const fn of voiceListeners) fn();
    });
  }
}

/** Call `fn` whenever the browser's list of voices changes. */
export function onVoicesChanged(fn) {
  voiceListeners.add(fn);
}

/** Every installed voice for a language tag, best first (see voices.js). */
export function voicesFor(langCode) {
  if (!voices.length) loadVoices();
  return rankVoices(voices, langCode);
}

/** The voice that will be used for a language tag such as 'bn-IN', or null. */
export function voiceFor(langCode) {
  if (!voices.length) loadVoices();
  return pickVoice(voices, langCode, preferred[langCode]);
}

/** Remember the user's choice of voice for a language (this page only). */
export function setPreferredVoice(langCode, name) {
  if (name) preferred[langCode] = name;
  else delete preferred[langCode];
}

/** Turn the recorded clips on or off. Off means the device voice says everything. */
export function setUseClips(on) {
  useClips = Boolean(on);
}
export const usingClips = () => useClips;

/** True if there is a recorded clip for this sentence in this language. */
export function hasClip(lang, id) {
  return Boolean(useClips && typeof Audio !== 'undefined' && CLIPS[lang] && CLIPS[lang][id]);
}

/**
 * True if this device can probably speak the language. Some phones give an
 * empty voice list even though they can speak, so an empty list counts as
 * "try it" and only a list without the language counts as "cannot".
 */
export function canSpeak(langCode) {
  if (!support().synthesis) return false;
  if (!voices.length) loadVoices();
  return voices.length === 0 || Boolean(voiceFor(langCode));
}

/** How long a person needs to read a sentence when it cannot be spoken. */
export function readingTimeMs(text, slow = false) {
  const base = 900 + String(text).length * 55;
  return Math.min(9000, slow ? base * 1.3 : base);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Speak one sentence with the device's own voice. Resolves with:
 *   'spoken'     the sentence was said aloud
 *   'no-voice'   this device has no voice for the language (text only)
 *   'failed'     the voice gave an error or never finished
 *   'cancelled'  we stopped it ourselves (a newer turn started)
 * When nothing could be said the promise still waits a reading pause, so the
 * conversation keeps its rhythm with on-screen text only. It never hangs:
 * some browsers do not fire "end", so there is a safety timeout.
 */
export async function speak(text, langCode, { slow = false } = {}) {
  if (!text) return 'spoken';
  if (!canSpeak(langCode)) {
    await wait(readingTimeMs(text, slow));
    return 'no-voice';
  }
  const started = Date.now();
  const outcome = await new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const u = new SpeechSynthesisUtterance(text);
    const voice = voiceFor(langCode);
    u.lang = voice && voice.lang ? voice.lang.replace('_', '-') : langCode;
    if (voice) u.voice = voice;
    // A little slower than normal and a gentle pitch: easier to follow.
    u.rate = slow ? VOICE_TUNING.slowRate : VOICE_TUNING.rate;
    u.pitch = VOICE_TUNING.pitch;
    u.onend = () => done('spoken');
    u.onerror = (event) => {
      const why = event && event.error;
      done(why === 'interrupted' || why === 'canceled' ? 'cancelled' : 'failed');
    };
    // Safety net: generous, but never hang the conversation.
    const timer = setTimeout(() => done('failed'), 4000 + text.length * 160);
    try {
      synth.resume(); // Chrome sometimes starts paused
      synth.speak(u);
    } catch {
      done('failed');
    }
  });
  if (outcome === 'cancelled') return outcome;
  // A sentence that "ended" at once was not really spoken (no voice data).
  const elapsed = Date.now() - started;
  if (outcome === 'failed' || (text.length > 12 && elapsed < 150)) {
    await wait(Math.max(0, readingTimeMs(text, slow) - elapsed));
    return outcome === 'failed' ? 'failed' : 'no-voice';
  }
  return outcome;
}

/**
 * Play one recorded clip. Resolves with 'spoken', 'failed' (file missing,
 * cannot be decoded, or the browser refused to play it) or 'cancelled'.
 */
function playClip(lang, id, { slow = false } = {}) {
  return new Promise((resolve) => {
    const seconds = CLIPS[lang][id];
    let settled = false;
    let timer = null;
    const audio = new Audio(`audio/${lang}/${clipFile(id)}`);
    const done = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (playing && playing.audio === audio) playing = null;
      resolve(value);
    };
    playing = { audio, cancel: () => done('cancelled') };
    audio.preload = 'auto';
    audio.onended = () => done('spoken');
    audio.onerror = () => done('failed');
    try {
      // Slow mode plays the same recording a little slower, at the same pitch.
      audio.preservesPitch = true;
      audio.playbackRate = slow ? 0.85 : 1;
      const started = audio.play();
      if (started && typeof started.catch === 'function') started.catch(() => done('failed'));
    } catch {
      done('failed');
    }
    // Safety net: the clip's own length, plus time to load it.
    timer = setTimeout(() => done('failed'), (seconds / (slow ? 0.85 : 1)) * 1000 + 6000);
  });
}

/** True if any part of this line would come from a recorded clip. */
export function lineHasClips(line) {
  return (line.parts ?? []).some((part) => part.clip && hasClip(line.lang, part.clip));
}

/**
 * Speak one line from logic.js: { lang, text, parts }.
 * The fixed words come from recorded clips; the patient's own words, and any
 * clip that is missing or fails, are spoken by the device's voice instead.
 * Resolves with:
 *   'spoken'     everything was said aloud
 *   'partial'    the recorded parts played, but the device has no voice to
 *                read the patient's own words (they are on screen)
 *   'no-voice'   nothing could be said (text only)
 *   'failed'     the voice gave an error
 *   'cancelled'  we stopped it ourselves
 */
export async function speakLine(line, langCode, { slow = false } = {}) {
  const my = generation;
  const parts = line.parts && line.parts.length ? line.parts : [{ tts: line.text }];
  let spoken = 0;
  let silent = 0;
  let worst = 'spoken';
  for (const part of parts) {
    if (my !== generation) return 'cancelled';
    let outcome = null;
    let text = part.tts;
    if (part.clip) {
      if (hasClip(line.lang, part.clip)) outcome = await playClip(line.lang, part.clip, { slow });
      if (outcome === 'cancelled' || my !== generation) return 'cancelled';
      // No clip, or it would not play: the device voice says the same words.
      if (outcome !== 'spoken') text = clipText(part.clip, line.lang) ?? '';
    }
    if (outcome !== 'spoken') {
      const say = forSpeech(text, line.lang);
      if (!say) continue;
      outcome = await speak(say, langCode, { slow });
      if (outcome === 'cancelled' || my !== generation) return 'cancelled';
    }
    if (outcome === 'spoken') spoken++;
    else {
      silent++;
      worst = outcome;
    }
  }
  if (!silent) return 'spoken';
  return spoken ? 'partial' : worst;
}

/** Stop any speech right now. */
export function stopSpeaking() {
  generation++;
  if (playing) {
    const { audio, cancel } = playing;
    try {
      audio.pause();
    } catch {
      /* nothing to stop */
    }
    cancel();
  }
  try {
    if (synth) synth.cancel();
  } catch {
    /* nothing to stop */
  }
}

// ---------------------------------------------------------------------------
// Listening
// ---------------------------------------------------------------------------

let active = null; // the recognition session in progress, if any

/** Stop listening right now. The pending listenOnce resolves as 'aborted'. */
export function stopListening() {
  if (active) active.cancel();
}

/**
 * Listen for one answer.
 *   silenceMs  - how long to wait for the first sound
 *   onInterim  - called with the words heard so far, for showing on screen
 */
export function listenOnce(langCode, { silenceMs = 8000, onInterim } = {}) {
  return new Promise((resolve) => {
    const s = support();
    if (!s.recognition) return resolve({ type: 'blocked', reason: 'unsupported' });
    if (!s.secure) return resolve({ type: 'blocked', reason: 'insecure' });

    stopListening();
    const rec = new Recognition();
    rec.lang = langCode;
    rec.continuous = false; // one answer, ends at the first pause
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finished = false;
    let finalText = '';
    let confidence = 0;
    let anySound = false;
    let timer = null;

    const finish = (value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (active && active.rec === rec) active = null;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
      resolve(value);
    };
    const arm = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(summary()), ms);
    };
    const summary = () => {
      const text = finalText.trim();
      if (text) return { type: 'heard', text, confidence };
      return anySound ? { type: 'unclear' } : { type: 'silence' };
    };

    active = { rec, cancel: () => finish({ type: 'aborted' }) };

    rec.onresult = (event) => {
      anySound = true;
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) {
          finalText += r[0].transcript;
          confidence = typeof r[0].confidence === 'number' ? r[0].confidence : 0;
        } else {
          interim += r[0].transcript;
        }
      }
      if (onInterim) onInterim((finalText + ' ' + interim).trim());
      if (finalText.trim()) finish(summary());
      else arm(12000); // the person is talking; give them time to finish
    };
    rec.onspeechstart = () => {
      anySound = true;
      arm(15000);
    };
    rec.onerror = (event) => {
      switch (event.error) {
        case 'no-speech': return finish({ type: 'silence' });
        case 'aborted': return finish({ type: 'aborted' });
        case 'not-allowed':
        case 'service-not-allowed': return finish({ type: 'blocked', reason: 'denied' });
        case 'audio-capture': return finish({ type: 'blocked', reason: 'no-mic' });
        case 'network': return finish({ type: 'blocked', reason: 'network' });
        case 'language-not-supported': return finish({ type: 'blocked', reason: 'language' });
        default: return finish({ type: 'unclear' });
      }
    };
    rec.onend = () => finish(summary());

    try {
      rec.start();
      arm(silenceMs);
    } catch {
      finish({ type: 'blocked', reason: 'unsupported' });
    }
  });
}
