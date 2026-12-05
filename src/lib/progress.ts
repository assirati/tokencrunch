import { routing } from '@/i18n/routing';
import { peekToken, type SavePayload } from '@/shared/api';
import { isUnlocked as unlocked, migrateLevelNumber, migrateStars, nextLevel as firstWithoutStar } from '@/shared/save';
import { clearMemory, readJSON, readLocal, writeJSON, writeLocal } from './storage';

/**
 * Cada idioma tem o próprio progresso (as fases são outras). O pt-BR mantém as chaves
 * antigas, sem sufixo, para não perder os saves de quem já jogava.
 */
const keyFor = (base: string, locale: string) => (locale === 'pt-BR' ? base : `${base}.${locale}`);
const saveKey = (locale: string) => keyFor('tokencrunch.save.v1', locale);
const cardsKey = (locale: string) => keyFor('tokencrunch.cards.v1', locale);
/** v2: números de fase no layout de 16 fases. A v1 (10 fases, só pt-BR) é migrada na leitura. */
const titlesKey = (locale: string) => keyFor('tokencrunch.titles.v2', locale);
const LEGACY_TITLES_KEY = 'tokencrunch.titles.v1';
/** O tour ensina os controles, que são os mesmos em todos os idiomas. */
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

/** Recomeçar do zero: apaga estrelas, recordes, títulos e cards vistos de todos os idiomas, e o tour. Não há como desfazer. */
export function clearProgress() {
  memorySave.clear();
  const keys = routing.locales.flatMap((l) => [saveKey(l), cardsKey(l), titlesKey(l)]);
  for (const key of [...keys, LEGACY_TITLES_KEY, TOUR_KEY]) {
    writeLocal(key, null);
    clearMemory(key);
  }
  window.dispatchEvent(new Event('tokencrunch:save'));
}

const memorySave = new Map<string, string>();

export function getSaveToken(locale: string): string | null {
  return readLocal(saveKey(locale)) ?? memorySave.get(locale) ?? null;
}

export function setSaveToken(locale: string, token: string) {
  memorySave.set(locale, token);
  writeLocal(saveKey(locale), token);
  window.dispatchEvent(new Event('tokencrunch:save'));
}

/** Leitura sem verificação, só para exibir (o servidor confere a assinatura). Saves v1 aparecem já migrados. */
export function readProgress(locale: string, token: string | null): SavePayload {
  const s = peekToken<Omit<SavePayload, 'v'> & { v: unknown }>(token);
  const stars = migrateStars(s?.stars, s?.v);
  return { t: 'save', v: 2, locale: s?.locale ?? locale, stars, best: s?.best ?? {}, iat: s?.iat ?? 0 };
}

export function isUnlocked(p: SavePayload, level: number) {
  return unlocked(p.stars, level);
}

export function nextLevel(p: SavePayload): number {
  return firstWithoutStar(p.stars);
}

/** O save guarda recordes por id de variante; os títulos ficam aqui só para exibir no mapa. */
export function rememberTitle(locale: string, id: string, title: string, level: number) {
  const map = knownTitles(locale);
  if (map[id]?.title === title && map[id]?.level === level) return;
  writeJSON(titlesKey(locale), { ...map, [id]: { title, level } });
}

type Titles = Record<string, { title: string; level: number }>;

export function knownTitles(locale: string): Titles {
  const current = readJSON<Titles | null>(titlesKey(locale), null);
  if (current) return current;
  if (locale !== 'pt-BR') return {};
  const legacy = readJSON<Titles | null>(LEGACY_TITLES_KEY, null);
  if (!legacy) return {};
  const migrated: Titles = Object.fromEntries(
    Object.entries(legacy).map(([id, t]) => [id, { title: t.title, level: migrateLevelNumber(t.level) }]),
  );
  writeJSON(titlesKey(locale), migrated);
  writeLocal(LEGACY_TITLES_KEY, null);
  return migrated;
}

export interface SeenCard {
  id: string;
  example?: string;
  pt?: number;
  en?: number;
}

export function seenCards(locale: string): SeenCard[] {
  return readJSON<SeenCard[]>(cardsKey(locale), []);
}

export function markCardSeen(locale: string, card: SeenCard) {
  const list = seenCards(locale).filter((c) => c.id !== card.id);
  writeJSON(cardsKey(locale), [...list, card]);
}

export function formatTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
