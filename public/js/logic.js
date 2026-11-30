// Bharosa Vaani - conversation logic.
//
// This file has NO browser code in it. It only turns "what was heard" into
// "what to say next", so the same code runs in the browser and in plain Node
// (see test/logic.test.js). The microphone and the voice live in speech.js.
//
// The conversation is a small state machine:
//
//   language -> ask(0) -> confirm(0) -> ask(1) -> ... -> review -> slip
//
// step(state, event) never changes the state it is given. It returns a new
// state plus the sentences to speak and whether to listen afterwards.

import {
  LANGS, LANG_ORDER, LIMITS, QUESTIONS, RED_FLAGS, STRINGS,
  YES_WORDS, NO_WORDS, COMMANDS, LANGUAGE_WORDS, NUMBER_WORDS, TIME_WORDS,
} from './config.js';
import { NUMBER_NAMES, toAsciiDigits, questionClip, labelClip } from './saytext.js';

export { toAsciiDigits };

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

const PUNCTUATION = /[.,!?;:"'“”‘’`।॥()\[\]{}\-–—_/\\|]+/g;
const ZERO_WIDTH = /[\u200B-\u200D\uFEFF]/g;

/**
 * Fold text for MATCHING ONLY (never for display): lower-case, strip
 * punctuation, and remove the spelling differences that speech engines mix up
 * in Hindi and Bengali (nukta dots, chandrabindu vs anusvara).
 */
export function fold(text) {
  return String(text ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(ZERO_WIDTH, '')
    .replace(/['’]/g, '') // can't -> cant
    .replace(PUNCTUATION, ' ')
    .replace(/[\u093C\u09BC]/g, '') // nukta: ज़ -> ज, য় -> য
    .replace(/\u0901/g, '\u0902') // Devanagari chandrabindu -> anusvara: हाँ -> हां
    .replace(/\u0981/g, '') // Bengali chandrabindu: হ্যাঁ -> হ্যা
    .replace(/\s+/g, ' ')
    .trim();
}

const isLatin = (s) => /^[\x00-\x7F]*$/.test(s);

/** True if `phrase` appears in `folded` as whole words. */
function hasWords(folded, phrase) {
  return (' ' + folded + ' ').includes(' ' + fold(phrase) + ' ');
}

/** True if any phrase of the list appears as whole words. */
function hasAnyWords(folded, list) {
  return list.some((p) => hasWords(folded, p));
}

/** Fill {placeholders} in a template. */
export function fill(template, vars = {}) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : ''));
}

/** A string from STRINGS in the given language (English if missing). */
export function t(key, lang, vars) {
  const entry = STRINGS[key];
  if (!entry) return key;
  return fill(entry[lang] ?? entry.en, vars);
}

// ---------------------------------------------------------------------------
// Understanding short replies
// ---------------------------------------------------------------------------

/** 'yes', 'no' or null. A "no" word anywhere wins ("not right", "ठीक नहीं"). */
export function matchYesNo(text) {
  const f = fold(text);
  if (!f) return null;
  if (hasAnyWords(f, NO_WORDS)) return 'no';
  if (hasAnyWords(f, YES_WORDS)) return 'yes';
  return null;
}

/**
 * 'repeat', 'back', 'restart' or null. The whole reply must be the command,
 * so "back pain" is an answer and "go back" is a command.
 */
export function matchCommand(text) {
  const f = fold(text);
  if (!f) return null;
  for (const [name, phrases] of Object.entries(COMMANDS)) {
    if (phrases.some((p) => fold(p) === f)) return name;
  }
  return null;
}

/** Which language the person named on the first screen, or null. */
export function detectLanguage(text) {
  const f = fold(text);
  if (!f) return null;
  for (const lang of LANG_ORDER) {
    if (hasAnyWords(f, LANGUAGE_WORDS[lang])) return lang;
  }
  return null;
}

/** Which question the person wants to change on the review screen, or -1. */
export function matchField(text) {
  const f = fold(text);
  if (!f) return -1;
  // Longest phrases first so "how long" is tried before shorter words.
  let best = -1;
  let bestLen = 0;
  QUESTIONS.forEach((q, i) => {
    for (const w of q.words) {
      const fw = fold(w);
      const found = isLatin(fw) ? hasWords(f, fw) : f.includes(fw);
      if (found && fw.length > bestLen) {
        best = i;
        bestLen = fw.length;
      }
    }
  });
  return best;
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

const EN_UNITS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const EN_TENS = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

// Folded copies of the Hindi and Bengali number tables, built once.
const INDIC_NUMBERS = new Map();
// The full 0-100 tables (also used for speaking) first, then the spelling
// variants from config.js ("छः", "বিশ") on top.
for (const names of Object.values(NUMBER_NAMES)) {
  names.forEach((word, value) => INDIC_NUMBERS.set(fold(word), value));
}
for (const table of Object.values(NUMBER_WORDS)) {
  for (const [word, value] of Object.entries(table)) INDIC_NUMBERS.set(fold(word), value);
}

/**
 * The first number in a spoken answer, or null.
 * Understands digits in three scripts, composed English words ("twenty five",
 * "one hundred and two") and Hindi/Bengali words for 0 to 100.
 */
export function parseNumber(text) {
  const ascii = toAsciiDigits(text);
  const digits = ascii.match(/\d+/);
  if (digits) return Number(digits[0]);

  const tokens = fold(ascii).split(' ').filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    // Hindi / Bengali single words. Bengali is sometimes written joined to
    // the word for "day" (তিনদিন), so that ending is tried without it too.
    if (INDIC_NUMBERS.has(tok)) return INDIC_NUMBERS.get(tok);
    const dayEnding = fold('দিন');
    if (tok.endsWith(dayEnding) && INDIC_NUMBERS.has(tok.slice(0, -dayEnding.length))) {
      return INDIC_NUMBERS.get(tok.slice(0, -dayEnding.length));
    }
    // English, possibly several words long.
    if (tok in EN_UNITS || tok in EN_TENS || tok === 'hundred') {
      let total = 0;
      let j = i;
      let used = false;
      while (j < tokens.length) {
        const w = tokens[j];
        if (w in EN_UNITS) total += EN_UNITS[w];
        else if (w in EN_TENS) total += EN_TENS[w];
        else if (w === 'hundred') total = (total || 1) * 100;
        else if (w === 'and' && used) { j++; continue; }
        else break;
        used = true;
        j++;
      }
      return total;
    }
  }
  return null;
}

/** True if a time word (week, month...) is in the folded token list. */
function hasTimeWord(folded, words) {
  const tokens = folded.split(' ');
  return words.some((w) => {
    const fw = fold(w);
    if (fw.includes(' ')) return hasWords(folded, fw);
    // Latin words must match exactly; Hindi/Bengali words may carry an ending
    // (মাস -> মাসখানেক, साल -> सालों), so a matching start is enough.
    return tokens.some((tok) => (isLatin(fw) ? tok === fw : tok.startsWith(fw)));
  });
}

/**
 * "Since how many days" as a number of days, or null if no length of time
 * could be found. "2 weeks" -> 14, "since yesterday" -> 1, "3 hours" -> 0.
 */
export function parseDays(text) {
  const f = fold(toAsciiDigits(text));
  if (!f) return null;
  const n = parseNumber(text);
  const unit =
    hasTimeWord(f, TIME_WORDS.year) ? 365
      : hasTimeWord(f, TIME_WORDS.month) ? 30
        : hasTimeWord(f, TIME_WORDS.week) ? 7
          : null;
  if (n !== null) {
    if (unit) return n * unit;
    if (hasTimeWord(f, TIME_WORDS.hour)) return 0;
    return n;
  }
  if (unit) return unit; // "a week", "মাসখানেক"
  if (hasTimeWord(f, TIME_WORDS.yesterday)) return 1;
  if (hasTimeWord(f, TIME_WORDS.today) || hasTimeWord(f, TIME_WORDS.hour)) return 0;
  return null;
}

// ---------------------------------------------------------------------------
// Checking an answer
// ---------------------------------------------------------------------------

/**
 * Sanity-check one answer. Returns { ok: true } or { ok: false, reason } where
 * reason is a key in STRINGS. The patient's words are never changed here:
 * the slip always prints exactly what was heard.
 */
export function validateAnswer(question, text) {
  const raw = String(text ?? '').trim();
  if (!raw || !fold(raw)) return { ok: false, reason: 'unclear' };
  if (question.type === 'age') {
    const n = parseNumber(raw);
    if (n === null || n < LIMITS.ageMin || n > LIMITS.ageMax) return { ok: false, reason: 'badAge' };
    return { ok: true, value: n };
  }
  if (question.type === 'days') {
    const d = parseDays(raw);
    if (d === null || d < 0 || d > LIMITS.daysMax) return { ok: false, reason: 'badDays' };
    return { ok: true, value: d };
  }
  return { ok: true, value: raw };
}

/**
 * Which "tell the doctor first" entries appear in the patient's main-problem
 * sentence. A plain keyword match (see RED_FLAGS in config.js): English
 * phrases must match whole words, Hindi/Bengali phrases may match inside a
 * longer word because of word endings.
 */
export function findRedFlags(text) {
  const f = fold(text);
  if (!f) return [];
  return RED_FLAGS.filter((flag) =>
    flag.phrases.some((p) => {
      const fp = fold(p);
      return isLatin(fp) ? hasWords(f, fp) : f.includes(fp);
    }),
  );
}

// ---------------------------------------------------------------------------
// The conversation state machine
// ---------------------------------------------------------------------------

/** A fresh conversation. `demo` marks the slip as a sample. */
export function createState({ demo = false } = {}) {
  return {
    phase: 'language', // language | ask | confirm | review | slip
    lang: null, // 'bn' | 'hi' | 'en'
    index: 0, // which question
    answers: {}, // id -> { text, status: 'spoken' | 'unconfirmed' | 'counter' }
    pending: null, // answer heard but not yet confirmed
    failures: 0, // unclear / invalid attempts on this question
    rejections: 0, // times the patient said "no" on this question
    confirmFailures: 0, // unclear replies to "is that right?"
    silences: 0, // silences in a row
    slow: false, // speak slowly and use the short question
    paused: false, // waiting for a tap after two silences
    fromReview: false, // redoing one field from the review screen
    demo,
  };
}

// A line to speak is { lang, text, parts }.
//   text  - the whole sentence, as shown on screen and as a fallback
//   parts - how to SAY it: recorded clips for the fixed words and live
//           speech for the patient's own words, in order:
//             { clip: 'reviewAsk' }   a recorded clip (see saytext.js)
//             { tts: 'Rina Das' }     spoken by the device's voice
/** A fixed sentence from STRINGS, spoken from its recorded clip. */
const sayKey = (lang, key) => ({ lang, text: t(key, lang), parts: [{ clip: key }] });

/** The current question, full or short version. */
function sayQuestion(state) {
  const q = QUESTIONS[state.index];
  return { lang: state.lang, text: questionText(state), parts: [{ clip: questionClip(q.id, state.slow) }] };
}

/** The question being asked now (the short version in slow mode). */
export function questionText(state) {
  const q = QUESTIONS[state.index];
  return (state.slow ? q.askSlow : q.ask)[state.lang];
}

/** "I heard: <answer>. Is that right?" with the answer spoken live. */
function readBack(state) {
  return {
    lang: state.lang,
    text: t('heard', state.lang, { answer: state.pending }),
    parts: [{ clip: 'heardPrefix' }, { tts: state.pending }, { clip: 'isThatRight' }],
  };
}

/** The answer as shown on the review screen and the slip. */
export function answerText(answer, lang) {
  if (!answer || answer.status === 'counter') return t('counterMark', lang);
  return answer.text;
}

function greetingLines() {
  return LANG_ORDER.map((l) => sayKey(l, 'greeting'));
}

function languageUnclearLines() {
  return LANG_ORDER.map((l) => sayKey(l, 'languageUnclear'));
}

function reviewLines(state) {
  const lines = [sayKey(state.lang, 'reviewIntro')];
  for (const q of QUESTIONS) {
    const a = state.answers[q.id];
    const blank = !a || a.status === 'counter';
    lines.push({
      lang: state.lang,
      text: `${q.label[state.lang]}: ${answerText(a, state.lang)}.`,
      parts: [{ clip: labelClip(q.id) }, blank ? { clip: 'counterMark' } : { tts: a.text }],
    });
  }
  lines.push(sayKey(state.lang, 'reviewAsk'));
  return lines;
}

/** What to say when the current step has to be said again. */
function currentPrompt(state, { full = false } = {}) {
  switch (state.phase) {
    case 'language': return greetingLines();
    case 'ask': return [sayQuestion(state)];
    case 'confirm': return [readBack(state)];
    case 'review': return full ? reviewLines(state) : [sayKey(state.lang, 'reviewAsk')];
    case 'slip': return [sayKey(state.lang, 'slipReady')];
    default: return [];
  }
}

const result = (state, say, listen = true) => ({ state, say, listen });

/** Start asking question `index` from scratch. */
function goAsk(state, index, { fromReview = state.fromReview } = {}) {
  return {
    ...state, phase: 'ask', index, pending: null, fromReview,
    failures: 0, rejections: 0, confirmFailures: 0, silences: 0, slow: false, paused: false,
  };
}

function goReview(state) {
  return {
    ...state, phase: 'review', pending: null, fromReview: false,
    failures: 0, rejections: 0, confirmFailures: 0, silences: 0, slow: false, paused: false,
  };
}

/** Store the answer for the current question and move to the next step. */
function commit(state, answer, sayFirst = []) {
  const q = QUESTIONS[state.index];
  const next = { ...state, answers: { ...state.answers, [q.id]: answer } };
  if (state.fromReview || state.index + 1 >= QUESTIONS.length) {
    const r = goReview(next);
    return result(r, [...sayFirst, ...reviewLines(r)]);
  }
  const a = goAsk(next, state.index + 1, { fromReview: false });
  return result(a, [...sayFirst, sayQuestion(a)]);
}

/** An unclear or invalid answer to a question: ask again, slow down, give up. */
function failAsk(state, reasonKey) {
  const failures = state.failures + 1;
  const lang = state.lang;
  if (failures >= LIMITS.maxFailuresPerField) {
    return commit(state, { text: '', status: 'counter' }, [sayKey(lang, 'toCounter')]);
  }
  if (failures === 2) {
    const s = { ...state, failures, slow: true };
    return result(s, [sayKey(lang, 'slowIntro'), sayQuestion(s)]);
  }
  const s = { ...state, failures };
  return result(s, [sayKey(lang, reasonKey), sayQuestion(s)]);
}

/** An unclear reply to "is that right?". Never guess: ask again, then flag it. */
function failConfirm(state) {
  const confirmFailures = state.confirmFailures + 1;
  const lang = state.lang;
  if (confirmFailures >= LIMITS.maxFailuresPerField) {
    // Keep what was heard, clearly marked as not confirmed by the patient.
    return commit(state, { text: state.pending, status: 'unconfirmed' }, [sayKey(lang, 'toCounter')]);
  }
  const s = { ...state, confirmFailures };
  return result(s, [sayKey(lang, 'yesOrNo'), readBack(s)]);
}

function chooseLanguage(state, lang) {
  if (!LANGS[lang]) return result(state, greetingLines());
  const s = goAsk({ ...createState({ demo: state.demo }), lang }, 0, { fromReview: false });
  return result(s, [sayKey(lang, 'intro'), sayQuestion(s)]);
}

function runCommand(state, name) {
  if (name === 'restart') {
    const s = createState({ demo: state.demo });
    return result(s, greetingLines());
  }
  if (state.phase === 'language') return result(state, greetingLines());
  if (name === 'repeat') {
    const s = { ...state, silences: 0, paused: false };
    return result(s, currentPrompt(s, { full: true }), s.phase !== 'slip');
  }
  if (name === 'back') {
    let s;
    if (state.phase === 'confirm') s = goAsk(state, state.index); // say the same answer again
    else if (state.phase === 'ask') s = goAsk(state, Math.max(0, state.index - 1));
    else if (state.phase === 'review') s = goAsk(state, QUESTIONS.length - 1, { fromReview: true });
    else if (state.phase === 'slip') {
      const r = goReview(state);
      return result(r, reviewLines(r));
    } else s = state;
    return result(s, [sayQuestion(s)]);
  }
  return result(state, currentPrompt(state));
}

function onHeard(state, text, confidence) {
  const s = { ...state, silences: 0, paused: false };
  const lang = s.lang;

  if (s.phase === 'language') {
    if (matchCommand(text) === 'restart') return runCommand(s, 'restart');
    const picked = detectLanguage(text);
    if (picked) return chooseLanguage(s, picked);
    return result(s, languageUnclearLines());
  }

  const command = matchCommand(text);
  if (command) return runCommand(s, command);

  // A real but low confidence score means "not heard". 0 means the browser
  // did not give a score, so the read-back does the checking instead.
  const lowConfidence = typeof confidence === 'number' && confidence > 0 && confidence < LIMITS.minConfidence;

  if (s.phase === 'ask') {
    if (lowConfidence) return failAsk(s, 'unclear');
    const check = validateAnswer(QUESTIONS[s.index], text);
    if (!check.ok) return failAsk(s, check.reason);
    const c = { ...s, phase: 'confirm', pending: String(text).trim(), confirmFailures: 0 };
    return result(c, [readBack(c)]);
  }

  if (s.phase === 'confirm') {
    const yn = lowConfidence ? null : matchYesNo(text);
    if (yn === 'yes') return commit(s, { text: s.pending, status: 'spoken' });
    if (yn === 'no') {
      const rejections = s.rejections + 1;
      if (rejections >= LIMITS.maxRejectionsPerField) {
        return commit(s, { text: '', status: 'counter' }, [sayKey(lang, 'toCounter')]);
      }
      const a = { ...s, phase: 'ask', pending: null, rejections, confirmFailures: 0 };
      return result(a, [sayKey(lang, 'tryAgain'), sayQuestion(a)]);
    }
    return failConfirm(s);
  }

  if (s.phase === 'review') {
    if (!lowConfidence) {
      const field = matchField(text);
      if (field >= 0) {
        const a = goAsk(s, field, { fromReview: true });
        return result(a, [sayQuestion(a)]);
      }
      const yn = matchYesNo(text);
      if (yn === 'yes') return finish(s);
    }
    return result(s, [sayKey(lang, 'reviewWhich')]);
  }

  // slip: nothing to hear
  return result(s, [], false);
}

function finish(state) {
  const s = { ...state, phase: 'slip', paused: false, silences: 0 };
  return result(s, [sayKey(s.lang, 'slipReady')], false);
}

function onUnclear(state) {
  const s = { ...state, silences: 0, paused: false };
  if (s.phase === 'language') return result(s, languageUnclearLines());
  if (s.phase === 'ask') return failAsk(s, 'unclear');
  if (s.phase === 'confirm') return failConfirm(s);
  if (s.phase === 'review') return result(s, [sayKey(s.lang, 'unclear'), sayKey(s.lang, 'reviewAsk')]);
  return result(s, [], false);
}

/** Nobody spoke: repeat the question once, then wait for a tap. */
function onSilence(state) {
  if (state.phase === 'slip') return result(state, [], false);
  const silences = state.silences + 1;
  if (silences >= 2) return result({ ...state, silences, paused: true }, [], false);
  const s = { ...state, silences };
  if (s.phase === 'language') return result(s, greetingLines());
  return result(s, [sayKey(s.lang, 'silenceRepeat'), ...currentPrompt(s)]);
}

/**
 * THE ONE ENTRY POINT. Events:
 *   { type: 'begin' }                       first tap on the microphone
 *   { type: 'language', lang }              a language button was tapped
 *   { type: 'heard', text, confidence }     speech (or typed text) arrived
 *   { type: 'unclear' }                     speech arrived but was empty/garbled
 *   { type: 'silence' }                     nobody spoke before the timeout
 *   { type: 'continue' }                    "Tap to continue" was tapped
 *   { type: 'command', name }               Repeat / Go back / Start again button
 *   { type: 'edit', id }                    "Change" tapped on the review screen
 *   { type: 'finish' }                      "All correct" tapped on the review screen
 * Returns { state, say: [{ lang, text }], listen: boolean }.
 */
export function step(state, event) {
  switch (event.type) {
    case 'begin':
      return result({ ...state, silences: 0, paused: false }, currentPrompt(state, { full: true }), state.phase !== 'slip');
    case 'language':
      return chooseLanguage(state, event.lang);
    case 'switch': {
      // The language switch in the header: same place in the conversation,
      // same answers, the current question asked again in the new language.
      if (!state.lang || state.phase === 'language') return chooseLanguage(state, event.lang);
      if (!LANGS[event.lang] || state.phase === 'slip') return result(state, [], false);
      const s = { ...state, lang: event.lang, silences: 0, paused: false };
      return result(s, currentPrompt(s));
    }
    case 'heard':
      return onHeard(state, event.text, event.confidence);
    case 'unclear':
      return onUnclear(state);
    case 'silence':
      return onSilence(state);
    case 'continue': {
      const s = { ...state, silences: 0, paused: false };
      return result(s, currentPrompt(s), s.phase !== 'slip');
    }
    case 'command':
      return runCommand({ ...state, silences: 0, paused: false }, event.name);
    case 'edit': {
      const index = QUESTIONS.findIndex((q) => q.id === event.id);
      if (index < 0 || !state.lang) return result(state, currentPrompt(state));
      const a = goAsk(state, index, { fromReview: true });
      return result(a, [sayQuestion(a)]);
    }
    case 'finish':
      if (state.phase !== 'review') return result(state, currentPrompt(state));
      return finish(state);
    default:
      return result(state, [], false);
  }
}

// ---------------------------------------------------------------------------
// The slip
// ---------------------------------------------------------------------------

/** "T-007" from a running number. */
export function formatToken(n) {
  return 'T-' + String(n).padStart(3, '0');
}

/**
 * Everything the printed slip needs, as plain data. The answers are copied
 * exactly as they were heard: nothing is translated, corrected or summarised.
 */
export function buildSlip(state, { token, when }) {
  const lang = state.lang ?? 'en';
  const rows = QUESTIONS.map((q) => {
    const a = state.answers[q.id];
    const status = a?.status ?? 'counter';
    return {
      id: q.id,
      label: q.label[lang],
      labelEnglish: q.label.en,
      value: status === 'counter' ? '' : a.text,
      status,
    };
  });
  const problem = state.answers.problem;
  const flags = problem && problem.status !== 'counter' ? findRedFlags(problem.text) : [];
  return {
    token,
    when,
    lang,
    languageName: LANGS[lang].english,
    demo: Boolean(state.demo),
    rows,
    flags: flags.map((f) => ({ id: f.id, label: f.label[lang], labelEnglish: f.label.en })),
  };
}
