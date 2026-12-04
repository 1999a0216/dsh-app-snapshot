import { spawn as nodeSpawn } from 'node:child_process';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

export const DEFAULT_SETTINGS = Object.freeze({
  shortcut: 'double-command', sound: true, includeText: false, ocr: false,
  captureMode: 'front', afterCapture: 'insert', reduceMotion: false,
});
const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS);
const NATIVE_KEYS = SETTINGS_KEYS.filter((key) => key !== 'afterCapture');
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url));
const TTL_MS = 5 * 60 * 1000;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_LINE_BYTES = Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 512 * 1024;
const MAX_TEXT = 100_000;
const MEDIA_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_HISTORY = 20;
const MAX_PENDING = 8;
const MAX_HISTORY_BYTES = 120 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;

export class SnapshotError extends Error {
  constructor(code, message) { super(message); this.name = 'SnapshotError'; this.code = code; }
}
function fail(code, message) { throw new SnapshotError(code, message); }
function object(value, label = 'payload') {
  if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) fail('INVALID_ARGUMENT', `${label} must be an object.`);
  return value;
}
function keys(value, allowed, label = 'payload') {
  object(value, label);
  if (Object.keys(value).some((key) => !allowed.includes(key))) fail('INVALID_ARGUMENT', `${label} contains an unsupported field.`);
  return value;
}
export function validateSettings(value) {
  keys(value, SETTINGS_KEYS, 'settings');
  for (const [key, item] of Object.entries(value)) {
    if (key === 'shortcut' && !['double-command', 'cmd-shift-s', 'off'].includes(item)) fail('INVALID_ARGUMENT', 'shortcut must be double-command, cmd-shift-s, or off.');
    if (key === 'captureMode' && !['front', 'picker', 'hover'].includes(item)) fail('INVALID_ARGUMENT', 'captureMode must be front, picker, or hover.');
    if (key === 'afterCapture' && !['insert', 'annotate', 'copy'].includes(item)) fail('INVALID_ARGUMENT', 'afterCapture must be insert, annotate, or copy.');
    if (['sound', 'reduceMotion'].includes(key) && typeof item !== 'boolean') fail('INVALID_ARGUMENT', `${key} must be boolean.`);
    if (['includeText', 'ocr'].includes(key) && item !== false) fail('INVALID_ARGUMENT', `${key} must be false; text acquisition is disabled.`);
  }
  return { ...value };
}
function nativeSettings(settings) { return Object.fromEntries(NATIVE_KEYS.map((key) => [key, settings[key]])); }
function safeError(error, fallback = 'NATIVE_ERROR') {
  const code = error?.name === 'AbortError' ? 'ABORTED' : typeof error?.code === 'string' ? error.code.slice(0, 80) : fallback;
  const message = typeof error === 'string' ? error : error?.message ?? 'Application snapshot failed.';
  return new SnapshotError(code, String(message).slice(0, 1000));
}
function validateSnapshot(value) {
  object(value, 'snapshot');
  if (typeof value.id !== 'string' || value.id.length < 1 || value.id.length > 200) fail('NATIVE_PROTOCOL', 'Native snapshot has no valid id.');
  if (!MEDIA_TYPES.includes(value.mediaType)) fail('NATIVE_PROTOCOL', 'Native snapshot has an unsupported image type.');
  if (typeof value.imageBase64 !== 'string' || value.imageBase64.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 || value.imageBase64.length === 0 || value.imageBase64.length % 4 !== 0) fail('NATIVE_PROTOCOL', 'Native snapshot has invalid or oversized image bytes.');
  const imageBytes = Buffer.from(value.imageBase64, 'base64');
  if (imageBytes.length > MAX_IMAGE_BYTES || imageBytes.toString('base64') !== value.imageBase64) fail('NATIVE_PROTOCOL', 'Native snapshot has non-canonical image bytes.');
  let thumbnailBase64 = '';
  if (value.thumbnailBase64 !== undefined && value.thumbnailBase64 !== '') {
    if (typeof value.thumbnailBase64 !== 'string' || value.thumbnailBase64.length === 0 || value.thumbnailBase64.length % 4 !== 0 || value.thumbnailBase64.length > Math.ceil(MAX_THUMBNAIL_BYTES / 3) * 4) fail('NATIVE_PROTOCOL', 'Native snapshot has invalid thumbnail bytes.');
    const thumbnailBytes = Buffer.from(value.thumbnailBase64, 'base64');
    if (thumbnailBytes.length > MAX_THUMBNAIL_BYTES || thumbnailBytes.toString('base64') !== value.thumbnailBase64) fail('NATIVE_PROTOCOL', 'Native snapshot has non-canonical thumbnail bytes.');
    thumbnailBase64 = value.thumbnailBase64;
  }
  for (const key of ['width', 'height']) if (!Number.isSafeInteger(value[key]) || value[key] < 1 || value[key] > 32_768) fail('NATIVE_PROTOCOL', 'Native snapshot has invalid dimensions.');
  if (value.width * value.height > 100_000_000) fail('NATIVE_PROTOCOL', 'Native snapshot exceeds the pixel limit.');
  if (typeof value.capturedAt !== 'string' || !Number.isFinite(Date.parse(value.capturedAt))) fail('NATIVE_PROTOCOL', 'Native snapshot has an invalid timestamp.');
  const thumbnailMediaType = value.thumbnailMediaType === undefined ? (thumbnailBase64 ? 'image/png' : '') : String(value.thumbnailMediaType).slice(0, 40);
  if (thumbnailMediaType && !['image/png', 'image/jpeg'].includes(thumbnailMediaType)) fail('NATIVE_PROTOCOL', 'Native snapshot has an unsupported thumbnail type.');
  const snapshot = { id: value.id, appName: String(value.appName ?? '').slice(0, 500), windowTitle: String(value.windowTitle ?? '').slice(0, 2000), capturedAt: value.capturedAt, mediaType: value.mediaType, imageBase64: value.imageBase64, thumbnailBase64, thumbnailMediaType, width: value.width, height: value.height, textTruncated: value.textTruncated === true };
  for (const key of ['text', 'accessibilityText', 'ocrText']) {
    if (value[key] !== undefined && typeof value[key] !== 'string') fail('NATIVE_PROTOCOL', `Native snapshot ${key} must be text.`);
    snapshot[key] = (value[key] ?? '').slice(0, MAX_TEXT);
    if ((value[key]?.length ?? 0) > MAX_TEXT) snapshot.textTruncated = true;
  }
  if (value.feedbackEndsAt !== undefined) {
    if (!Number.isSafeInteger(value.feedbackEndsAt) || value.feedbackEndsAt < 0) fail('NATIVE_PROTOCOL', 'Native snapshot has an invalid feedback timestamp.');
    snapshot.feedbackEndsAt = value.feedbackEndsAt;
  }
  return Object.freeze(snapshot);
}

