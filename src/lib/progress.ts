import { peekToken, TOTAL_LEVELS, type SavePayload } from '@/shared/api';
import { clearMemory, readJSON, readLocal, writeJSON, writeLocal } from './storage';

const SAVE_KEY = 'tokencrunch.save.v1';
const CARDS_KEY = 'tokencrunch.cards.v1';
const TOUR_KEY = 'tokencrunch.tour.v1';

export interface TourState {
  /** Tour da fase 1 concluído ou pulado. */
  done: boolean;
  /** Pulou o tour: nenhum balão aparece mais (nem o do Pulso). */
  skipped: boolean;
  /** O balão do Pulso Térmico já apareceu. */
  pulseSeen: boolean;
}

export function readTour(): TourState {
  return { done: false, skipped: false, pulseSeen: false, ...readJSON<Partial<TourState>>(TOUR_KEY, {}) };
}

export function writeTour(patch: Partial<TourState>) {
  writeJSON(TOUR_KEY, { ...readTour(), ...patch });
}

/** Recomeçar do zero: apaga estrelas, recordes, títulos, cards vistos e o tour. Não há como desfazer. */
export function clearProgress() {
  memorySave = null;
  for (const key of [SAVE_KEY, CARDS_KEY, TOUR_KEY, 'tokencrunch.titles.v1']) {
    writeLocal(key, null);
    clearMemory(key);
  }
  window.dispatchEvent(new Event('tokencrunch:save'));
}

let memorySave: string | null = null;

export function getSaveToken(): string | null {
  return readLocal(SAVE_KEY) ?? memorySave;
}

export function setSaveToken(token: string) {
  memorySave = token;
  writeLocal(SAVE_KEY, token);
  window.dispatchEvent(new Event('tokencrunch:save'));
}

/** Leitura sem verificação, só para exibir (o servidor confere a assinatura). */
export function readProgress(token: string | null = getSaveToken()): SavePayload {
  const s = peekToken<SavePayload>(token);
  const stars = Array.from({ length: TOTAL_LEVELS }, (_, i) => Number(s?.stars?.[i] ?? 0) || 0);
  return { t: 'save', v: 1, locale: s?.locale ?? 'pt-BR', stars, best: s?.best ?? {}, iat: s?.iat ?? 0 };
}

export function isUnlocked(p: SavePayload, level: number) {
  return level === 1 || (p.stars[level - 2] ?? 0) >= 1;
}

export function nextLevel(p: SavePayload): number {
  for (let i = 1; i <= TOTAL_LEVELS; i++) if ((p.stars[i - 1] ?? 0) === 0) return i;
  return TOTAL_LEVELS;
}

const TITLES_KEY = 'tokencrunch.titles.v1';

/** O save guarda recordes por id de variante; os títulos ficam aqui só para exibir no mapa. */
export function rememberTitle(id: string, title: string, level: number) {
  const map = readJSON<Record<string, { title: string; level: number }>>(TITLES_KEY, {});
  if (map[id]?.title === title) return;
  writeJSON(TITLES_KEY, { ...map, [id]: { title, level } });
}

export function knownTitles(): Record<string, { title: string; level: number }> {
  return readJSON(TITLES_KEY, {});
}

export interface SeenCard {
  id: string;
  example?: string;
  pt?: number;
  en?: number;
}

export function seenCards(): SeenCard[] {
  return readJSON<SeenCard[]>(CARDS_KEY, []);
}

export function markCardSeen(card: SeenCard) {
  const list = seenCards().filter((c) => c.id !== card.id);
  writeJSON(CARDS_KEY, [...list, card]);
}

export function formatTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
