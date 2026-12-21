import { fromEnvironment, relay } from './_relay.js';

// One address for everything the app asks of the outside services.

export const maxDuration = 300;

async function handle(request: Request): Promise<Response> {
  const ready = fromEnvironment(process.env);
  if (!ready) return Response.json({ reason: 'not set up' }, { status: 503 });
  return relay(request, ready.settings, ready.ledger);
}

export const GET = handle;
export const POST = handle;
