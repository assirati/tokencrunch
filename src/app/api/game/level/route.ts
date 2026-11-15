import { NextResponse, type NextRequest } from 'next/server';
import { isLocale } from '@/i18n/routing';
import { startLevel } from '@/server/game';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lvl = Number(sp.get('id'));
  const locale = sp.get('locale') ?? '';
  if (!Number.isInteger(lvl) || !isLocale(locale)) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400, headers: NO_STORE });
  }
  const r = startLevel({
    locale,
    lvl,
    save: req.headers.get('x-tc-save'),
    variant: sp.get('variant'),
    exclude: sp.get('exclude'),
  });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status, headers: NO_STORE });
  return NextResponse.json(r.response, { headers: NO_STORE });
}
