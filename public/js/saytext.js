// Bharosa Vaani - text prepared for SPEAKING.
//
// No browser code here, so it runs in plain Node too (see test/voice.test.js).
//
// Two jobs:
//   1. Say numbers properly. A voice engine may read "34" in English in the
//      middle of a Hindi sentence, so numbers are turned into the language's
//      own number words before they are spoken ("चौंतीस", "চৌত্রিশ").
//   2. Know every fixed sentence that has a recorded clip, and its exact
//      spoken wording, so the clip list and the app can never disagree.
//
// Nothing here changes what is SHOWN or PRINTED. The slip always carries the
// patient's words exactly as they were heard.

import { LANGS, QUESTIONS, STRINGS, SPEECH, CLIP_KEYS } from './config.js';

/**
 * Number words for 0 to 100. Index = the number.
 * NOTE: written by the developer; still needs a native-speaker check.
 */
export const NUMBER_NAMES = {
  hi: [
    'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ',
    'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
    'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
    'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
    'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चौवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
    'पचास', 'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
    'साठ', 'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
    'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उनासी',
    'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी',
    'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
    'सौ',
  ],
  bn: [
    'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়',
    'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ',
    'কুড়ি', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আঠাশ', 'ঊনত্রিশ',
    'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
    'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
    'পঞ্চাশ', 'একান্ন', 'বাহান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
    'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
    'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
    'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই',
    'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
    'একশো',
  ],
};

/** Turn Bengali and Devanagari digits into 0-9. */
export function toAsciiDigits(text) {
  return String(text ?? '')
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966));
}

/**
 * A whole number as words in Hindi or Bengali, for 0 to 199.
 * Returns null for English (English voices read digits well), for other
 * languages, and for numbers outside the range: the caller then leaves the
 * digits alone.
 */
export function numberToWords(n, lang) {
  const names = NUMBER_NAMES[lang];
  if (!names || !Number.isInteger(n) || n < 0 || n > 199) return null;
  if (n <= 100) return names[n];
  // 101-199: "एक सौ चार", "একশো চার"
  const hundred = lang === 'hi' ? 'एक सौ' : 'একশো';
  return `${hundred} ${names[n - 100]}`;
}

/**
 * A sentence made ready for a voice engine:
 *   - numbers from 0 to 199 become number words in Hindi and Bengali;
 *     longer runs of digits (a phone number) are read digit by digit
 *   - slashes, brackets and colons, which make voices stumble or pause
 *     oddly, become commas
 * Used only for what is spoken. Never for what is shown or printed.
 */
export function forSpeech(text, lang) {
  let out = toAsciiDigits(text).normalize('NFC');
  if (NUMBER_NAMES[lang]) {
    out = out.replace(/\d+/g, (digits) => {
      if (digits.length <= 3 && !(digits.length > 1 && digits[0] === '0')) {
        const words = numberToWords(Number(digits), lang);
        if (words) return ` ${words} `;
      }
      // A long number or one with a leading zero: say each digit on its own.
      return ' ' + [...digits].map((d) => NUMBER_NAMES[lang][Number(d)]).join(' ') + ' ';
    });
  } else {
    // English: only long numbers need help, so "9876543210" is not "nine billion...".
    out = out.replace(/\d{5,}/g, (digits) => ' ' + [...digits].join(' ') + ' ');
  }
  return out
    .replace(/[()[\]{}]/g, ', ')
    .replace(/\s*[/\\|]\s*/g, ', ')
    .replace(/\s*[:;]\s*/g, ', ')
    .replace(/["“”‘’`]/g, '')
    .replace(/\s+([,.।?!])/g, '$1')
    .replace(/,(\s*,)+/g, ',')
    .replace(/,\s*([.।?!])/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();
}

// ---------------------------------------------------------------------------
// Recorded clips
// ---------------------------------------------------------------------------

/** Clip ids for the questions and the spoken labels. */
export const questionClip = (id, slow = false) => `q.${id}.${slow ? 'slow' : 'ask'}`;
export const labelClip = (id) => `label.${id}`;

/** Every clip id, in a fixed order. */
export function clipIds() {
  const ids = [...CLIP_KEYS];
  for (const q of QUESTIONS) ids.push(questionClip(q.id), questionClip(q.id, true), labelClip(q.id));
  return ids;
}

/** The sentence as written (before forSpeech) behind a clip id, or null. */
function rawClipText(id, lang) {
  if (id.startsWith('q.')) {
    const [, qid, kind] = id.split('.');
    const q = QUESTIONS.find((x) => x.id === qid);
    if (!q) return null;
    return (kind === 'slow' ? q.askSlow : q.ask)[lang] ?? null;
  }
  if (id.startsWith('label.')) {
    const q = QUESTIONS.find((x) => x.id === id.slice(6));
    if (!q) return null;
    return (q.sayLabel ?? q.label)[lang] ?? null;
  }
  const entry = SPEECH[id] ?? STRINGS[id];
  return entry ? entry[lang] ?? null : null;
}

/** The exact words spoken for a clip id in a language, or null if unknown. */
export function clipText(id, lang) {
  const raw = rawClipText(id, lang);
  return raw === null ? null : forSpeech(raw, lang);
}

/** File name of a clip inside public/audio/<lang>/. */
export const clipFile = (id) => id.replace(/\./g, '-') + '.mp3';

/** The full list of clips to record: [{ lang, id, file, text }]. */
export function clipList() {
  const out = [];
  for (const lang of Object.keys(LANGS)) {
    for (const id of clipIds()) out.push({ lang, id, file: `${lang}/${clipFile(id)}`, text: clipText(id, lang) });
  }
  return out;
}
