// Tests for the voice: choosing a voice, wording for speech, and the clips.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { scoreVoice, rankVoices, pickVoice, voiceLabel, VOICE_TUNING } from '../public/js/voices.js';
import {
  NUMBER_NAMES, numberToWords, forSpeech, clipIds, clipList, clipText, clipFile, questionClip, labelClip,
} from '../public/js/saytext.js';
import { BRAND, LANGS, QUESTIONS, STRINGS, SPEECH, CLIP_KEYS } from '../public/js/config.js';
import { CLIPS } from '../public/js/clips.js';
import { createState, step, parseNumber } from '../public/js/logic.js';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const v = (name, lang, extra = {}) => ({ name, lang, ...extra });

// What Edge on Windows offers (a sample), in the order Edge lists them.
const EDGE = [
  v('Microsoft Heera - English (India)', 'en-IN', { default: true }),
  v('Microsoft Ravi - English (India)', 'en-IN'),
  v('Microsoft Hemant - Hindi (India)', 'hi-IN'),
  v('Microsoft Kalpana - Hindi (India)', 'hi-IN'),
  v('Microsoft Madhur Online (Natural) - Hindi (India)', 'hi-IN'),
  v('Microsoft Swara Online (Natural) - Hindi (India)', 'hi-IN'),
  v('Microsoft Bashkar Online (Natural) - Bangla (India)', 'bn-IN'),
  v('Microsoft Tanishaa Online (Natural) - Bangla (India)', 'bn-IN'),
  v('Microsoft Nabanita Online (Natural) - Bangla (Bangladesh)', 'bn-BD'),
  v('Microsoft Prabhat Online (Natural) - English (India)', 'en-IN'),
  v('Microsoft Neerja Online (Natural) - English (India)', 'en-IN'),
  v('Microsoft Aria Online (Natural) - English (United States)', 'en-US'),
];
const CHROME = [
  v('Google US English', 'en-US', { default: true }),
  v('Google UK English Female', 'en-GB'),
  v('Google हिन्दी', 'hi-IN'),
  v('Google বাংলা', 'bn-IN'),
];

test('Edge: the natural female voice wins for each language', () => {
  assert.match(pickVoice(EDGE, 'hi-IN').name, /Swara/);
  assert.match(pickVoice(EDGE, 'bn-IN').name, /Tanishaa/);
  assert.match(pickVoice(EDGE, 'en-IN').name, /Neerja/);
});

test('Chrome: the Google voice for the language is chosen', () => {
  assert.equal(pickVoice(CHROME, 'hi-IN').name, 'Google हिन्दी');
  assert.equal(pickVoice(CHROME, 'bn-IN').name, 'Google বাংলা');
  // No Indian English here: any English is better than silence.
  assert.match(pickVoice(CHROME, 'en-IN').name, /English/);
});

test('exact locale beats language-only, natural beats plain, female beats male', () => {
  const plain = v('Some Voice', 'hi-IN');
  assert.ok(scoreVoice(plain, 'hi-IN') > scoreVoice(v('Some Voice', 'hi'), 'hi-IN'));
  assert.ok(scoreVoice(v('Tanishaa', 'bn-IN'), 'bn-IN') > scoreVoice(v('Nabanita (Natural)', 'bn-BD'), 'bn-IN'));
  assert.ok(scoreVoice(v('X Online (Natural)', 'hi-IN'), 'hi-IN') > scoreVoice(plain, 'hi-IN'));
  assert.ok(scoreVoice(v('Microsoft Kalpana', 'hi-IN'), 'hi-IN') > scoreVoice(v('Microsoft Hemant', 'hi-IN'), 'hi-IN'));
  assert.equal(scoreVoice(v('Google español', 'es-ES'), 'hi-IN'), -1);
  // Old Android writes tags with an underscore.
  assert.ok(scoreVoice(v('Hindi India', 'hi_IN'), 'hi-IN') >= 100);
  // "Roman" must not count as a man's voice because it contains "man".
  assert.equal(scoreVoice(v('Roman', 'en-IN'), 'en-IN'), scoreVoice(v('Plain', 'en-IN'), 'en-IN'));
});

