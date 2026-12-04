import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Test the pure draft transaction only: no React renderer, DOM or preview shell.
let exported;
const source = await readFile(new URL('./client.js', import.meta.url), 'utf8');
vm.runInNewContext(source, {
  window: { __ModuleLoader__: { load(definition) { exported = definition.factory(() => ({})); } } },
  atob, Uint8Array, File,
});
const insert = exported.insertSnapshotDraft;
const snapshot = { id: 'test', imageBase64: Buffer.from('pixels').toString('base64'), mediaType: 'image/png', appName: 'Example', windowTitle: 'Window', capturedAt: '2026-10-23T00:00:00Z', text: 'Captured text' };
const copy = { incompatible: 'incompatible', locked: 'locked', unsupported: 'unsupported', tooMany: 'tooMany', tooLarge: 'tooLarge', insertFailed: 'insertFailed', title: 'Snapshot' };
const limits = { mediaTypes: ['image/png'], maxImagesPerMessage: 5, maxImageBytes: 1000, maxMessageImageBytes: 2000 };
function fixture(overrides = {}) {
  const calls = [];
  const conversation = {
    resolveDraftAttachments() { return []; },
    createDrafts(id, files) { calls.push(['create', id, files[0]]); return [{ id: 'new-image' }]; },
    releaseDraftAttachments(items) { calls.push(['release', items[0].id]); },
  };
  const actions = {
    captureInsertion() { throw new Error('must not read text or cursor'); },
    addAttachments(ids) { calls.push(['attach', ids]); return true; },
    insertText() { throw new Error('must never insert text'); },
    removeAttachment(id) { calls.push(['remove', id]); },
    submit() { throw new Error('must never submit'); },
    setDraft() { throw new Error('must not replace semantic draft'); },
    ...overrides,
  };
  return { conversation, actions, calls };
}
test('client has no capture button, countdown or removed privacy note', () => {
  assert.doesNotMatch(source, /beginCapture|countdown|call\('capture'\)|捕获应用|settingsPrivacyHint/);
  assert.match(source, /id: 'app-snapshot-receiver'/);
  assert.match(source, /id: 'app-snapshot-flight'/);
  assert.match(source, /id: 'app-snapshot-overlay'/);
  assert.doesNotMatch(source, /conversation\.input\.left|app-snapshot-capture/);
});

test('capture adds only a normal draft image without text access, submit or replacement', () => {
  const { conversation, actions, calls } = fixture();
  insert(conversation, actions, 'session', { phase: 'plain', draft: 'user text unchanged', attachmentIds: ['existing'] }, limits, snapshot, copy);
  assert.deepEqual(calls.map((call) => call[0]), ['create', 'attach']);
  assert.equal(calls[0][2].type, 'image/png');
});
test('a rejected attachment releases only newly allocated object URLs', () => {
  const { conversation, actions, calls } = fixture({ addAttachments() { return false; } });
  assert.throws(() => insert(conversation, actions, 'session', { phase: 'plain', attachmentIds: ['existing'] }, limits, snapshot, copy), /locked/);
  assert.deepEqual(calls.map((call) => call[0]), ['create', 'release']);
  assert.equal(calls[1][1], 'new-image');
});
test('busy inputs and image limits reject before allocating draft images', () => {
  const { conversation, actions, calls } = fixture();
  for (const phase of ['adjudicating', 'submitting']) assert.throws(() => insert(conversation, actions, 'session', { phase }, limits, snapshot, copy), /locked/);
  assert.throws(() => insert(conversation, actions, 'session', { phase: 'plain' }, undefined, snapshot, copy), /unsupported/);
  assert.throws(() => insert(conversation, actions, 'session', { phase: 'plain' }, { ...limits, mediaTypes: ['image/jpeg'] }, snapshot, copy), /unsupported/);
  assert.throws(() => insert(conversation, actions, 'session', { phase: 'plain' }, { ...limits, maxImagesPerMessage: 0 }, snapshot, copy), /tooMany/);
  assert.throws(() => insert(conversation, actions, 'session', { phase: 'plain' }, { ...limits, maxImageBytes: 1 }, snapshot, copy), /tooLarge/);
  assert.equal(calls.length, 0);
});
