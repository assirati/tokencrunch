import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const DEV_SECRET = 'tokencrunch-dev-secret-nao-use-em-producao';

function secret(): string {
  const s = process.env.GAME_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('GAME_SECRET ausente ou curto demais (mín. 16 caracteres).');
  }
  return DEV_SECRET;
}

const b64url = (buf: Buffer) => buf.toString('base64url');

function mac(body: string): Buffer {
  return createHmac('sha256', secret()).update(body).digest();
}

/** `base64url(JSON).base64url(HMAC-SHA256)` */
export function sign(payload: object): string {
  const body = b64url(Buffer.from(JSON.stringify(payload), 'utf8'));
  return `${body}.${b64url(mac(body))}`;
}

/** Devolve o payload se a assinatura confere; senão, null. */
export function verify<T>(token: unknown): T | null {
  if (typeof token !== 'string' || token.length > 20_000) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  let given: Buffer;
  try {
    given = Buffer.from(token.slice(dot + 1), 'base64url');
  } catch {
    return null;
  }
  const expected = mac(body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export const nonce = () => b64url(randomBytes(9));