test('no voice for the language gives null, and the user choice is kept', () => {
  assert.equal(pickVoice(CHROME.slice(0, 2), 'bn-IN'), null);
  assert.equal(pickVoice([], 'hi-IN'), null);
  assert.equal(pickVoice(undefined, 'hi-IN'), null);
  assert.match(pickVoice(EDGE, 'hi-IN', 'Microsoft Kalpana - Hindi (India)').name, /Kalpana/);
  // A choice that has gone away falls back to the best one.
  assert.match(pickVoice(EDGE, 'hi-IN', 'Not There').name, /Swara/);
  // A voice of another language can never be chosen for this one.
  assert.match(pickVoice(EDGE, 'hi-IN', 'Microsoft Neerja Online (Natural) - English (India)').name, /Swara/);
});

test('ranking lists every usable voice once, best first', () => {
  const ranked = rankVoices(EDGE, 'hi-IN');
  assert.equal(ranked.length, 4);
  assert.match(ranked[0].name, /Swara/);
  assert.equal(voiceLabel(ranked[0]), 'Microsoft Swara Online (Natural)');
  assert.equal(voiceLabel(null), '');
});

test('the voice is a little slower than normal and never extreme', () => {
  assert.ok(VOICE_TUNING.rate < 1 && VOICE_TUNING.rate >= 0.85);
  assert.ok(VOICE_TUNING.slowRate < VOICE_TUNING.rate && VOICE_TUNING.slowRate >= 0.7);
  assert.ok(VOICE_TUNING.pitch >= 1 && VOICE_TUNING.pitch <= 1.15);
});

test('number words: 101 different words per language, and the parser reads them back', () => {
  for (const lang of ['hi', 'bn']) {
    assert.equal(NUMBER_NAMES[lang].length, 101);
    assert.equal(new Set(NUMBER_NAMES[lang]).size, 101, lang);
    for (let n = 0; n <= 100; n++) assert.equal(parseNumber(NUMBER_NAMES[lang][n]), n, `${lang} ${n}`);
  }
  assert.equal(numberToWords(34, 'hi'), 'चौंतीस');
  assert.equal(numberToWords(34, 'bn'), 'চৌত্রিশ');
  assert.equal(numberToWords(120, 'hi'), 'एक सौ बीस');
  assert.equal(numberToWords(120, 'bn'), 'একশো কুড়ি');
  assert.equal(numberToWords(34, 'en'), null);
  assert.equal(numberToWords(200, 'hi'), null);
  assert.equal(numberToWords(3.5, 'hi'), null);
});

test('text for speech: numbers in the language, no slashes, brackets or colons', () => {
  assert.equal(forSpeech('34', 'hi'), 'चौंतीस');
  assert.equal(forSpeech('৩৪ বছর', 'bn'), 'চৌত্রিশ বছর');
  assert.equal(forSpeech('3 दिन से बुखार', 'hi'), 'तीन दिन से बुखार');
  assert.equal(forSpeech('34 years', 'en'), '34 years');
  // A phone number is read digit by digit.
  assert.equal(forSpeech('98300', 'hi'), 'नौ आठ तीन शून्य शून्य');
  assert.equal(forSpeech('9830012345', 'en'), '9 8 3 0 0 1 2 3 4 5');
  assert.equal(forSpeech('007', 'bn'), 'শূন্য শূন্য সাত');
  assert.equal(forSpeech('गाँव / इलाका', 'hi'), 'गाँव, इलाका');
  assert.equal(forSpeech('Main problem (in the patient\'s words)', 'en'), "Main problem, in the patient's words");
  assert.equal(forSpeech('Name: Rina Das.', 'en'), 'Name, Rina Das.');
  assert.equal(forSpeech('', 'hi'), '');
  for (const lang of Object.keys(LANGS)) {
    for (const clip of clipList().filter((c) => c.lang === lang)) {
      assert.doesNotMatch(clip.text, /[/()\[\]:;{}]/, `${clip.file}: ${clip.text}`);
      if (lang !== 'en') {
        assert.doesNotMatch(clip.text, /\d/, `${clip.file} has a digit`);
        assert.doesNotMatch(clip.text, /[A-Za-z]/, `${clip.file} has Latin letters`);
      }
    }
  }
});

