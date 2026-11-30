// Bharosa Vaani - the screen.
//
// This file connects three things:
//   logic.js   decides what to say next          (no browser code)
//   speech.js  speaks and listens                (recorded clips + Web Speech API)
//   the page   shows the question, the answer, the review and the slip
//
// One "turn" is: take an event -> ask logic.js what happens -> draw the
// screen -> speak -> listen -> the result becomes the next event.
// Answers live only in the `state` variable below. Nothing is written to
// storage and no network request is made by this app.

import { BRAND, LANGS, LIMITS, QUESTIONS, DEMO_SCRIPTS, SPEECH } from './config.js';
import { createState, step, t, answerText, questionText, buildSlip, formatToken } from './logic.js';
import * as speech from './speech.js';
import { icon } from './icons.js';
import { voiceLabel } from './voices.js';

const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------
// App state (memory only)
// ---------------------------------------------------------------------------

let state = createState(); // the conversation, see logic.js
let runId = 0; // each turn gets a number; an older turn stops when it changes
let mode = 'voice'; // 'voice' = microphone, 'typed' = text box fallback
let activity = 'idle'; // idle | speaking | reading | listening | typed | paused
let micProblem = null; // STRINGS key explaining why the microphone is not used
let voiceProblem = false; // true when a whole sentence could not be spoken
let answerVoiceProblem = false; // true when only the patient's own words could not be read aloud
let voicePanelOpen = false;
let tokenCounter = 0; // slips made since the page was opened
let slipData = null; // the slip on screen, if any

// Demo mode
let demoId = 0; // changes when a demo is started or stopped
let demoActive = false;
let demoFast = false; // "Skip to the slip": no voice, no pauses
let patientLine = ''; // what the sample patient just "said"

const uiLang = () => state.lang ?? 'en';
const langCode = () => LANGS[uiLang()].code;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Create an element with a class and text. Text is never treated as HTML. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Wait, but give up early when the demo is skipped or stopped. */
async function pause(ms, myDemo) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (demoFast || myDemo !== demoId) return;
    await new Promise((r) => setTimeout(r, 80));
  }
}

/** The logo mark, copied from the <template> in index.html. */
function logoMark() {
  return $('tpl-mark').content.firstElementChild.cloneNode(true);
}

/** Put an icon in front of a button's text. */
function setButton(id, iconName, text) {
  $(id).replaceChildren(icon(iconName), el('span', '', text));
}

function stopEverything() {
  runId++;
  speech.stopSpeaking();
  speech.stopListening();
}

// ---------------------------------------------------------------------------
// Drawing the screen
// ---------------------------------------------------------------------------

function setActivity(next) {
  activity = next;
  const lang = uiLang();
  const mic = $('mic');
  mic.classList.toggle('is-listening', next === 'listening');
  mic.classList.toggle('is-speaking', next === 'speaking' || next === 'reading');
  mic.classList.toggle('is-paused', next === 'paused');
  const stage = document.querySelector('.mic-stage');
  stage.classList.toggle('is-listening', next === 'listening');
  stage.classList.toggle('is-speaking', next === 'speaking');
  const text = {
    idle: demoActive ? '' : t('tapMic', lang),
    reading: '', // no voice on this device: the question is on screen only
    speaking: t('speaking', lang),
    listening: t('listening', lang),
    typed: t('waitingTyped', lang),
    paused: t('tapToContinue', lang),
  }[next];
  $('status').textContent = text ?? '';
  if (state.phase === 'language') {
    $('start-status').textContent =
      next === 'listening' ? 'Listening…' : next === 'paused' ? t('tapLanguage', 'en') : '';
  }
}

