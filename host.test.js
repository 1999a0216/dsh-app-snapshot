import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough, Writable } from 'node:stream';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createSnapshotController, createSnapshotRpcHandler, createSnapshotTool, DEFAULT_SETTINGS, validateSettings } from './index.js';

const image = (id = 'snapshot-1') => ({
  id, appName: 'Test app', windowTitle: 'Test window', capturedAt: '2026-10-23T02:00:00Z',
  mediaType: 'image/png', imageBase64: Buffer.from('test pixels').toString('base64'),
  width: 800, height: 600, text: 'Visible text', accessibilityText: 'AX text', ocrText: 'OCR text', textTruncated: false,
});
function native(onRequest = (request) => request.action === 'capture' ? image() : { ready: true }) {
  const child = new EventEmitter();
  child.stdout = new PassThrough(); child.stderr = new PassThrough();
  child.exitCode = null; child.signalCode = null;
  const requests = []; const kills = [];
  const send = (message) => child.stdout.write(`${JSON.stringify(message)}\n`);
  child.stdin = new Writable({ write(chunk, _encoding, done) {
    const request = JSON.parse(String(chunk)); requests.push(request);
    queueMicrotask(() => {
      try {
        const value = onRequest(request, send);
        if (value !== undefined) send({ id: request.id, ok: true, value });
      } catch (error) { send({ id: request.id, ok: false, error: { code: error.code ?? 'CAPTURE_FAILED', message: error.message } }); }
    });
    done();
  } });
  child.kill = (signal) => {
    kills.push(signal); child.signalCode = signal;
    queueMicrotask(() => child.emit('exit', null, signal)); return true;
  };
  let spawns = 0;
  return { child, send, requests, kills, get spawns() { return spawns; }, spawn() { spawns += 1; return child; } };
}
async function fixture(t, nativeInstance = native(), extra = {}) {
  const pluginDir = await mkdtemp(join(tmpdir(), 'dsh-app-snapshot-test-'));
  const controller = createSnapshotController({ pluginDir, platform: 'darwin', spawn: nativeInstance.spawn, ...extra });
  t.after(async () => {
    await controller.close();
    // Validate the exact disposable test directory before deletion.
    assert.equal(resolve(pluginDir).startsWith(resolve(tmpdir()) + '/dsh-app-snapshot-test-'), true);
    await rm(pluginDir, { recursive: true, force: true });
  });
  return { controller, pluginDir, daemon: nativeInstance };
}

test('settings reject unknown keys and invalid values without permitting permission actions', () => {
  assert.deepEqual(validateSettings({ shortcut: 'cmd-shift-s', sound: false, captureMode: 'hover' }), { shortcut: 'cmd-shift-s', sound: false, captureMode: 'hover' });
  assert.deepEqual(validateSettings({ includeText: false, ocr: false }), { includeText: false, ocr: false });
  for (const settings of [{ shortcut: 'cmd-q' }, { sound: 'yes' }, { includeText: true }, { ocr: true }, { includeText: 'false' }, { ocr: null }, { target: 'clipboard' }, { captureMode: 'clipboard' }, { afterCapture: 'send' }, { permission: true }, { __proto__: null }, []]) {
    assert.throws(() => validateSettings(settings), { code: 'INVALID_ARGUMENT' });
  }
});

test('capture retains a valid native animation timestamp and rejects invalid ones', async (t) => {
  const stamp = 1792720000560;
  const valid = await fixture(t, native((request) => request.action === 'capture' ? { ...image(), feedbackEndsAt: stamp } : { ready: true }));
  assert.equal((await valid.controller.capture()).feedbackEndsAt, stamp);
  const invalid = await fixture(t, native((request) => request.action === 'capture' ? { ...image(), feedbackEndsAt: 0.5 } : { ready: true }));
  await assert.rejects(invalid.controller.capture(), { code: 'NATIVE_PROTOCOL' });
});