/** Owns one native daemon and one ephemeral snapshot. Dependencies are injectable for tests. */
export function createSnapshotController(options = {}) {
  const spawn = options.spawn ?? nodeSpawn;
  const now = options.now ?? Date.now;
  const timers = { set: options.setTimeout ?? setTimeout, clear: options.clearTimeout ?? clearTimeout };
  const pluginDir = resolve(options.pluginDir ?? PLUGIN_DIR);
  const settingsPath = join(pluginDir, '.state', 'settings.json');
  const helperPath = join(pluginDir, 'native', 'AppSnapshot');
  const platform = options.platform ?? process.platform;
  const ttlMs = options.ttlMs ?? TTL_MS;
  const requestTimeoutMs = options.requestTimeoutMs ?? 120_000;
  let settings = { ...DEFAULT_SETTINGS };
  let child;
  let ready = false;
  let closed = false;
  let terminated = false;
  let initPromise;
  let output = '';
  let stderr = '';
  let pendingSnapshots = [];
  let history = [];
  let historyBytes = 0;
  let pickerRequestedAt = 0;
  let lastError = null;
  let lastErrorAt = 0;
  let delivery = null;
  let sequence = 0;
  let mutation = Promise.resolve();
  const pending = new Map();

  const note = (error) => { const normalized = safeError(error); lastError = { code: normalized.code, message: normalized.message }; return normalized; };
  const dropPending = (entry) => {
    if (entry.timer !== undefined) timers.clear(entry.timer);
    pendingSnapshots = pendingSnapshots.filter((item) => item !== entry);
  };
  const clear = () => {
    for (const entry of pendingSnapshots) if (entry.timer !== undefined) timers.clear(entry.timer);
    pendingSnapshots = [];
    return { cleared: true };
  };
  const expire = () => {
    const cutoff = now();
    for (const entry of [...pendingSnapshots]) if (cutoff >= entry.expiresAt) dropPending(entry);
  };
  const addHistory = (snapshot) => {
    const size = snapshot.imageBase64.length + (snapshot.thumbnailBase64?.length ?? 0);
    const previous = history.find((item) => item.id === snapshot.id);
    if (previous) historyBytes -= previous.imageBase64.length + (previous.thumbnailBase64?.length ?? 0);
    history = [snapshot, ...history.filter((item) => item.id !== snapshot.id)];
    historyBytes += size;
    while (history.length > MAX_HISTORY || historyBytes > MAX_HISTORY_BYTES) {
      const dropped = history.pop();
      if (!dropped) break;
      historyBytes -= dropped.imageBase64.length + (dropped.thumbnailBase64?.length ?? 0);
    }
  };
  const remember = (value) => {
    let snapshot = validateSnapshot(value);
    if (!settings.includeText) {
      snapshot = Object.freeze({ ...snapshot, text: '', accessibilityText: '', ocrText: '', textTruncated: false });
    }
    addHistory(snapshot);
    if (!pendingSnapshots.some((item) => item.snapshot.id === snapshot.id)) {
      const entry = { snapshot, expiresAt: now() + ttlMs, timer: undefined };
      entry.timer = timers.set(() => dropPending(entry), ttlMs);
      entry.timer?.unref?.();
      pendingSnapshots.push(entry);
      // A burst of hotkey captures must not grow without bound while the
      // composer is hidden; keep the newest pending images only.
      while (pendingSnapshots.length > MAX_PENDING) {
        const dropped = pendingSnapshots[0];
        dropPending(dropped);
      }
    }
    lastError = null;
    lastErrorAt = 0;
    return snapshot;
  };
  const settle = (id, error, value) => {
    const item = pending.get(id);
    if (!item) return;
    pending.delete(id); timers.clear(item.timer); item.signal?.removeEventListener('abort', item.abort);
    error ? item.reject(error) : item.resolve(value);
  };
  const rejectPending = (error) => { for (const id of [...pending.keys()]) settle(id, error); };
  const stopNative = (error) => {
    ready = false; terminated = true; note(error); output = ''; stderr = '';
    rejectPending(safeError(error));
    try { child?.kill('SIGTERM'); } catch { /* already stopped */ }
  };
  const receive = (message) => {
    object(message, 'native message');
    if (typeof message.event === 'string') {
      if (message.event === 'ready') ready = true;
      else if (message.event === 'capture') remember(message.value);
      else if (message.event === 'picker') pickerRequestedAt = Date.now();
      else if (message.event === 'error') { note(message.value ?? message.error); lastErrorAt = Date.now(); }
      else fail('NATIVE_PROTOCOL', 'Native helper emitted an unknown event.');
      return;
    }
    if (typeof message.id !== 'string' || typeof message.ok !== 'boolean') fail('NATIVE_PROTOCOL', 'Native helper emitted an invalid response.');
    const item = pending.get(message.id);
    if (!item) return;
    if (!message.ok) { settle(message.id, note(safeError(message.error))); return; }
    let value = message.value;
    if (item.action === 'capture') value = remember(value);
    settle(message.id, null, value);
  };
  const onData = (chunk) => {
    if (closed || terminated) return;
    output += chunk.toString('utf8');
    if (Buffer.byteLength(output) > MAX_LINE_BYTES && !output.includes('\n')) { stopNative(new SnapshotError('NATIVE_PROTOCOL', 'Native helper exceeded the response limit.')); return; }
    let newline;
    while ((newline = output.indexOf('\n')) !== -1) {
      const line = output.slice(0, newline); output = output.slice(newline + 1);
      if (!line.trim()) continue;
      try { if (Buffer.byteLength(line) > MAX_LINE_BYTES) fail('NATIVE_PROTOCOL', 'Native helper exceeded the response limit.'); receive(JSON.parse(line)); }
      catch (error) { stopNative(safeError(error, 'NATIVE_PROTOCOL')); return; }
    }
  };
  const request = (action, requestSettings, signal, extra = {}) => {
    if (closed) return Promise.reject(new SnapshotError('CLOSED', 'Application snapshot plugin is closed.'));
    if (terminated || !child) return Promise.reject(new SnapshotError(lastError?.code ?? 'NATIVE_UNAVAILABLE', lastError?.message ?? 'Native snapshot helper is unavailable.'));
    if (signal?.aborted) return Promise.reject(new SnapshotError('ABORTED', 'Snapshot request was cancelled.'));
    const id = String(++sequence);
    return new Promise((resolveRequest, reject) => {
      const abort = () => settle(id, new SnapshotError('ABORTED', 'Snapshot request was cancelled.'));
      const timer = timers.set(() => settle(id, note(new SnapshotError('NATIVE_TIMEOUT', `Native ${action} request timed out.`))), requestTimeoutMs);
      timer?.unref?.();
      pending.set(id, { action, resolve: resolveRequest, reject, timer, signal, abort });
      signal?.addEventListener('abort', abort, { once: true });
      try { child.stdin.write(`${JSON.stringify({ id, action, ...(requestSettings ? { settings: requestSettings } : {}), ...extra })}\n`, (error) => { if (error) settle(id, note(error)); }); }
      catch (error) { settle(id, note(error)); }
    });
  };
  const initialize = () => {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const info = await stat(settingsPath);
        if (info.size > 4096) fail('SETTINGS_INVALID', 'Saved snapshot settings exceed the size limit.');
        const saved = await readFile(settingsPath, 'utf8');
        if (saved.length > 4096) fail('SETTINGS_INVALID', 'Saved snapshot settings exceed the size limit.');
        const previous = object(JSON.parse(saved), 'settings');
        const migrated = { ...previous };
        if ('target' in migrated) {
          migrated.afterCapture = migrated.target === 'preview' ? 'annotate' : 'insert';
          delete migrated.target;
        }
        for (const key of ['includeText', 'ocr']) if (migrated[key] === true) migrated[key] = false;
        settings = { ...DEFAULT_SETTINGS, ...validateSettings(migrated) };
      } catch (error) { if (error?.code !== 'ENOENT') note(safeError(error, 'SETTINGS_INVALID')); }
      if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
      if (platform !== 'darwin') { terminated = true; throw note(new SnapshotError('UNSUPPORTED_PLATFORM', 'Application snapshot capture requires macOS.')); }
      try {
        child = spawn(helperPath, [], { cwd: pluginDir, stdio: ['pipe', 'pipe', 'pipe'], env: process.env });
        child.stdout.setEncoding?.('utf8'); child.stderr.setEncoding?.('utf8');
        child.stdout.on('data', onData);
        child.stderr.on('data', (chunk) => { stderr = (stderr + String(chunk)).slice(-4000); });
        child.on('error', (error) => stopNative(safeError(error, 'NATIVE_UNAVAILABLE')));
        child.on('exit', (code, signal) => {
          if (!closed && !terminated) stopNative(new SnapshotError('NATIVE_EXITED', `Native snapshot helper exited (${signal ?? code ?? 'unknown'}).${stderr ? ` ${stderr.slice(-400)}` : ''}`));
        });
        await request('configure', nativeSettings(settings));
        ready = true;
      } catch (error) { const failure = note(safeError(error, 'NATIVE_UNAVAILABLE')); stopNative(failure); throw failure; }
    })();
    return initPromise;
  };
  const latest = (input = {}) => {
    keys(input, ['afterId']);
    if (input.afterId !== undefined && (typeof input.afterId !== 'string' || input.afterId.length > 200)) fail('INVALID_ARGUMENT', 'afterId must be a snapshot id.');
    expire();
    const entry = pendingSnapshots.find((item) => item.snapshot.id !== input.afterId);
    return { snapshot: entry?.snapshot ?? null, expiresAt: entry?.expiresAt ?? null, pickerRequestedAt, lastError, lastErrorAt };
  };
  const consume = (id) => {
    if (typeof id !== 'string' || id.length < 1 || id.length > 200) fail('INVALID_ARGUMENT', 'id must be a snapshot id.');
    expire();
    const entry = pendingSnapshots.find((item) => item.snapshot.id === id);
    if (!entry) return { consumed: false };
    dropPending(entry);
    return { consumed: true };
  };
  const historyList = () => ({ items: history.map(({ imageBase64, ...item }) => ({ ...item, thumbnailBase64: item.thumbnailBase64 ?? '' })) });
  const historyGet = (id) => {
    if (typeof id !== 'string' || id.length < 1 || id.length > 200) fail('INVALID_ARGUMENT', 'id must be a snapshot id.');
    const snapshot = history.find((item) => item.id === id);
    if (!snapshot) fail('NOT_FOUND', 'The snapshot is no longer in history.');
    return { snapshot };
  };
  const recall = (id) => {
    const { snapshot } = historyGet(id);
    remember(snapshot);
    return { queued: true, id };
  };
  const forget = (id) => {
    const { snapshot } = historyGet(id);
    history = history.filter((item) => item.id !== snapshot.id);
    historyBytes -= snapshot.imageBase64.length + (snapshot.thumbnailBase64?.length ?? 0);
    return { removed: true };
  };
  const clearHistory = () => { history = []; historyBytes = 0; return { cleared: true }; };
  const ackPicker = () => { pickerRequestedAt = 0; return { acknowledged: true }; };
  const reportDelivery = (value) => {
    keys(value, ['state', 'reason', 'id'], 'delivery');
    if (!['ready', 'waiting', 'inserted', 'blocked', 'failed'].includes(value.state)) fail('INVALID_ARGUMENT', 'delivery.state must be ready, waiting, inserted, blocked, or failed.');
    if (value.reason !== undefined && (typeof value.reason !== 'string' || value.reason.length > 500)) fail('INVALID_ARGUMENT', 'delivery.reason must be text of at most 500 characters.');
    if (value.id !== undefined && (typeof value.id !== 'string' || value.id.length < 1 || value.id.length > 200)) fail('INVALID_ARGUMENT', 'delivery.id must be a snapshot id.');
    delivery = Object.freeze({ state: value.state, ...(value.reason === undefined ? {} : { reason: value.reason }), ...(value.id === undefined ? {} : { id: value.id }) });
    return { ...delivery };
  };
  const status = async (signal) => {
    expire();
    let native = null;
    try { await initialize(); native = await request('status', undefined, signal); }
    catch (error) { note(error); }
    return { available: !closed && !terminated && !!child, ready: !closed && ready && !terminated, settings: { ...settings }, native, latestId: pendingSnapshots[0]?.snapshot.id ?? null, pendingCount: pendingSnapshots.length, historyCount: history.length, expiresAt: pendingSnapshots[0]?.expiresAt ?? null, pickerRequestedAt, lastError, delivery: delivery === null ? null : { ...delivery } };
  };
  const persistSettings = async (next) => {
    const stateDir = dirname(settingsPath);
    const tempPath = join(stateDir, `.settings-${randomUUID()}.tmp`);
    // Both paths are fixed children of the plugin-owned state directory.
    if (resolve(dirname(tempPath)) !== resolve(stateDir) || resolve(settingsPath) !== join(pluginDir, '.state', 'settings.json')) fail('SETTINGS_PATH', 'Unexpected snapshot settings path.');
    await mkdir(stateDir, { recursive: true, mode: 0o700 });
    try {
      await writeFile(tempPath, `${JSON.stringify(next)}\n`, { mode: 0o600, flag: 'wx' });
      await rename(tempPath, settingsPath);
    } finally { await unlink(tempPath).catch((error) => { if (error?.code !== 'ENOENT') throw error; }); }
  };
  const configure = (patch, signal) => {
    const validated = validateSettings(patch);
    const operation = mutation.then(async () => {
      if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
      await initialize().catch(() => {});
      if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
      signal?.throwIfAborted();
      const before = settings;
      const next = { ...settings, ...validated };
      if (!terminated) await request('configure', nativeSettings(next), signal);
      try { await persistSettings(next); }
      catch (error) { if (!terminated) await request('configure', nativeSettings(before)).catch(() => {}); throw note(safeError(error, 'SETTINGS_WRITE')); }
      settings = next;
      return { ...settings };
    });
    mutation = operation.catch(() => {});
    return operation;
  };
  const capture = async (signal, mode) => {
    if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
    if (mode !== undefined && !['front', 'hover'].includes(mode)) fail('INVALID_ARGUMENT', 'capture mode must be front or hover.');
    signal?.throwIfAborted();
    await initialize(); await mutation;
    return request('capture', undefined, signal, mode ? { mode } : {});
  };
  const windows = async (signal) => {
    if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
    signal?.throwIfAborted();
    await initialize(); await mutation;
    const value = await request('windows', undefined, signal);
    const items = Array.isArray(value?.windows) ? value.windows.slice(0, 40).map((item) => ({
      id: Number(item?.id), appName: String(item?.appName ?? '').slice(0, 500), title: String(item?.title ?? '').slice(0, 2000),
      width: Number(item?.width) || 0, height: Number(item?.height) || 0, thumbnailBase64: typeof item?.thumbnailBase64 === 'string' ? item.thumbnailBase64 : '',
      thumbnailMediaType: ['image/png', 'image/jpeg'].includes(item?.thumbnailMediaType) ? item.thumbnailMediaType : 'image/png',
    })).filter((item) => Number.isInteger(item.id) && item.id > 0) : [];
    return { windows: items };
  };
  const captureWindow = async (windowId, signal) => {
    if (!Number.isInteger(windowId) || windowId < 1) fail('INVALID_ARGUMENT', 'windowId must be a positive integer.');
    if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
    signal?.throwIfAborted();
    await initialize(); await mutation;
    return request('capture-window', undefined, signal, { windowId });
  };
  const permissions = async (kind, signal) => {
    if (!['screen', 'accessibility'].includes(kind)) fail('INVALID_ARGUMENT', 'permission kind must be screen or accessibility.');
    if (closed) fail('CLOSED', 'Application snapshot plugin is closed.');
    signal?.throwIfAborted();
    await initialize();
    return request(kind === 'screen' ? 'request-screen' : 'request-accessibility', undefined, signal);
  };
  const close = async () => {
    if (closed) return;
    closed = true; ready = false; clear();
    rejectPending(new SnapshotError('CLOSED', 'Application snapshot plugin is closed.'));
    output = ''; stderr = '';
    const running = child;
    if (running && running.exitCode == null && running.signalCode == null) {
      await new Promise((resolveClose) => {
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true; timers.clear(timer); running.removeListener('exit', finish); resolveClose();
        };
        const timer = timers.set(() => { try { running.kill('SIGKILL'); } catch { /* exited */ } finish(); }, 1000);
        running.once('exit', finish);
        try { running.stdin.end(); running.kill('SIGTERM'); } catch { finish(); }
      });
    }
    await mutation;
  };
  return { start: initialize, status, configure, capture, captureWindow, windows, latest, consume, reportDelivery, clear, history: historyList, historyGet, recall, forget, clearHistory, ackPicker, permissions, close };
}

