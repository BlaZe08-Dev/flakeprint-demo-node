import { expect, it } from 'vitest';
import { Orders } from '../src/orders.ts';
import { close, listen } from '../src/server.ts';
import { deliverWebhook } from '../src/webhooks.ts';

it('delivers order.created to the merchant webhook', async () => {
  const received: unknown[] = [];
  // FLAKY (demo): hard-coded port. test/checkout.test.ts also listens on 4010; when Vitest runs both
  // files at the same time, whichever binds second fails with EADDRINUSE.
  const { server, url } = await listen((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c)).on('end', () => {
      received.push(JSON.parse(body));
      res.writeHead(204).end();
    });
  }, 4010);
  try {
    const order = await new Orders().create([{ sku: 'SKU-NOTE', qty: 1 }]);
    expect(await deliverWebhook(`${url}/hooks/orders`, { type: 'order.created', orderId: order.id })).toBe(204);
    expect(received).toEqual([{ type: 'order.created', orderId: order.id }]);
  } finally {
    await close(server);
  }
});
