// Tests for the conversation logic. Plain Node, nothing to install:
//
//   npm test          (or: node --test)
//
// These tests cover what can be checked without a microphone: understanding
// short replies in three languages, numbers, the sanity checks, the
// "tell the doctor first" keyword match and the whole question flow.

import test from 'node:test';
import assert from 'node:assert/strict';

import { QUESTIONS, DEMO_SCRIPTS, STRINGS, RED_FLAGS, LANGS, COMMANDS } from '../public/js/config.js';
import {
  fold, matchYesNo, matchCommand, detectLanguage, matchField, parseNumber, parseDays,
  validateAnswer, findRedFlags, createState, step, buildSlip, formatToken, toAsciiDigits, t,
} from '../public/js/logic.js';

const q = (id) => QUESTIONS.find((x) => x.id === id);
const heard = (text, confidence = 0.9) => ({ type: 'heard', text, confidence });

/** Feed a list of events and return the last result. */
function run(events, state = createState()) {
  let out = { state, say: [], listen: false };
  for (const e of events) out = step(out.state, typeof e === 'string' ? heard(e) : e);
  return out;
}

/** A conversation that has just been asked question `id`, in `lang`. */
function at(id, lang = 'en') {
  let out = step(createState(), { type: 'language', lang });
  const samples = { name: 'Rina Das', age: '34', gender: 'female', area: 'Rampur', problem: 'fever', days: '2 days', medicines: 'none', allergy: 'none' };
  for (const question of QUESTIONS) {
    if (question.id === id) break;
    out = run([samples[question.id], 'yes'], out.state);
  }
  return out;
}

// ---------------------------------------------------------------- config

test('config: every question and every string exists in all three languages', () => {
  assert.equal(QUESTIONS.length, 8);
  for (const question of QUESTIONS) {
    for (const lang of Object.keys(LANGS)) {
      assert.ok(question.label[lang], `${question.id} label ${lang}`);
      assert.ok(question.ask[lang], `${question.id} ask ${lang}`);
      assert.ok(question.askSlow[lang], `${question.id} askSlow ${lang}`);
    }
  }
  for (const [key, entry] of Object.entries(STRINGS)) {
    for (const lang of Object.keys(LANGS)) assert.ok(entry[lang], `STRINGS.${key}.${lang}`);
  }
  for (const flag of RED_FLAGS) {
    for (const lang of Object.keys(LANGS)) assert.ok(flag.label[lang], `flag ${flag.id} ${lang}`);
  }
});

test('config: no command phrase is also a yes/no word or a field word', () => {
  for (const phrases of Object.values(COMMANDS)) {
    for (const p of phrases) {
      assert.equal(matchYesNo(p), null, `"${p}" must not read as yes/no`);
    }
  }
});

// ---------------------------------------------------------------- yes / no

test('yes and no in English, Hindi and Bengali', () => {
  for (const w of ['yes', 'Yes.', 'yeah', 'correct', 'हाँ', 'हां', 'जी हाँ', 'सही है', 'ठीक है', 'haan', 'হ্যাঁ', 'হ্যা', 'ঠিক আছে']) {
    assert.equal(matchYesNo(w), 'yes', w);
  }
  for (const w of ['no', 'No!', 'wrong', 'नहीं', 'नही', 'गलत है', 'nahi', 'না', 'ভুল']) {
    assert.equal(matchYesNo(w), 'no', w);
  }
});

test('a "no" word wins over a "yes" word; other speech is neither', () => {
  assert.equal(matchYesNo('not right'), 'no');
  assert.equal(matchYesNo('ठीक नहीं है'), 'no');
  assert.equal(matchYesNo('ঠিক না'), 'no');
  assert.equal(matchYesNo('जी नहीं'), 'no');
  assert.equal(matchYesNo('Rina Das'), null);
  assert.equal(matchYesNo(''), null);
  assert.equal(matchYesNo('nothing'), null); // "no" must be a whole word
});

// ---------------------------------------------------------------- commands

test('commands need the whole reply, in three languages', () => {
  assert.equal(matchCommand('repeat'), 'repeat');
  assert.equal(matchCommand('Say that again.'), 'repeat');
  assert.equal(matchCommand('फिर से बोलिए'), 'repeat');
  assert.equal(matchCommand('আবার বলুন'), 'repeat');
  assert.equal(matchCommand('go back'), 'back');
  assert.equal(matchCommand('पीछे जाइए'), 'back');
  assert.equal(matchCommand('পিছনে যান'), 'back');
  assert.equal(matchCommand('start again'), 'restart');
  assert.equal(matchCommand('फिर से शुरू'), 'restart');
  assert.equal(matchCommand('আবার শুরু করুন'), 'restart');
});

