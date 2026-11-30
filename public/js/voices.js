// Bharosa Vaani - choosing the nicest voice a device has.
//
// No browser code here: these functions take a plain list of voices
// ({ name, lang, localService, default }) so they can be tested in Node.
//
// Browsers offer very different voices. Edge on Windows has natural-sounding
// online voices (for example "Microsoft Swara Online (Natural) - Hindi
// (India)"); Chrome has "Google हिन्दी"; many laptops have only an old robotic
// voice, or none at all for Bengali. The first voice in the browser's list is
// often not the best one, so every voice gets a score and the highest wins.

/** Speaking speed and pitch: a little slower than normal, and gentle. */
export const VOICE_TUNING = { rate: 0.92, slowRate: 0.78, pitch: 1.05 };

// Names that tell us a voice is a woman's or a man's. The app speaks in the
// first person as a woman ("मैं पूछूँगी"), so a female voice is preferred.
const FEMALE_NAMES = [
  'swara', 'tanishaa', 'neerja', 'nabanita', 'heera', 'kalpana', 'lekha', 'veena', 'sangeeta',
  'aditi', 'raveena', 'kajal', 'ananya', 'aarohi', 'zira', 'aria', 'jenny', 'sonia', 'libby',
  'samantha', 'female', 'woman',
];
const MALE_NAMES = [
  'madhur', 'prabhat', 'bashkar', 'pradeep', 'hemant', 'ravi', 'rishi', 'kunal', 'rehaan',
  'david', 'mark', 'guy', 'ryan', 'daniel', 'george', 'male', 'man',
];

const normLang = (lang) => String(lang ?? '').replace('_', '-').toLowerCase();
const hasWord = (name, word) => new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(name);

/**
 * How well a voice suits a language tag such as 'hi-IN'. Higher is better;
 * -1 means the voice cannot speak the language at all.
 */
export function scoreVoice(voice, langCode) {
  const want = normLang(langCode);
  const base = want.split('-')[0];
  const have = normLang(voice.lang);
  if (!have || have.split('-')[0] !== base) return -1;

  let score = 0;
  // Exact locale first (hi-IN before hi), then any Indian variant of the
  // language, then the language from anywhere (bn-BD for Bengali).
  if (have === want) score += 100;
  else if (have.endsWith('-in')) score += 70;
  else score += 40;

  const name = String(voice.name ?? '').toLowerCase();
  // Natural / neural voices sound far better than the old system ones.
  if (name.includes('natural') || name.includes('neural')) score += 40;
  if (name.includes('online')) score += 15;
  if (name.includes('google')) score += 30;
  if (name.includes('premium') || name.includes('enhanced')) score += 25;
  if (name.includes('multilingual')) score -= 10; // good, but not made for this language

  const female = FEMALE_NAMES.some((w) => hasWord(name, w));
  const male = !female && MALE_NAMES.some((w) => hasWord(name, w));
  if (female) score += 20;
  if (male) score -= 20;

  if (voice.default) score += 2;
  return score;
}

/** Every voice that can speak the language, best first. */
export function rankVoices(voices, langCode) {
  return (voices ?? [])
    .map((voice, index) => ({ voice, index, score: scoreVoice(voice, langCode) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.voice);
}

/**
 * The voice to use: the one the user picked by name if it is still there,
 * otherwise the best-scoring one, otherwise null.
 */
export function pickVoice(voices, langCode, preferredName) {
  const ranked = rankVoices(voices, langCode);
  if (preferredName) {
    const chosen = ranked.find((v) => v.name === preferredName);
    if (chosen) return chosen;
  }
  return ranked[0] ?? null;
}

/** A short name for the voice menu: "Microsoft Swara Online (Natural)". */
export function voiceLabel(voice) {
  if (!voice) return '';
  return String(voice.name ?? '').replace(/\s+-\s+.*$/, '').trim() || String(voice.lang ?? '');
}