test('protocol sends initial native settings, correlates commands, and reports native status', async (t) => {
  const daemon = native((request) => request.action === 'capture' ? image() : request.action === 'status' ? { screenPermission: true, accessibilityPermission: false } : { configured: true });
  const { controller } = await fixture(t, daemon);
  const status = await controller.status();
  assert.equal(status.available, true); assert.equal(status.ready, true);
  assert.deepEqual(status.settings, DEFAULT_SETTINGS);
  assert.deepEqual(status.native, { screenPermission: true, accessibilityPermission: false });
  assert.deepEqual(daemon.requests[0].settings, { shortcut: 'double-command', sound: true, includeText: false, ocr: false, captureMode: 'front', reduceMotion: false });
  assert.equal('target' in daemon.requests[0].settings, false);
  assert.equal('afterCapture' in daemon.requests[0].settings, false);
  const captured = await controller.capture();
  assert.equal(captured.id, 'snapshot-1');
  assert.equal(captured.text, ''); assert.equal(captured.accessibilityText, ''); assert.equal(captured.ocrText, '');
  assert.equal(controller.latest().snapshot.id, 'snapshot-1');
  assert.equal(daemon.spawns, 1);
});

test('configure validates and writes only bounded settings atomically', async (t) => {
  const { controller, pluginDir, daemon } = await fixture(t);
  await controller.start();
  const settings = await controller.configure({ shortcut: 'off', includeText: false, afterCapture: 'annotate' });
  assert.equal(settings.afterCapture, 'annotate');
  const saved = await readFile(join(pluginDir, '.state', 'settings.json'), 'utf8');
  assert.deepEqual(JSON.parse(saved), settings);
  assert.deepEqual(await readdir(join(pluginDir, '.state')), ['settings.json']);
  assert.equal(daemon.requests.at(-1).action, 'configure');
  assert.equal('target' in daemon.requests.at(-1).settings, false);
  assert.equal('afterCapture' in daemon.requests.at(-1).settings, false);
  assert.throws(() => controller.configure({ grantScreenPermission: true }), { code: 'INVALID_ARGUMENT' });
  assert.throws(() => controller.configure({ includeText: true }), { code: 'INVALID_ARGUMENT' });
  assert.throws(() => controller.configure({ ocr: true }), { code: 'INVALID_ARGUMENT' });
  const capture = await controller.capture();
  assert.equal(capture.text, ''); assert.equal(capture.accessibilityText, ''); assert.equal(capture.ocrText, '');
  assert.equal(saved.includes('imageBase64'), false);
});

test('latest uses afterId and TTL, accepts hotkey events, and clear releases snapshots', async (t) => {
  let clock = 1000;
  const callbacks = new Map(); let timerId = 0;
  const { controller, daemon } = await fixture(t, native(), { now: () => clock, ttlMs: 300_000, setTimeout(fn) { const id = ++timerId; callbacks.set(id, fn); return id; }, clearTimeout(id) { callbacks.delete(id); } });
  await controller.start();
  daemon.send({ event: 'capture', value: image('hotkey-1') });
  assert.equal(controller.latest().snapshot.id, 'hotkey-1');
  assert.equal(controller.latest({ afterId: 'hotkey-1' }).snapshot, null);
  assert.equal(controller.latest().expiresAt, 301_000);
  clock = 301_000;
  assert.deepEqual(controller.latest(), { snapshot: null, expiresAt: null, pickerRequestedAt: 0, lastError: null, lastErrorAt: 0 });
  assert.equal(callbacks.size, 0);
  daemon.send({ event: 'capture', value: image('hotkey-2') });
  assert.deepEqual(controller.clear(), { cleared: true });
  assert.equal(controller.latest().snapshot, null);
});

