/**
 * Practice-mode Schnapsen engine (UI-free, deterministic, immutable).
 *
 * - `match.ts`: a Partie (single game or Bummal) — `newMatch`, `applyMatchAction`, `nextGame`,
 *   `resign`, `serializeMatch`/`deserializeMatch`. This is what the `/ueben` screen holds and saves.
 * - `game.ts`: one game — `newGame`, `legalActions`, `isLegalPlay`, `applyAction` (returns the new
 *   state plus `GameEvent`s), `scoreOf`.
 * - `view.ts`: `viewFor(state, seat)` — the only thing the UI renders and the computer decides on;
 *   `eventsFor(events, seat)` hides the opponent's face-down draws.
 * - `result.ts`: `GameResult` and `describeResult` (German result line).
 * - `ai/`: computer players; `ai/client.ts` → `requestComputerAction(view, level, seed)`.
 */
export * from './cards';
export * from './random';
export * from './rules';
export * from './result';
export * from './game';
export * from './view';
export * from './match';
