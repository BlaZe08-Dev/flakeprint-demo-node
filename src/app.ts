import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http';
import { PRODUCTS } from './catalog.ts';
import { OutOfStockError } from './inventory.ts';
import { Orders, ValidationError } from './orders.ts';
import { Payments } from './payments.ts';

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100_000) throw new ValidationError('body too large');
  }
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw new ValidationError('body is not valid JSON');
  }
}

export function createApp(orders = new Orders(), payments = new Payments()): RequestListener {
  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean);
    try {
      if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { status: 'ok' });
      if (req.method === 'GET' && url.pathname === '/products') return send(res, 200, PRODUCTS);
      if (req.method === 'POST' && url.pathname === '/orders') {
        const body = (await readJson(req)) as { items?: Array<{ sku: string; qty: number }> };
        return send(res, 201, await orders.create(body.items ?? []));
      }
      if (parts[0] === 'orders' && parts[1] && parts.length === 2 && req.method === 'GET') {
        const order = orders.get(parts[1]);
        return order ? send(res, 200, order) : send(res, 404, { error: 'order not found' });
      }
      if (parts[0] === 'orders' && parts[1] && parts[2] === 'pay' && req.method === 'POST') {
        const order = orders.get(parts[1]);
        if (!order) return send(res, 404, { error: 'order not found' });
        if (order.status !== 'awaiting_payment') return send(res, 409, { error: `order is ${order.status}` });
        const { payment, done } = payments.start(order.id, order.totals.total);
        void done.then((p) => p.status === 'captured' && orders.markPaid(order.id));
        return send(res, 202, payment);
      }
      send(res, 404, { error: 'not found' });
    } catch (e) {
      if (e instanceof ValidationError) return send(res, 400, { error: e.message });
      if (e instanceof OutOfStockError) return send(res, 409, { error: e.message });
      send(res, 500, { error: 'internal error' });
    }
  };
}
