import { NextResponse, type NextRequest } from 'next/server';
import { completeLevel } from '@/server/game';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_BODY = 64_000;

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
  let body: { session?: unknown; save?: unknown; log?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
  }
  const r = completeLevel({ session: body.session, save: body.save, log: body.log });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status, headers: NO_STORE });
  return NextResponse.json({ result: r.result, save: r.save }, { headers: NO_STORE });
}
