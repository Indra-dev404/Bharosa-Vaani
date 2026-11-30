// Tests for the static server: it serves the app and nothing else.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { server, resolvePath } from '../server.js';

let base;
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test('the main page is the app itself', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  const html = await res.text();
  assert.match(html, /Bharosa Vaani/);
  assert.match(html, /not an official government service/i);
  assert.match(html, /Watch a demo/);
  assert.match(html, /src="js\/app\.js"/);
});

test('every file the page needs is served with the right type', async () => {
  const files = {
    '/styles.css': /text\/css/,
    '/icon.svg': /image\/svg\+xml/,
    '/js/app.js': /text\/javascript/,
    '/js/config.js': /text\/javascript/,
    '/js/logic.js': /text\/javascript/,
    '/js/speech.js': /text\/javascript/,
    '/js/voices.js': /text\/javascript/,
    '/js/saytext.js': /text\/javascript/,
    '/js/icons.js': /text\/javascript/,
    '/js/clips.js': /text\/javascript/,
    '/logo.svg': /image\/svg\+xml/,
  };
  for (const [file, type] of Object.entries(files)) {
    const res = await fetch(base + file);
    assert.equal(res.status, 200, file);
    assert.match(res.headers.get('content-type'), type, file);
    assert.ok((await res.text()).length > 100, file);
  }
});

test('recorded clips are served as audio', async () => {
  for (const file of ['/audio/en/greeting.mp3', '/audio/hi/q-name-ask.mp3', '/audio/bn/isThatRight.mp3']) {
    const res = await fetch(base + file);
    assert.equal(res.status, 200, file);
    assert.equal(res.headers.get('content-type'), 'audio/mpeg', file);
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert.ok(bytes.length > 3000, file);
    // An mp3 starts with an ID3 tag or a frame sync (0xFF 0xE0+).
    const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
    assert.ok(id3 || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0), file + ' is an mp3');
  }
});

test('health check, missing files and other methods', async () => {
  assert.equal((await fetch(base + '/healthz')).status, 200);
  assert.equal((await fetch(base + '/nope.html')).status, 404);
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405);
});

test('nothing outside ./public can be read', async () => {
  assert.equal(resolvePath('/../server.js'), null);
  assert.equal(resolvePath('/..%2Fserver.js'), null);
  assert.equal(resolvePath('/%00'), null);
  assert.ok(resolvePath('/').endsWith('index.html'));
  for (const path of ['/..%2Fserver.js', '/%2e%2e/package.json', '/js/..%2F..%2FDockerfile']) {
    const res = await fetch(base + path);
    assert.notEqual(res.status, 200, path);
  }
});

test('the page asks the browser to load nothing from other sites', async () => {
  const res = await fetch(base + '/');
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
});