test('consume only matching snapshot leaves newer intact', async (t) => {
  const { controller, daemon } = await fixture(t);
  await controller.start();
  daemon.send({ event: 'capture', value: image('older') });
  daemon.send({ event: 'capture', value: image('newer') });
  const expiresAt = controller.latest().expiresAt;
  assert.deepEqual(controller.consume('older'), { consumed: true });
  assert.equal(controller.latest().snapshot.id, 'newer');
  assert.equal(controller.latest().expiresAt, expiresAt);
  assert.deepEqual(controller.consume('newer'), { consumed: true });
  assert.deepEqual(controller.latest(), { snapshot: null, expiresAt: null, pickerRequestedAt: 0, lastError: null, lastErrorAt: 0 });
  assert.deepEqual(controller.consume('newer'), { consumed: false });
  for (const id of [undefined, null, '', 42, 'x'.repeat(201)]) {
    assert.throws(() => controller.consume(id), { code: 'INVALID_ARGUMENT' });
  }
});

test('delivery diagnostics retain only the latest bounded in-memory report', async (t) => {
  const { controller, pluginDir } = await fixture(t);
  assert.equal((await controller.status()).delivery, null);
  const value = { state: 'blocked', reason: 'input-busy', id: 'snapshot-1' };
  const reported = controller.reportDelivery(value);
  assert.deepEqual(reported, value);
  value.reason = 'modified'; reported.state = 'failed';
  const status = await controller.status();
  assert.deepEqual(status.delivery, { state: 'blocked', reason: 'input-busy', id: 'snapshot-1' });
  status.delivery.reason = 'modified';
  controller.clear();
  assert.equal((await controller.status()).delivery.reason, 'input-busy');
  for (const state of ['ready', 'waiting', 'inserted', 'blocked', 'failed']) {
    assert.deepEqual(controller.reportDelivery({ state }), { state });
    assert.deepEqual((await controller.status()).delivery, { state });
  }
  controller.reportDelivery({ state: 'waiting', reason: 'x'.repeat(500), id: 'x'.repeat(200) });
  for (const value of [null, [], {}, { state: 'sent' }, { state: 'ready', imageBase64: 'secret' }, { state: 'failed', reason: 42 }, { state: 'failed', reason: 'x'.repeat(501) }, { state: 'waiting', id: '' }, { state: 'waiting', id: 42 }, { state: 'waiting', id: 'x'.repeat(201) }]) {
    assert.throws(() => controller.reportDelivery(value), { code: 'INVALID_ARGUMENT' });
  }
  await controller.configure({ sound: false });
  const saved = JSON.parse(await readFile(join(pluginDir, '.state', 'settings.json'), 'utf8'));
  assert.equal('delivery' in saved, false);
  const fresh = createSnapshotController({ pluginDir, platform: 'linux' });
  try { assert.equal((await fresh.status()).delivery, null); } finally { await fresh.close(); }
});