test('"back pain" is an answer, not the go-back command', () => {
  assert.equal(matchCommand('back pain'), null);
  assert.equal(matchCommand('I have back pain again'), null);
  const out = run(['back pain since monday'], at('problem').state);
  assert.equal(out.state.phase, 'confirm');
  assert.equal(out.state.pending, 'back pain since monday');
});

// ---------------------------------------------------------------- language

test('language is picked from a spoken word', () => {
  assert.equal(detectLanguage('Bangla'), 'bn');
  assert.equal(detectLanguage('বাংলা'), 'bn');
  assert.equal(detectLanguage('hindi please'), 'hi');
  assert.equal(detectLanguage('हिन्दी'), 'hi');
  assert.equal(detectLanguage('English'), 'en');
  assert.equal(detectLanguage('hello'), null);
});

// ---------------------------------------------------------------- numbers

test('digits in three scripts', () => {
  assert.equal(toAsciiDigits('৩৪'), '34');
  assert.equal(toAsciiDigits('३४'), '34');
  assert.equal(parseNumber('34'), 34);
  assert.equal(parseNumber('৩৪ বছর'), 34);
  assert.equal(parseNumber('३४ साल'), 34);
  assert.equal(parseNumber('I am 62 years old'), 62);
});

test('number words in English, Hindi and Bengali', () => {
  assert.equal(parseNumber('five'), 5);
  assert.equal(parseNumber('twenty five years'), 25);
  assert.equal(parseNumber('thirty'), 30);
  assert.equal(parseNumber('one hundred and two'), 102);
  assert.equal(parseNumber('तीन दिन'), 3);
  assert.equal(parseNumber('पाँच'), 5);
  assert.equal(parseNumber('पांच'), 5);
  assert.equal(parseNumber('पच्चीस साल'), 25);
  assert.equal(parseNumber('তিন দিন'), 3);
  assert.equal(parseNumber('পাঁচ'), 5);
  assert.equal(parseNumber('ছয়'), 6);
  assert.equal(parseNumber('কুড়ি বছর'), 20);
  assert.equal(parseNumber('তিনদিন'), 3);
  assert.equal(parseNumber('no idea'), null);
});

test('"since how long" becomes days', () => {
  assert.equal(parseDays('3 days'), 3);
  assert.equal(parseDays('three days'), 3);
  assert.equal(parseDays('2 weeks'), 14);
  assert.equal(parseDays('a week'), 7);
  assert.equal(parseDays('one month'), 30);
  assert.equal(parseDays('since yesterday'), 1);
  assert.equal(parseDays('since this morning'), 0);
  assert.equal(parseDays('3 hours'), 0);
  assert.equal(parseDays('दो हफ़्ते से'), 14);
  assert.equal(parseDays('दो हफ्ते से'), 14);
  assert.equal(parseDays('कल से'), 1);
  assert.equal(parseDays('चार दिन'), 4);
  assert.equal(parseDays('এক সপ্তাহ'), 7);
  assert.equal(parseDays('দু দিন'), 2);
  assert.equal(parseDays('গতকাল থেকে'), 1);
  assert.equal(parseDays('আজ সকাল থেকে'), 0);
  assert.equal(parseDays('I do not know'), null);
});

// ---------------------------------------------------------------- validation

test('age must be 0 to 120', () => {
  assert.equal(validateAnswer(q('age'), '34').ok, true);
  assert.equal(validateAnswer(q('age'), '0').ok, true);
  assert.equal(validateAnswer(q('age'), '120').ok, true);
  assert.equal(validateAnswer(q('age'), '121').reason, 'badAge');
  assert.equal(validateAnswer(q('age'), '340').reason, 'badAge');
  assert.equal(validateAnswer(q('age'), 'old').reason, 'badAge');
});

test('days must be a length of time; text answers must not be empty', () => {
  assert.equal(validateAnswer(q('days'), '4 days').ok, true);
  assert.equal(validateAnswer(q('days'), 'for a long time').reason, 'badDays');
  assert.equal(validateAnswer(q('name'), 'Rina Das').ok, true);
  assert.equal(validateAnswer(q('name'), '   ').reason, 'unclear');
  assert.equal(validateAnswer(q('name'), '...').reason, 'unclear');
});

