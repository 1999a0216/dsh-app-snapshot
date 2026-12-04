/** Carrier-neutral Fetch routes work in both the desktop shell and Web GUI. */
import { createSnapshotController, createSnapshotRpcHandler, createSnapshotTool } from './index.js';
export const inject = ['connection', 'tools'];
export function apply(ctx) {
  ctx.effect(() => {
    const controller = createSnapshotController();
    const handler = createSnapshotRpcHandler(controller);
    const disposers = ['status', 'configure', 'capture', 'capture-window', 'windows', 'latest', 'clear', 'consume', 'delivery', 'permissions', 'history', 'history-get', 'recall', 'forget', 'clear-history', 'picker-ack'].map((endpoint) => ctx.connection.fetch.register({
      path: `/api/app-snapshot/${endpoint}`,
      methods: ['POST'], requestBody: 'buffered',
      async fetch(request) {
        let envelope;
        try { envelope = await request.json(); } catch { return new Response('Invalid JSON', { status: 400 }); }
        if (envelope?.type !== 'client-request' || typeof envelope.rpcId !== 'string' || envelope.method !== `app-snapshot/${endpoint}`) return new Response('Invalid request', { status: 400 });
        const result = await handler(endpoint, envelope.payload, request.signal, { principal: { kind: 'owner' } });
        return Response.json({ type: 'server-response', rpcId: envelope.rpcId, result });
      },
    }));
    const disposeTool = ctx.tools.register(createSnapshotTool(controller));
    void controller.start().catch(() => {});
    return async () => { disposeTool(); for (const dispose of disposers) dispose(); await controller.close(); };
  });
}