test('delivery RPC requires owner access and never starts capture or writes files', async (t) => {
  const { controller, daemon, pluginDir } = await fixture(t);
  const handler = createSnapshotRpcHandler(controller);
  const signal = new AbortController().signal;
  const owner = { principal: { kind: 'owner' } };
  const payload = { state: 'inserted', id: 'snapshot-1' };
  assert.equal((await handler('delivery', payload, signal, { principal: { kind: 'guest' } })).error.code, 'FORBIDDEN');
  assert.equal((await handler('delivery', { ...payload, text: 'secret' }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.deepEqual(await handler('delivery', payload, signal, owner), { ok: true, value: payload });
  assert.equal(daemon.spawns, 0);
  assert.deepEqual(await readdir(pluginDir), []);
  assert.deepEqual((await handler('status', {}, signal, owner)).value.delivery, payload);
});

test('successful capture clears a previous native permission error', async (t) => {
  let denied = true;
  const daemon = native((request) => {
    if (request.action === 'capture') {
      if (denied) throw Object.assign(new Error('Permission required.'), { code: 'SCREEN_PERMISSION_REQUIRED' });
      return image();
    }
    return { ready: true };
  });
  const { controller } = await fixture(t, daemon);
  await assert.rejects(controller.capture(), { code: 'SCREEN_PERMISSION_REQUIRED' });
  assert.equal((await controller.status()).lastError.code, 'SCREEN_PERMISSION_REQUIRED');
  denied = false;
  await controller.capture();
  assert.equal((await controller.status()).lastError, null);
  daemon.send({ event: 'error', value: { code: 'CAPTURE_FAILED', message: 'Temporary error.' } });
  assert.equal((await controller.status()).lastError.code, 'CAPTURE_FAILED');
  daemon.send({ event: 'capture', value: image('recovered-hotkey') });
  assert.equal((await controller.status()).lastError, null);
});

test('native errors remain explicit and do not cause restart loops', async (t) => {
  const denied = new Error('Screen recording permission is required.'); denied.code = 'SCREEN_PERMISSION_REQUIRED';
  const daemon = native((request) => { if (request.action === 'capture') throw denied; return { ready: true }; });
  const { controller } = await fixture(t, daemon);
  await assert.rejects(controller.capture(), { code: 'SCREEN_PERMISSION_REQUIRED' });
  assert.equal((await controller.status()).lastError.code, 'SCREEN_PERMISSION_REQUIRED');
  daemon.child.emit('exit', 1, null);
  await assert.rejects(controller.capture(), { code: 'NATIVE_EXITED' });
  assert.equal((await controller.status()).available, false);
  assert.equal(daemon.spawns, 1);
});

test('malformed native messages fail closed and reject pending commands', async (t) => {
  const daemon = native((request) => request.action === 'capture' ? undefined : { ready: true });
  const { controller } = await fixture(t, daemon);
  await controller.start();
  const pending = controller.capture();
  await new Promise((resolve) => setImmediate(resolve));
  daemon.child.stdout.write('not JSON\n');
  await assert.rejects(pending, { code: 'NATIVE_PROTOCOL' });
  assert.equal((await controller.status()).available, false);
  assert.equal(daemon.spawns, 1);
});

test('abort and shutdown reject requests and terminate one owned daemon', async (t) => {
  const daemon = native((request) => request.action === 'capture' ? undefined : { ready: true });
  const { controller } = await fixture(t, daemon);
  await controller.start();
  const abort = new AbortController();
  const first = controller.capture(abort.signal);
  await new Promise((resolve) => setImmediate(resolve)); abort.abort();
  await assert.rejects(first, { code: 'ABORTED' });
  const second = controller.capture();
  await new Promise((resolve) => setImmediate(resolve));
  const rejected = assert.rejects(second, { code: 'CLOSED' });
  await controller.close(); await rejected;
  assert.deepEqual(daemon.kills, ['SIGTERM']);
  assert.deepEqual(controller.latest(), { snapshot: null, expiresAt: null, pickerRequestedAt: 0, lastError: null, lastErrorAt: 0 });
  await assert.rejects(controller.capture(), { code: 'CLOSED' });
});

test('permission requests are explicit controller operations excluded from agent tool schema', async (t) => {
  const { controller, daemon } = await fixture(t);
  await controller.permissions('screen'); await controller.permissions('accessibility');
  assert.deepEqual(daemon.requests.slice(-2).map((item) => item.action), ['request-screen', 'request-accessibility']);
  await assert.rejects(controller.permissions('both'), { code: 'INVALID_ARGUMENT' });
  const tool = createSnapshotTool(controller, {});
  assert.deepEqual(tool.parameters.properties.action.enum, ['status', 'capture', 'configure', 'clear']);
});

test('tool stages captures for the composer and never sends or returns image content', async (t) => {
  const { controller, daemon } = await fixture(t);
  const calls = [];
  const tool = createSnapshotTool(controller, { async saveImage(input) { calls.push(input); throw new Error('must never save an attachment'); } });
  const value = await tool.execute({ action: 'capture' }, { signal: new AbortController().signal });
  assert.deepEqual(value, {
    captured: true, queuedForDraft: true, id: 'snapshot-1',
  });
  assert.equal(calls.length, 0);
  assert.deepEqual(tool.output.render({ action: 'capture' }, value), [{ type: 'text', text: JSON.stringify(value, null, 2) }]);
  const serialized = JSON.stringify({ value, rendered: tool.output.render({}, value) });
  for (const secret of [image().imageBase64, image().text, image().accessibilityText, image().ocrText, 'attachmentId', 'imageBase64']) {
    assert.equal(serialized.includes(secret), false);
  }
  assert.deepEqual(daemon.requests.map((request) => request.action), ['configure', 'capture']);
  assert.equal(daemon.requests.at(-1).mode, 'front');
  // Only the owner UI's latest endpoint can read the captured bytes for an unsent composer draft.
  assert.equal(controller.latest().snapshot.imageBase64, image().imageBase64);
  assert.match(tool.description, /current DSH composer/);
  assert.match(tool.description, /never submit/i);
  assert.match(tool.description, /never submit, acquire text, or return image content/i);
  assert.equal(tool.parameters.properties.settings.properties.includeText.const, false);
  assert.equal(tool.parameters.properties.settings.properties.ocr.const, false);
});

test('tool capture needs no attachment service and renders text receipts only', async (t) => {
  const { controller } = await fixture(t);
  const tool = createSnapshotTool(controller);
  const value = await tool.execute({ action: 'capture' }, { signal: new AbortController().signal });
  assert.equal(value.queuedForDraft, true);
  assert.deepEqual(tool.output.render({}, value).map((block) => block.type), ['text']);
});

test('RPC enforces owner access and payload shapes before performing work', async (t) => {
  const { controller, daemon } = await fixture(t);
  const handler = createSnapshotRpcHandler(controller);
  const signal = new AbortController().signal;
  const owner = { principal: { kind: 'owner' } };
  assert.equal((await handler('capture', {}, signal, { principal: { kind: 'guest' } })).error.code, 'FORBIDDEN');
  assert.equal((await handler('capture', { permission: true }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('configure', {}, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('permissions', { kind: 'both' }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('latest', { afterId: 123 }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('consume', {}, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('consume', { id: 123 }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('consume', { id: 'snapshot-1', other: true }, signal, owner)).error.code, 'INVALID_ARGUMENT');
  assert.equal((await handler('unknown', {}, signal, owner)).error.code, 'NOT_FOUND');
  assert.equal(daemon.spawns, 0);
  const captured = await handler('capture', {}, signal, owner);
  assert.equal(captured.ok, true); assert.equal(captured.value.id, 'snapshot-1');
  assert.equal((await handler('latest', { afterId: 'snapshot-1' }, signal, owner)).value.snapshot, null);
  assert.equal((await handler('consume', { id: 'snapshot-1' }, signal, { principal: { kind: 'guest' } })).error.code, 'FORBIDDEN');
  assert.deepEqual((await handler('consume', { id: 'other' }, signal, owner)).value, { consumed: false });
  assert.equal((await handler('latest', {}, signal, owner)).value.snapshot.id, 'snapshot-1');
  assert.deepEqual((await handler('consume', { id: 'snapshot-1' }, signal, owner)).value, { consumed: true });
  assert.equal((await handler('latest', {}, signal, owner)).value.snapshot, null);
  assert.deepEqual((await handler('clear', {}, signal, owner)).value, { cleared: true });
});

test('legacy text settings migrate to false while retaining shortcut and sound', async (t) => {
  const { controller, pluginDir, daemon } = await fixture(t);
  await mkdir(join(pluginDir, '.state'));
  await writeFile(join(pluginDir, '.state', 'settings.json'), JSON.stringify({ shortcut: 'cmd-shift-s', sound: false, includeText: true, ocr: true, target: 'preview' }));
  const status = await controller.status();
  assert.deepEqual(status.settings, { shortcut: 'cmd-shift-s', sound: false, includeText: false, ocr: false, captureMode: 'front', afterCapture: 'annotate', reduceMotion: false });
  assert.equal(status.lastError, null);
  assert.deepEqual(daemon.requests[0].settings, { shortcut: 'cmd-shift-s', sound: false, includeText: false, ocr: false, captureMode: 'front', reduceMotion: false });
  await controller.configure({ sound: false });
  const saved = JSON.parse(await readFile(join(pluginDir, '.state', 'settings.json'), 'utf8'));
  assert.equal(saved.includeText, false); assert.equal(saved.ocr, false);
});

test('invalid persisted settings retain safe defaults and expose a diagnostic', async (t) => {
  const { controller, pluginDir } = await fixture(t);
  await mkdir(join(pluginDir, '.state'));
  await writeFile(join(pluginDir, '.state', 'settings.json'), JSON.stringify({ includeText: false, permissions: true }));
  const status = await controller.status();
  assert.deepEqual(status.settings, DEFAULT_SETTINGS);
  assert.equal(status.lastError.code, 'INVALID_ARGUMENT');
});

test('unsupported platforms remain usable for status and never spawn', async (t) => {
  const { controller, daemon } = await fixture(t, native(), { platform: 'linux' });
  const status = await controller.status();
  assert.equal(status.available, false); assert.equal(status.lastError.code, 'UNSUPPORTED_PLATFORM');
  assert.equal(daemon.spawns, 0);
  await assert.rejects(controller.capture(), { code: 'UNSUPPORTED_PLATFORM' });
});

test('window list and capture-window stay bounded and pass a validated window id', async (t) => {
  const daemon = native((request) => {
    if (request.action === 'windows') return { windows: [
      { id: 42, appName: 'Safari', title: 'Example', width: 1440, height: 900, thumbnailBase64: Buffer.from('thumb').toString('base64') },
      { id: 43, appName: 'Code', title: '', width: 1200, height: 800, thumbnailBase64: '' },
    ] };
    if (request.action === 'capture-window') return image('window-42');
    return { ready: true };
  });
  const { controller } = await fixture(t, daemon);
  const listed = await controller.windows();
  assert.equal(listed.windows.length, 2);
  assert.equal(listed.windows[0].id, 42);
  assert.equal(listed.windows[0].thumbnailBase64, Buffer.from('thumb').toString('base64'));
  const captured = await controller.captureWindow(42);
  assert.equal(captured.id, 'window-42');
  assert.equal(daemon.requests.at(-1).action, 'capture-window');
  assert.equal(daemon.requests.at(-1).windowId, 42);
  await assert.rejects(controller.captureWindow(0), { code: 'INVALID_ARGUMENT' });
  await assert.rejects(controller.captureWindow('42'), { code: 'INVALID_ARGUMENT' });
});

test('history keeps full images for recall but lists only thumbnails', async (t) => {
  const daemon = native((request) => request.action === 'capture' ? image(request.captureId ?? 'snapshot-1') : { ready: true });
  const { controller } = await fixture(t, daemon);
  await controller.capture();
  daemon.send({ event: 'capture', value: image('snapshot-2') });
  const listed = controller.history();
  assert.equal(listed.items.length, 2);
  assert.equal('imageBase64' in listed.items[0], false);
  assert.equal(listed.items[0].thumbnailBase64, '');
  const full = controller.historyGet('snapshot-1');
  assert.equal(full.snapshot.imageBase64, image('snapshot-1').imageBase64);
  assert.deepEqual(controller.consume('snapshot-2'), { consumed: true });
  assert.deepEqual(controller.consume('snapshot-1'), { consumed: true });
  assert.deepEqual(controller.recall('snapshot-1'), { queued: true, id: 'snapshot-1' });
  assert.equal(controller.latest().snapshot.id, 'snapshot-1');
  assert.deepEqual(controller.forget('snapshot-2'), { removed: true });
  assert.equal(controller.history().items.length, 1);
  assert.deepEqual(controller.clearHistory(), { cleared: true });
  assert.equal(controller.history().items.length, 0);
});

test('native picker events are exposed to the client once and can be acknowledged', async (t) => {
  const { controller, daemon } = await fixture(t);
  assert.equal((await controller.status()).pickerRequestedAt, 0);
  daemon.send({ event: 'picker' });
  const stamp = (await controller.status()).pickerRequestedAt;
  assert.equal(typeof stamp, 'number');
  assert.equal(stamp > 0, true);
  assert.deepEqual(controller.ackPicker(), { acknowledged: true });
  assert.equal((await controller.status()).pickerRequestedAt, 0);
});
