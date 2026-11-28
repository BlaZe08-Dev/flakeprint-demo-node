import { expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { close, listen } from '../src/server.ts';

it('places an order end to end over HTTP', async () => {
  // FLAKY (demo): hard-coded port. test/webhooks.test.ts also listens on 4010; when Vitest runs both
  // files at the same time, whichever binds second fails with EADDRINUSE.
  const { server, url } = await listen(createApp(), 4010);
  try {
    const res = await fetch(`${url}/orders`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ sku: 'SKU-MUG', qty: 1 }] }),
    });
    expect(res.status).toBe(201);
  } finally {
    await close(server);
  }
});