function emptyPayload(payload) { return keys(payload ?? {}, []); }
export function createSnapshotRpcHandler(controller) {
  return async (endpoint, payload, signal, peer) => {
    try {
      if (peer?.principal?.kind !== 'owner') fail('FORBIDDEN', 'Application snapshots are available only to the owner.');
      let value;
      if (endpoint === 'configure') { keys(payload, ['settings']); value = await controller.configure(object(payload.settings, 'settings'), signal); }
      else if (endpoint === 'latest') value = controller.latest(payload ?? {});
      else if (endpoint === 'consume') { keys(payload, ['id']); value = controller.consume(payload.id); }
      else if (endpoint === 'delivery') value = controller.reportDelivery(payload);
      else if (endpoint === 'permissions') { keys(payload, ['kind']); value = await controller.permissions(payload.kind, signal); }
      else if (endpoint === 'capture') { keys(payload ?? {}, ['mode']); value = await controller.capture(signal, payload?.mode); }
      else if (endpoint === 'capture-window') { keys(payload, ['windowId']); value = await controller.captureWindow(payload.windowId, signal); }
      else if (endpoint === 'history-get' || endpoint === 'recall' || endpoint === 'forget') { keys(payload, ['id']); value = endpoint === 'history-get' ? controller.historyGet(payload.id) : endpoint === 'recall' ? controller.recall(payload.id) : controller.forget(payload.id); }
      else {
        emptyPayload(payload);
        if (endpoint === 'status') value = await controller.status(signal);
        else if (endpoint === 'clear') value = controller.clear();
        else if (endpoint === 'windows') value = await controller.windows(signal);
        else if (endpoint === 'history') value = controller.history();
        else if (endpoint === 'clear-history') value = controller.clearHistory();
        else if (endpoint === 'picker-ack') value = controller.ackPicker();
        else fail('NOT_FOUND', 'Unknown application snapshot operation.');
      }
      return { ok: true, value };
    } catch (error) { const normalized = safeError(error); return { ok: false, error: { code: normalized.code, message: normalized.message, details: {} } }; }
  };
}
export function createSnapshotTool(controller, _attachments) {
  return {
    name: 'app_snapshot',
    description: 'Capture only the frontmost macOS window image into the current DSH composer draft; never submit, acquire text, or return image content. macOS permissions must already be approved by the user. Configure changes preferences, never permissions.',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      action: { type: 'string', enum: ['status', 'capture', 'configure', 'clear'] },
      settings: { type: 'object', additionalProperties: false, properties: {
        shortcut: { type: 'string', enum: ['double-command', 'cmd-shift-s', 'off'] },
        sound: { type: 'boolean' }, captureMode: { type: 'string', enum: ['front', 'picker', 'hover'] },
        afterCapture: { type: 'string', enum: ['insert', 'annotate', 'copy'] }, reduceMotion: { type: 'boolean' },
        includeText: { type: 'boolean', const: false }, ocr: { type: 'boolean', const: false },
      }, description: 'Preferences to update; required only for configure.' },
    } },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
      },
    },
    timeoutMs: 60_000,
    isConcurrencySafe: (args) => args?.action === 'status',
    async execute(args, exec) {
      keys(args, ['action', 'settings']);
      if (args.action !== 'configure' && args.settings !== undefined) fail('INVALID_ARGUMENT', 'settings is only valid with configure.');
      if (args.action === 'status') return controller.status(exec.signal);
      if (args.action === 'clear') return controller.clear();
      if (args.action === 'configure') return controller.configure(object(args.settings, 'settings'), exec.signal);
      if (args.action !== 'capture') fail('INVALID_ARGUMENT', 'Unknown application snapshot action.');
      const snapshot = await controller.capture(exec.signal, 'front');
      exec.signal?.throwIfAborted();
      return { captured: true, queuedForDraft: true, id: snapshot.id };
    },
  };
}
