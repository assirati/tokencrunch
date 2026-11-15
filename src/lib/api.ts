import type { CompleteRequest, CompleteResponse, LevelResponse } from '@/shared/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

/** Tenta de novo em falha de rede ou erro 5xx, com espera crescente. Erros 4xx não se repetem. */
async function withRetry<T>(run: () => Promise<T>, onRetry?: (attempt: number) => void, signal?: AbortSignal): Promise<T> {
  let attempt = 0;
  for (;;) {
    try {
      return await run();
    } catch (e) {
      if (e instanceof ApiError && e.status < 500) throw e;
      if (signal?.aborted) throw e;
      attempt++;
      onRetry?.(attempt);
      await new Promise((r) => setTimeout(r, Math.min(8000, 800 * 2 ** (attempt - 1))));
    }
  }
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let code = 'error';
    try {
      code = ((await res.json()) as { error?: string }).error ?? code;
    } catch {
      /* corpo vazio */
    }
    throw new ApiError(res.status, code);
  }
  return (await res.json()) as T;
}

export function fetchLevel(
  opts: { locale: string; id: number; save: string | null; variant?: string; exclude?: string },
  onRetry?: (attempt: number) => void,
  signal?: AbortSignal,
): Promise<LevelResponse> {
  const q = new URLSearchParams({ id: String(opts.id), locale: opts.locale });
  if (opts.variant) q.set('variant', opts.variant);
  if (opts.exclude) q.set('exclude', opts.exclude);
  return withRetry(
    async () =>
      json<LevelResponse>(
        await fetch(`/api/game/level?${q}`, { headers: opts.save ? { 'x-tc-save': opts.save } : {}, cache: 'no-store', signal }),
      ),
    onRetry,
    signal,
  );
}

export function submitLevel(body: CompleteRequest, onRetry?: (attempt: number) => void): Promise<CompleteResponse> {
  return withRetry(
    async () =>
      json<CompleteResponse>(
        await fetch('/api/game/complete', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          cache: 'no-store',
        }),
      ),
    onRetry,
  );
}
