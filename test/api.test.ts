import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { close, listen } from '../src/server.ts';

let server: Server;
let base: string;

beforeAll(async () => {
  ({ server, url: base } = await listen(createApp(), 0)); // port 0: the OS picks a free port
});
afterAll(() => close(server));

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('HTTP API', () => {
  it('GET /health', async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('GET /products lists the catalog', async () => {
    const products = (await (await fetch(`${base}/products`)).json()) as unknown[];
    expect(products).toHaveLength(4);
  });

  it('POST /orders then GET /orders/:id', async () => {
    const created = await post('/orders', { items: [{ sku: 'SKU-NOTE', qty: 2 }] });
    expect(created.status).toBe(201);
    const order = (await created.json()) as { id: string };
    const fetched = await fetch(`${base}/orders/${order.id}`);
    expect(fetched.status).toBe(200);
  });

  it('answers 400 for invalid JSON and 404 for unknown orders', async () => {
    const bad = await fetch(`${base}/orders`, { method: 'POST', body: '{nope' });
    expect(bad.status).toBe(400);
    expect((await fetch(`${base}/orders/does-not-exist`)).status).toBe(404);
  });

  it('POST /orders/:id/pay starts a capture', async () => {
    const order = (await (await post('/orders', { items: [{ sku: 'SKU-PEN', qty: 1 }] })).json()) as { id: string };
    const res = await post(`/orders/${order.id}/pay`, {});
    expect(res.status).toBe(202);
    expect(((await res.json()) as { status: string }).status).toBe('pending');
  });
});