test('every fixed sentence has a clip id, words, and a recorded file', () => {
  const ids = clipIds();
  assert.equal(ids.length, CLIP_KEYS.length + QUESTIONS.length * 3);
  assert.equal(new Set(ids).size, ids.length);
  for (const key of CLIP_KEYS) assert.ok(SPEECH[key] || STRINGS[key], key);
  for (const lang of Object.keys(LANGS)) {
    for (const id of ids) {
      const text = clipText(id, lang);
      assert.ok(text && text.length > 1, `${lang} ${id}`);
      const file = join(pub, 'audio', lang, clipFile(id));
      assert.ok(existsSync(file), `${lang}/${clipFile(id)} is missing`);
      assert.ok(statSync(file).size > 3000, `${lang}/${clipFile(id)} is too small`);
      const seconds = CLIPS[lang][id];
      assert.ok(seconds >= 0.4 && seconds <= 20, `${lang} ${id}: ${seconds}s`);
      // Not cut short and not padded with silence: a loose check on speed.
      assert.ok(seconds / text.length >= 0.03, `${lang} ${id} is too short for its words`);
      assert.ok(seconds / text.length <= 0.25 || seconds <= 2, `${lang} ${id} is too long for its words`);
    }
    // No stray files that the app never plays.
    assert.equal(readdirSync(join(pub, 'audio', lang)).length, ids.length, lang);
  }
  assert.equal(clipText('nope', 'en'), null);
});

test('no recorded clip says the product name, so a rename needs no new audio', () => {
  const names = Object.values(BRAND.name).flatMap((n) => n.split(' '));
  for (const clip of clipList()) {
    for (const word of names) assert.ok(!clip.text.includes(word), `${clip.file} says "${word}"`);
  }
  // The name is in one place: nothing in STRINGS repeats it.
  const all = JSON.stringify(STRINGS);
  for (const name of Object.values(BRAND.name)) assert.ok(!all.includes(name));
  for (const key of ['name', 'tagline', 'descriptor', 'prototype']) {
    for (const lang of Object.keys(LANGS)) assert.ok(BRAND[key][lang], `${key}.${lang}`);
  }
  const page = readFileSync(join(pub, 'index.html'), 'utf8');
  assert.match(page, /Prototype, not an official government service/);
});

test('logic says each line as clips plus the live answer', () => {
  let out = step(createState(), { type: 'language', lang: 'hi' });
  for (const line of out.say) {
    for (const part of line.parts) if (part.clip) assert.ok(CLIPS.hi[part.clip], part.clip);
  }
  assert.deepEqual(out.say.at(-1).parts, [{ clip: questionClip('name') }]);
  out = step(out.state, { type: 'heard', text: 'रीना दास', confidence: 0.9 });
  assert.deepEqual(out.say[0].parts, [{ clip: 'heardPrefix' }, { tts: 'रीना दास' }, { clip: 'isThatRight' }]);
  // The words on screen stay exactly as before.
  assert.equal(out.say[0].text, STRINGS.heard.hi.replace('{answer}', 'रीना दास'));
});

test('review reads a recorded label and then the answer; slow mode uses the short question', () => {
  let out = step(createState(), { type: 'language', lang: 'en' });
  const answers = ['Rina Das', '34', 'female', 'Liluah', 'fever', '3 days', 'none', 'no'];
  for (const a of answers) {
    out = step(out.state, { type: 'heard', text: a, confidence: 0.9 });
    out = step(out.state, { type: 'heard', text: 'yes', confidence: 0.9 });
  }
  assert.equal(out.state.phase, 'review');
  assert.deepEqual(out.say[1].parts[0], { clip: labelClip('name') });
  assert.equal(out.say[1].parts[1].tts, 'Rina Das');
  for (const line of out.say) for (const part of line.parts) if (part.clip) assert.ok(CLIPS.en[part.clip], part.clip);

  let slow = step(createState(), { type: 'language', lang: 'bn' });
  slow = step(slow.state, { type: 'unclear' });
  slow = step(slow.state, { type: 'unclear' });
  assert.ok(slow.state.slow);
  assert.deepEqual(slow.say.at(-1).parts, [{ clip: questionClip('name', true) }]);
});

test('the header language switch keeps the answers and asks again in the new language', () => {
  let out = step(createState(), { type: 'language', lang: 'en' });
  out = step(out.state, { type: 'heard', text: 'Rina Das', confidence: 0.9 });
  out = step(out.state, { type: 'heard', text: 'yes', confidence: 0.9 });
  const before = out.state;
  out = step(before, { type: 'switch', lang: 'bn' });
  assert.equal(out.state.lang, 'bn');
  assert.equal(out.state.index, before.index);
  assert.deepEqual(out.state.answers, before.answers);
  assert.equal(out.say.at(-1).text, QUESTIONS[before.index].ask.bn);
  // Before a language is chosen, the switch simply chooses it.
  assert.equal(step(createState(), { type: 'switch', lang: 'hi' }).state.lang, 'hi');
  // An unknown language changes nothing.
  assert.equal(step(before, { type: 'switch', lang: 'xx' }).state.lang, 'en');
});