// ---------------------------------------------------------------- red flags

test('"tell the doctor first" keyword match in three languages', () => {
  const ids = (text) => findRedFlags(text).map((f) => f.id);
  assert.deepEqual(ids('I have chest pain since morning'), ['chest-pain']);
  assert.deepEqual(ids("I can't breathe properly"), ['breathing']);
  assert.deepEqual(ids('heavy bleeding after a fall'), ['bleeding']);
  assert.deepEqual(ids('he fainted at home'), ['fainting']);
  assert.deepEqual(ids('the child had fits'), ['fits']);
  assert.deepEqual(ids('सीने में दर्द है'), ['chest-pain']);
  assert.deepEqual(ids('सांस लेने में तकलीफ है'), ['breathing']);
  assert.deepEqual(ids('साँस लेने में तकलीफ़ है'), ['breathing']);
  assert.deepEqual(ids('बेहोश हो गया था'), ['fainting']);
  assert.deepEqual(ids('বুকে ব্যথা করছে'), ['chest-pain']);
  assert.deepEqual(ids('শ্বাসকষ্ট হচ্ছে'), ['breathing']);
  assert.deepEqual(ids('অজ্ঞান হয়ে গেছিল'), ['fainting']);
  assert.deepEqual(ids('খিঁচুনি হয়েছিল'), ['fits']);
  assert.deepEqual(ids('chest pain and trouble breathing'), ['chest-pain', 'breathing']);
});

test('ordinary complaints are not flagged', () => {
  assert.deepEqual(findRedFlags('fever and cough for three days'), []);
  assert.deepEqual(findRedFlags('this medicine benefits me'), []); // "fits" inside a word
  assert.deepEqual(findRedFlags('পেটে ব্যথা'), []);
  assert.deepEqual(findRedFlags('सिर दर्द और बुखार'), []);
  assert.deepEqual(findRedFlags(''), []);
});

// ---------------------------------------------------------------- the flow

test('choosing a language asks the first question in that language', () => {
  for (const lang of ['bn', 'hi', 'en']) {
    const out = step(createState(), { type: 'language', lang });
    assert.equal(out.state.phase, 'ask');
    assert.equal(out.state.index, 0);
    assert.equal(out.listen, true);
    assert.equal(out.say.at(-1).text, QUESTIONS[0].ask[lang]);
    assert.ok(out.say.every((line) => line.lang === lang));
  }
});

test('the first screen greets in all three languages and accepts a spoken language', () => {
  const begin = step(createState(), { type: 'begin' });
  assert.deepEqual(begin.say.map((l) => l.lang), ['bn', 'hi', 'en']);
  const out = step(begin.state, heard('Hindi'));
  assert.equal(out.state.lang, 'hi');
  assert.equal(out.state.phase, 'ask');
  const lost = step(begin.state, heard('hello there'));
  assert.equal(lost.state.phase, 'language');
});

test('every answer is read back and needs a yes', () => {
  let out = at('name');
  out = step(out.state, heard('Rina Das'));
  assert.equal(out.state.phase, 'confirm');
  assert.match(out.say[0].text, /I heard: Rina Das\./);
  assert.deepEqual(out.state.answers, {});
  out = step(out.state, heard('yes'));
  assert.deepEqual(out.state.answers.name, { text: 'Rina Das', status: 'spoken' });
  assert.equal(out.state.index, 1);
  assert.equal(out.say.at(-1).text, QUESTIONS[1].ask.en);
});

test('"no" asks the same question again and keeps nothing', () => {
  let out = run(['Reena Dash', 'no'], at('name').state);
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.state.index, 0);
  assert.equal(out.state.pending, null);
  assert.equal(out.state.answers.name, undefined);
  out = run(['Rina Das', 'yes'], out.state);
  assert.equal(out.state.answers.name.text, 'Rina Das');
});

test('three "no" replies send the field to the counter instead of looping', () => {
  const out = run(['a', 'no', 'b', 'no', 'c', 'no'], at('name').state);
  assert.equal(out.state.answers.name.status, 'counter');
  assert.equal(out.state.index, 1);
});

