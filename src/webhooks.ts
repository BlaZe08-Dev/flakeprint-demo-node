/** Sends an order event to a merchant's webhook URL as JSON. */
export async function deliverWebhook(url: string, event: { type: string; orderId: string }): Promise<number> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(event),
  });
  return res.status;
}