/** Put the fixed labels (name, buttons, notices) into the chosen language. */
function drawLabels() {
  const lang = uiLang();
  document.documentElement.lang = lang;
  // The product name and tagline come from BRAND in config.js, nowhere else.
  document.title = `${BRAND.name.en} - ${BRAND.descriptor.en}`;
  $('brand-name').textContent = BRAND.name[lang];
  $('brand-desc').textContent = BRAND.descriptor[lang];
  $('proto-line').textContent = BRAND.prototype[lang];
  $('hero-name').textContent = state.lang ? BRAND.name[lang] : `${BRAND.name.en} · ${BRAND.name.hi} · ${BRAND.name.bn}`;
  $('tagline').textContent = state.lang ? BRAND.tagline[lang] : `${BRAND.tagline.hi} · ${BRAND.tagline.bn}`;
  $('tagline-latin').textContent = state.lang ? BRAND.taglineLatin : `${BRAND.taglineLatin} · ${BRAND.tagline.en}`;
  $('foot-name').textContent = BRAND.name[lang];
  $('intake-only').textContent = t('intakeOnly', lang);
  $('privacy').textContent = t('privacy', lang);
  $('btn-restart-top').textContent = t('btnRestart', lang);
  $('btn-voice-text').textContent = t('btnVoice', lang);
  setButton('btn-yes', 'check', t('btnYes', lang));
  setButton('btn-no', 'cross', t('btnNo', lang));
  setButton('btn-repeat', 'repeat', t('btnRepeat', lang));
  setButton('btn-back', 'back', t('btnBack', lang));
  setButton('btn-mode', mode === 'typed' ? 'mic' : 'keyboard', mode === 'typed' ? t('btnMic', lang) : t('btnType', lang));
  setButton('btn-all-correct', 'check', t('btnAllCorrect', lang));
  setButton('btn-print', 'print', t('btnPrint', lang));
  setButton('btn-next', 'next', t('btnNext', lang));
  $('done-text').textContent = t('slipDone', lang);
  $('heard-label').textContent = t('youSaid', lang);
  $('typed-input').placeholder = t('typedPlaceholder', lang);
  $('typed-label').textContent = t('typedPlaceholder', lang);
  document.querySelectorAll('.switch').forEach((b) => {
    const on = state.lang === b.dataset.switchLang;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  document.querySelector('.lang-switch').hidden = state.phase === 'slip' || demoActive;
  drawVoicePanel();
}

/** The small "Voice" panel: which voice speaks, and a sample to hear. */
function drawVoicePanel() {
  const lang = uiLang();
  const code = langCode();
  $('btn-voice').setAttribute('aria-expanded', String(voicePanelOpen));
  $('voice-panel').hidden = !voicePanelOpen;
  if (!voicePanelOpen) return;
  $('voice-title').textContent = `${t('voiceTitle', lang)} · ${LANGS[lang].name}`;
  $('voice-clips-label').textContent = t('voiceUseClips', lang);
  $('voice-clips').checked = speech.usingClips();
  $('voice-select-label').textContent = t('voiceDevice', lang);
  $('btn-clip-sample').textContent = t('voiceSampleBtn', lang);
  $('btn-voice-sample').textContent = t('voiceSampleBtn', lang);
  $('btn-clip-sample').disabled = !speech.hasClip(lang, 'voiceSample');
  const list = speech.voicesFor(code);
  const chosen = speech.voiceFor(code);
  const select = $('voice-select');
  select.replaceChildren(
    ...list.map((v) => {
      const option = el('option', '', voiceLabel(v));
      option.value = v.name;
      option.selected = Boolean(chosen && chosen.name === v.name);
      return option;
    }),
  );
  if (!list.length) select.append(el('option', '', t('voiceNone', lang)));
  select.disabled = list.length === 0;
  $('btn-voice-sample').disabled = list.length === 0;
  $('voice-note').textContent = speech.hasClip(lang, 'voiceSample') ? t('voiceRecorded', lang) : '';
}

function drawBanner() {
  const lang = uiLang();
  const lines = [];
  if (micProblem) lines.push(t(micProblem, lang));
  if (voiceProblem && state.lang) lines.push(t('noVoice', lang));
  else if (answerVoiceProblem && state.lang) lines.push(t('noVoiceAnswer', lang));
  const banner = $('banner');
  banner.replaceChildren(...lines.map((line) => el('p', '', line)));
  banner.hidden = lines.length === 0;
}

/** The progress stepper: one numbered step per question, a tick when done. */
function drawDots() {
  const nodes = [];
  QUESTIONS.forEach((q, i) => {
    const a = state.answers[q.id];
    if (i > 0) {
      const link = el('li', 'dot-link');
      link.setAttribute('aria-hidden', 'true');
      if (state.answers[QUESTIONS[i - 1].id] && a) link.classList.add('is-done');
      nodes.push(link);
    }
    const dot = el('li', 'dot');
    dot.title = q.label[uiLang()];
    if (a && a.status === 'spoken') {
      dot.classList.add('is-done');
      dot.append(icon('check'));
    } else {
      if (a) dot.classList.add('is-counter');
      dot.textContent = String(i + 1);
    }
    if (state.phase !== 'review' && i === state.index) dot.classList.add('is-current');
    nodes.push(dot);
  });
  $('dots').replaceChildren(...nodes);
}

function drawReview() {
  const lang = uiLang();
  const list = $('review-list');
  list.replaceChildren();
  for (const q of QUESTIONS) {
    const a = state.answers[q.id];
    const row = el('div', 'review-row');
    const dt = el('dt', '', '');
    dt.append(icon(q.id), el('span', '', q.label[lang]));
    row.append(dt);
    const dd = el('dd', a && a.status !== 'spoken' ? 'is-flagged' : '', answerText(a, lang));
    if (a && a.status === 'unconfirmed') dd.append(el('small', '', ' (' + t('unconfirmedMark', lang) + ')'));
    row.append(dd);
    if (!demoActive) {
      const change = el('button', 'btn btn-small', '');
      change.type = 'button';
      change.append(icon('edit'), el('span', '', t('btnChange', lang)));
      change.addEventListener('click', () => turn({ type: 'edit', id: q.id }));
      row.append(change);
    }
    list.append(row);
  }
}

/** Build the printable slip from plain data. All text goes in as text. */
function drawSlip() {
  const slip = $('slip');
  slip.replaceChildren();
  if (!slipData) return;
  const lang = slipData.lang;
  const both = (key) => (lang === 'en' ? t(key, 'en') : `${t(key, lang)} / ${t(key, 'en')}`);

  if (slipData.demo) slip.append(el('p', 'slip-demo', both('demoMark')));

  const head = el('header', 'slip-head');
  const title = el('div', 'slip-title');
  const logo = el('span', 'slip-logo');
  logo.append(logoMark());
  const names = el('div', '');
  const brand = lang === 'en' ? BRAND.name.en : `${BRAND.name[lang]} · ${BRAND.name.en}`;
  names.append(el('div', 'slip-brand', brand), el('h2', '', both('slipTitle')));
  title.append(logo, names);
  const token = el('div', 'slip-token');
  token.append(el('span', '', both('slipToken')), el('strong', '', slipData.token));
  head.append(title, token);
  slip.append(head);
  const body = el('div', 'slip-body');
  slip.append(body);

  const when = slipData.when.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  const meta = el('p', 'slip-meta');
  meta.append(
    el('span', '', `${both('slipDate')}: ${when}`),
    el('span', '', `${both('slipLanguage')}: ${slipData.languageName}`),
  );
  body.append(meta);

  if (slipData.flags.length) {
    const box = el('section', 'slip-flag');
    box.append(icon('alert'), el('h3', '', both('tellDoctor')));
    box.append(el('p', '', t('flagNote', lang, { list: slipData.flags.map((f) => f.label).join(', ') })));
    if (lang !== 'en') {
      box.append(el('p', '', t('flagNote', 'en', { list: slipData.flags.map((f) => f.labelEnglish).join(', ') })));
    }
    body.append(box);
  }

  const table = el('dl', 'slip-rows');
  for (const row of slipData.rows) {
    const line = el('div', 'slip-row');
    const dt = el('dt', '', row.label);
    if (lang !== 'en') dt.append(el('small', '', row.labelEnglish));
    const dd = el('dd');
    if (row.status === 'counter') {
      dd.classList.add('is-blank');
      dd.append(el('span', 'slip-blank', ''), el('small', '', both('counterMark')));
    } else {
      dd.append(el('span', 'slip-value', row.value));
      if (row.status === 'unconfirmed') dd.append(el('small', '', both('unconfirmedMark')));
    }
    line.append(dt, dd);
    table.append(line);
  }
  body.append(table);

  const notes = el('section', 'slip-notes');
  notes.append(el('h3', '', both('clinicUse')));
  body.append(notes);

  body.append(el('p', 'slip-foot', t('slipFooter', lang)));
  if (lang !== 'en') body.append(el('p', 'slip-foot', t('slipFooter', 'en')));
}

/** Draw everything from `state`. Called after every turn. */
function render() {
  const lang = uiLang();
  const phase = state.phase;
  const talking = phase === 'ask' || phase === 'confirm' || phase === 'review';

  $('screen-start').hidden = phase !== 'language';
  $('screen-talk').hidden = !talking;
  $('screen-slip').hidden = phase !== 'slip';
  $('btn-restart-top').hidden = phase === 'language' || demoActive;
  $('btn-say-language').hidden = mode === 'typed';

  drawLabels();
  drawBanner();

  if (talking) {
    drawDots();
    const total = QUESTIONS.length;
    if (phase === 'review') {
      $('step-label').textContent = t('reviewTitle', lang);
      $('q-icon').replaceChildren(icon('doc'));
      $('question').textContent = t('reviewAsk', lang);
      drawReview();
    } else {
      const q = QUESTIONS[state.index];
      $('q-icon').replaceChildren(icon(phase === 'confirm' ? 'speaker' : q.id));
      $('step-label').textContent = `${t('questionOf', lang, { n: state.index + 1, total })} · ${q.label[lang]}`;
      $('question').textContent = phase === 'ask' ? questionText(state) : t('isThatRight', lang);
    }
    $('question').classList.toggle('small', phase === 'review');
    $('review').hidden = phase !== 'review';
    $('heard').hidden = phase !== 'confirm';
    $('heard-text').textContent = state.pending ?? '';
    $('yesno').hidden = phase !== 'confirm' || demoActive;

    $('demo-strip').hidden = !demoActive;
    $('patient-line').hidden = !(demoActive && patientLine);
    $('patient-line').textContent = patientLine ? `${t('demoPatientSays', lang)}: “${patientLine}”` : '';
    $('interim').textContent = '';

    $('typed').hidden = demoActive || mode !== 'typed';
    document.querySelector('.mic-wrap').hidden = demoActive ? false : mode === 'typed';
    $('mic').disabled = demoActive;
    document.querySelector('.controls').hidden = demoActive;
    $('btn-mode').hidden = mode === 'typed' && !canUseMic();
  }

  if (phase === 'slip') drawSlip();
}

// ---------------------------------------------------------------------------
// Turns: speak, then listen
// ---------------------------------------------------------------------------

function canUseMic() {
  const s = speech.support();
  return s.recognition && s.secure;
}

/** Speak each line in order. Stops quietly if a newer turn has started. */
async function sayAll(lines, my) {
  for (const line of lines) {
    if (my !== runId) return;
    if (demoActive && demoFast) continue;
    const code = LANGS[line.lang].code;
    // Recorded clips play on any device; the device voice is only needed for
    // the patient's own words and when a clip is missing.
    const canSay = speech.lineHasClips(line) || speech.canSpeak(code);
    setActivity(canSay ? 'speaking' : 'reading');
    let outcome = 'no-voice';
    if (demoActive && !canSay) {
      // Demo on a device without this voice: a reading pause that "Skip" can cut short.
      await pause(speech.readingTimeMs(line.text), demoId);
    } else {
      outcome = await speech.speakLine(line, code, { slow: state.slow });
    }
    if (my !== runId || line.lang !== state.lang) continue;
    // Tell the user once if this device cannot speak the chosen language.
    if ((outcome === 'no-voice' || outcome === 'failed') && !voiceProblem) {
      voiceProblem = true;
      drawBanner();
    } else if (outcome === 'partial' && !answerVoiceProblem) {
      answerVoiceProblem = true;
      drawBanner();
    }
  }
}

const BLOCK_REASONS = {
  unsupported: 'noRecognition',
  insecure: 'notSecure',
  denied: 'micDenied',
  'no-mic': 'micMissing',
  network: 'micNetwork',
  language: 'micLanguage',
};

/** The microphone cannot be used: explain why and switch to the text box. */
function fallBackToTyping(reason) {
  micProblem = BLOCK_REASONS[reason] ?? 'micDenied';
  mode = 'typed';
  render();
  if (state.phase !== 'language') waitForTyping();
}

function waitForTyping() {
  setActivity('typed');
  $('typed-input').value = '';
  $('typed-input').focus({ preventScroll: true });
}

/** Wait for the patient's answer, by microphone or by text box. */
async function hear(my) {
  if (demoActive) return; // the demo script supplies the answers
  if (mode === 'typed') {
    if (state.phase !== 'language') waitForTyping();
    else setActivity('idle');
    return;
  }
  // A short gap so the microphone does not catch the end of our own voice.
  await new Promise((r) => setTimeout(r, 200));
  if (my !== runId) return;
  setActivity('listening');
  const heard = await speech.listenOnce(langCode(), {
    silenceMs: LIMITS.silenceMs,
    onInterim: (text) => {
      if (my === runId) $('interim').textContent = text;
    },
  });
  if (my !== runId) return;
  $('interim').textContent = '';
  if (heard.type === 'aborted') return setActivity('idle');
  if (heard.type === 'blocked') return fallBackToTyping(heard.reason);
  return turn(heard);
}

/**
 * One full turn. `listenAfter: false` is used by the demo, which feeds the
 * next answer itself.
 */
async function turn(event, { listenAfter = true } = {}) {
  stopEverything();
  const my = runId;
  const out = step(state, event);
  state = out.state;

  const lines = [...out.say];
  if (state.phase === 'slip') {
    if (!slipData) {
      slipData = buildSlip(state, { token: formatToken(++tokenCounter), when: new Date() });
      // Say the token number too, as a number in the patient's language.
      lines.push({
        lang: state.lang,
        text: t('tokenSay', state.lang, { n: tokenCounter }),
        parts: [{ clip: 'tokenIs' }, { tts: String(tokenCounter) }],
      });
    }
  } else {
    slipData = null;
  }
  if (!state.lang) {
    voiceProblem = false;
    answerVoiceProblem = false;
  }
  patientLine = '';
  render();

  await sayAll(lines, my);
  if (my !== runId) return;
  if (state.paused) return setActivity('paused');
  if (!out.listen || !listenAfter) return setActivity('idle');
  await hear(my);
}

/** Back to the first screen with nothing remembered. */
function resetAll() {
  stopEverything();
  demoId++;
  demoActive = false;
  demoFast = false;
  patientLine = '';
  slipData = null;
  voiceProblem = false;
  answerVoiceProblem = false;
  state = createState();
  render();
  setActivity('idle');
}

// ---------------------------------------------------------------------------
// Demo: one scripted conversation, start to slip, no microphone needed
// ---------------------------------------------------------------------------

async function runDemo(lang) {
  resetAll();
  const myDemo = demoId;
  demoActive = true;
  demoFast = false;
  state = createState({ demo: true });

  await turn({ type: 'language', lang }, { listenAfter: false });
  for (const line of DEMO_SCRIPTS[lang]) {
    if (myDemo !== demoId) return;
    // Show what the sample patient "says", give time to read it, then feed
    // exactly the same event a real microphone result would produce.
    patientLine = line;
    render();
    setActivity('listening');
    await pause(1100 + line.length * 45, myDemo);
    if (myDemo !== demoId) return;
    await turn({ type: 'heard', text: line, confidence: 1 }, { listenAfter: false });
  }
  if (myDemo !== demoId) return;
  demoActive = false;
  demoFast = false;
  render();
  setActivity('idle');
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

function wireButtons() {
  document.querySelectorAll('.btn-lang').forEach((button) => {
    button.addEventListener('click', () => turn({ type: 'language', lang: button.dataset.lang }));
  });
  $('btn-say-language').addEventListener('click', () => turn({ type: 'begin' }));

  // Header: change language at any point without losing the answers.
  document.querySelectorAll('.switch').forEach((button) => {
    button.addEventListener('click', () => {
      if (demoActive || button.dataset.switchLang === state.lang) return;
      voiceProblem = false;
      answerVoiceProblem = false;
      turn({ type: 'switch', lang: button.dataset.switchLang });
    });
  });

  // Voice settings
  $('btn-voice').addEventListener('click', () => {
    voicePanelOpen = !voicePanelOpen;
    drawVoicePanel();
  });
  $('voice-clips').addEventListener('change', () => {
    speech.setUseClips($('voice-clips').checked);
    drawVoicePanel();
  });
  $('voice-select').addEventListener('change', () => {
    speech.setPreferredVoice(langCode(), $('voice-select').value);
    voiceProblem = false;
    answerVoiceProblem = false;
    drawBanner();
  });
  const sample = (parts) => {
    stopEverything();
    setActivity('idle');
    const lang = uiLang();
    speech.speakLine({ lang, text: SPEECH.voiceSample[lang], parts }, langCode());
  };
  $('btn-clip-sample').addEventListener('click', () => sample([{ clip: 'voiceSample' }]));
  $('btn-voice-sample').addEventListener('click', () => sample([{ tts: SPEECH.voiceSample[uiLang()] }]));
  // Voices can arrive late (Edge adds its online voices after the page loads).
  speech.onVoicesChanged(() => drawVoicePanel());
  $('btn-demo').addEventListener('click', () => runDemo($('demo-lang').value));
  $('btn-demo-skip').addEventListener('click', () => {
    demoFast = true;
    speech.stopSpeaking();
  });
  $('btn-demo-stop').addEventListener('click', resetAll);

  $('mic').addEventListener('click', () => {
    if (demoActive) return;
    if (state.paused) return turn({ type: 'continue' });
    if (activity === 'listening') return speech.stopListening();
    // Speaking or idle: stop talking and listen straight away.
    stopEverything();
    $('interim').textContent = '';
    return hear(runId);
  });

  $('btn-yes').addEventListener('click', () => turn({ type: 'heard', text: 'yes', confidence: 1 }));
  $('btn-no').addEventListener('click', () => turn({ type: 'heard', text: 'no', confidence: 1 }));
  $('btn-repeat').addEventListener('click', () => turn({ type: 'command', name: 'repeat' }));
  $('btn-back').addEventListener('click', () => turn({ type: 'command', name: 'back' }));
  $('btn-all-correct').addEventListener('click', () => turn({ type: 'finish' }));
  $('btn-restart-top').addEventListener('click', resetAll);
  $('btn-next').addEventListener('click', resetAll);
  $('btn-print').addEventListener('click', () => window.print());

  $('btn-mode').addEventListener('click', () => {
    if (mode === 'voice') {
      stopEverything();
      mode = 'typed';
      render();
      waitForTyping();
    } else if (canUseMic()) {
      stopEverything();
      mode = 'voice';
      micProblem = null;
      render();
      hear(runId);
    }
  });

  const sendTyped = () => {
    const text = $('typed-input').value.trim();
    if (!text) return;
    $('typed-input').value = '';
    turn({ type: 'heard', text, confidence: 1 });
  };
  $('typed-ok').addEventListener('click', sendTyped);
  $('typed-input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') sendTyped();
  });
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

function start() {
  const s = speech.support();
  // Decide once, before the first question, whether the microphone can work.
  if (!s.recognition) {
    mode = 'typed';
    micProblem = 'noRecognition';
  } else if (!s.secure) {
    mode = 'typed';
    micProblem = 'notSecure';
  }
  wireButtons();
  render();
  setActivity('idle');
}

start();