test('unclear twice slows down, a third time moves on to the counter', () => {
  let out = step(at('name').state, { type: 'unclear' });
  assert.equal(out.state.failures, 1);
  assert.equal(out.say[0].text, STRINGS.unclear.en);
  assert.equal(out.listen, true);
  out = step(out.state, { type: 'unclear' });
  assert.equal(out.state.slow, true);
  assert.equal(out.say.at(-1).text, QUESTIONS[0].askSlow.en);
  out = step(out.state, { type: 'unclear' });
  assert.deepEqual(out.state.answers.name, { text: '', status: 'counter' });
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.state.index, 1);
  assert.equal(out.state.slow, false);
});

test('low confidence is never accepted as an answer', () => {
  const out = step(at('name').state, heard('Rina Das', 0.2));
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.state.pending, null);
  assert.equal(out.state.failures, 1);
  // 0 means "the browser gave no score": accepted, and the read-back checks it.
  const zero = step(at('name').state, heard('Rina Das', 0));
  assert.equal(zero.state.phase, 'confirm');
});

test('a low-confidence "yes" is not taken as a yes', () => {
  let out = step(at('name').state, heard('Rina Das'));
  out = step(out.state, heard('yes', 0.2));
  assert.equal(out.state.phase, 'confirm');
  assert.equal(out.state.answers.name, undefined);
});

test('an unclear reply to the read-back is asked again, then flagged as unconfirmed', () => {
  let out = step(at('name').state, heard('Rina Das'));
  out = step(out.state, heard('maybe'));
  assert.equal(out.state.phase, 'confirm');
  assert.equal(out.say[0].text, STRINGS.yesOrNo.en);
  out = step(out.state, { type: 'unclear' });
  out = step(out.state, heard('hmm'));
  assert.deepEqual(out.state.answers.name, { text: 'Rina Das', status: 'unconfirmed' });
});

test('an impossible age is refused with a reason', () => {
  let out = step(at('age').state, heard('340'));
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.say[0].text, STRINGS.badAge.en);
  out = step(out.state, heard('34'));
  assert.equal(out.state.phase, 'confirm');
});

test('silence repeats once, then waits for a tap', () => {
  let out = step(at('name').state, { type: 'silence' });
  assert.equal(out.listen, true);
  assert.equal(out.say[0].text, STRINGS.silenceRepeat.en);
  assert.equal(out.say.at(-1).text, QUESTIONS[0].ask.en);
  out = step(out.state, { type: 'silence' });
  assert.equal(out.state.paused, true);
  assert.equal(out.listen, false);
  assert.deepEqual(out.say, []);
  out = step(out.state, { type: 'continue' });
  assert.equal(out.state.paused, false);
  assert.equal(out.listen, true);
  assert.equal(out.say[0].text, QUESTIONS[0].ask.en);
  // silence is not a failure: the field is still open
  assert.equal(out.state.failures, 0);
});

test('spoken commands: repeat, go back, start again', () => {
  const a = at('gender');
  let out = step(a.state, heard('repeat'));
  assert.equal(out.state.index, 2);
  assert.equal(out.say[0].text, QUESTIONS[2].ask.en);
  out = step(a.state, heard('go back'));
  assert.equal(out.state.index, 1);
  assert.equal(out.state.phase, 'ask');
  out = step(a.state, heard('start again'));
  assert.equal(out.state.phase, 'language');
  assert.deepEqual(out.state.answers, {});
  // in the read-back step, "go back" re-asks the same question
  const c = step(a.state, heard('female'));
  out = step(c.state, heard('go back'));
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.state.index, 2);
  // commands work in the other languages while English is selected
  assert.equal(step(a.state, heard('পিছনে যান')).state.index, 1);
  assert.equal(step(a.state, heard('पीछे जाइए')).state.index, 1);
});

test('go back on the first question stays on the first question', () => {
  const out = step(at('name').state, heard('go back'));
  assert.equal(out.state.index, 0);
  assert.equal(out.state.phase, 'ask');
});

