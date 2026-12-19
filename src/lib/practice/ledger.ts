/**
 * The paper score sheet of a Bummal: each side counts down from 7. A column lists every value the
 * side had; all but the last are struck through on screen.
 */
import { BUMMERL_POINTS } from '$lib/schnapsen/match';
import type { GameResult } from '$lib/schnapsen/result';
import type { Seat } from '$lib/schnapsen/rules';

export type Ledger = Record<Seat, number[]>;

export function bummerlLedger(games: readonly GameResult[]): Ledger {
	const ledger: Ledger = { player: [BUMMERL_POINTS], computer: [BUMMERL_POINTS] };
	for (const game of games) {
		const column = ledger[game.winner];
		column.push(Math.max(0, (column.at(-1) ?? BUMMERL_POINTS) - game.gamePoints));
	}
	return ledger;
}

/** "1 Punkt" / "3 Punkte". */
export function pointsLabel(points: number): string {
	return points === 1 ? '1 Punkt' : `${points} Punkte`;
}

/** "1 Stich" / "3 Stiche". */
export function tricksLabel(tricks: number): string {
	return tricks === 1 ? '1 Stich' : `${tricks} Stiche`;
}

/** Short note under the score sheet about the last game, e.g. "Spiel 3 an dich · 2 Punkte". */
export function lastGameNote(games: readonly GameResult[]): string | null {
	const last = games.at(-1);
	if (!last) return null;
	const who = last.winner === 'player' ? 'an dich' : 'an den Computer';
	return `Spiel ${games.length} ${who} · ${pointsLabel(last.gamePoints)}`;
}
