/** localStorage com try/catch: em janela anônima ou com dados bloqueados, o jogo continua funcionando. */
export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* sem armazenamento: o progresso vale só nesta aba */
  }
}

const memory = new Map<string, string>();
export function readJSON<T>(key: string, fallback: T): T {
  const raw = readLocal(key) ?? memory.get(key) ?? null;
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function clearMemory(key: string) {
  memory.delete(key);
}

export function writeJSON(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  writeLocal(key, raw);
}
