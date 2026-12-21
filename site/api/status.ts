import { fromEnvironment, status } from './_relay.js';

export async function GET(): Promise<Response> {
  const ready = fromEnvironment(process.env);
  if (!ready) return Response.json({ reason: 'not set up' }, { status: 503 });
  return status(ready.settings, ready.ledger);
}