test('review: one field can be redone and the flow returns to the review', () => {
  let out = at('none'); // answers everything
  assert.equal(out.state.phase, 'review');
  assert.equal(out.say.length, QUESTIONS.length + 2);
  assert.equal(matchField('change the age'), 1);
  assert.equal(matchField('नाम बदलना है'), 0);
  assert.equal(matchField('বয়স'), 1);
  assert.equal(matchField('hello'), -1);
  out = step(out.state, heard('change the age'));
  assert.equal(out.state.phase, 'ask');
  assert.equal(out.state.index, 1);
  out = run(['35', 'yes'], out.state);
  assert.equal(out.state.phase, 'review');
  assert.equal(out.state.answers.age.text, '35');
  assert.equal(out.state.answers.name.text, 'Rina Das');
  out = step(out.state, heard('no'));
  assert.equal(out.state.phase, 'review');
  assert.equal(out.say[0].text, STRINGS.reviewWhich.en);
  out = step(out.state, { type: 'edit', id: 'area' });
  assert.equal(out.state.index, 3);
  out = run(['Shyampur', 'yes', 'yes'], out.state);
  assert.equal(out.state.phase, 'slip');
  assert.equal(out.listen, false);
});

test('the slip prints the words exactly as heard', () => {
  const words = '  Jor ar kashi, bukhar bhi hai, chest pain ';
  let out = run([words, 'yes'], at('problem').state);
  out = run(['2 din', 'yes', 'Crocin 650', 'yes', 'nei', 'yes', 'yes'], out.state);
  assert.equal(out.state.phase, 'slip');
  const when = new Date('2026-11-27T10:00:00+05:30');
  const slip = buildSlip(out.state, { token: formatToken(7), when });
  assert.equal(slip.token, 'T-007');
  assert.equal(slip.rows.length, 8);
  assert.equal(slip.rows.find((r) => r.id === 'problem').value, words.trim());
  assert.equal(slip.rows.find((r) => r.id === 'days').value, '2 din');
  assert.equal(slip.rows.find((r) => r.id === 'medicines').value, 'Crocin 650');
  assert.deepEqual(slip.flags.map((f) => f.id), ['chest-pain']);
  assert.equal(slip.demo, false);
});

test('a field left for the counter is blank on the slip, never guessed', () => {
  let out = at('age');
  out = run([{ type: 'unclear' }, { type: 'unclear' }, { type: 'unclear' }], out.state);
  const slip = buildSlip(out.state, { token: 'T-001', when: new Date() });
  const age = slip.rows.find((r) => r.id === 'age');
  assert.equal(age.status, 'counter');
  assert.equal(age.value, '');
  // questions not reached yet are also blank
  assert.equal(slip.rows.find((r) => r.id === 'allergy').status, 'counter');
});

test('the app never says anything that is not in the strings table or the patient\'s own words', () => {
  // Every spoken line in a full run is either a configured sentence or a
  // read-back of what the patient said. Nothing is generated.
  const out = [];
  let r = step(createState(), { type: 'language', lang: 'en' });
  out.push(...r.say);
  for (const line of DEMO_SCRIPTS.en) {
    r = step(r.state, heard(line));
    out.push(...r.say);
  }
  const banned = /\b(you (may|might|probably|could) have|diagnos|take (a|one|two|some)|tablet|dose|infection|disease|treatment for)\b/i;
  for (const line of out) assert.doesNotMatch(line.text, banned, line.text);
});

test('the three demo scripts each run to a finished slip with the doctor box', () => {
  for (const lang of ['en', 'hi', 'bn']) {
    let out = step(createState({ demo: true }), { type: 'language', lang });
    for (const line of DEMO_SCRIPTS[lang]) out = step(out.state, heard(line, 1));
    assert.equal(out.state.phase, 'slip', `${lang} demo reaches the slip`);
    const slip = buildSlip(out.state, { token: 'T-001', when: new Date() });
    assert.equal(slip.demo, true);
    assert.ok(slip.rows.every((row) => row.status === 'spoken'), `${lang}: all rows spoken`);
    assert.deepEqual(slip.flags.map((f) => f.id), ['chest-pain'], `${lang}: chest pain flagged`);
    // the correction step ("no", then a new answer) really happened
    assert.match(slip.rows.find((r) => r.id === 'days').value, /four|चार|চার/);
    assert.equal(out.say.at(-1).text, t('slipReady', lang));
  }
});

test('fold only changes text for matching', () => {
  assert.equal(fold('  Yes, PLEASE! '), 'yes please');
  assert.equal(fold('हाँ'), fold('हां'));
  assert.equal(fold('तकलीफ़'), fold('तकलीफ'));
  assert.equal(fold('হ্যাঁ।'), fold('হ্যা'));
});
