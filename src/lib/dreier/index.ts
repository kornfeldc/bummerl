/**
 * Dreierschnapsen engine for the practice mode: you against Franz and Resi (UI-free, deterministic
 * per seed, immutable). See docs/dreierschnapsen.md.
 *
 * - `rules.ts`: seats, roles, the contract table, bid ranking, card order, trick winner, follow rules.
 * - `game.ts`: one game — `newGame`, `openingEvents`, `legalActions`, `applyAction` (new state plus
 *   `GameEvent`s), `sideScore`, `firstTricks`, `GameResult`.
 * - `match.ts`: a Partie (single game or Bummal from 24) — `newMatch`, `applyMatchAction`,
 *   `nextGame`, `resign`, `computerSeed`, German result texts, `serializeMatch`/`deserializeMatch`.
 * - `view.ts`: `viewFor(state, seat)` — the only thing the UI renders and a computer decides on;
 *   `eventsFor(events, seat)` hides other seats' hidden cards.
 */
export type { Card, DeckStyle, Rank, Suit } from '$lib/schnapsen/cards';
export * from './rules';
export * from './game';
export * from './view';
export * from './match';
