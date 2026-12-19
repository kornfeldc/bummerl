/**
 * The paper score sheet of a Dreierschnapsen Bummal: Du, Franz and Resi each count down from 24.
 * A column lists every value the seat had; all but the last are struck through on screen.
 */
import { formatBummerlCount } from '$lib/game/model';
import {
	BUMMAL_POINTS,
	bummalName,
	describeResult,
	SEATS,
	type GameResult,
	type MatchState,
	type Seat
} from '$lib/dreier';

export type DreierLedger = Record<Seat, number[]>;

export function dreierLedger(games: readonly GameResult[]): DreierLedger {
	const ledger: DreierLedger = {
		player: [BUMMAL_POINTS],
		franz: [BUMMAL_POINTS],
		resi: [BUMMAL_POINTS]
	};
	for (const game of games) {
		for (const seat of SEATS) {
			const written = game.written[seat];
			if (written <= 0) continue;
			const column = ledger[seat];
			column.push(Math.max(0, (column.at(-1) ?? BUMMAL_POINTS) - written));
		}
	}
	return ledger;
}

/** Short note under the score sheet about the last game, e.g. "Spiel 3 · Resi schreibt 9 Punkte". */
export function lastDreierGameNote(games: readonly GameResult[]): string | null {
	const last = games.at(-1);
	if (!last) return null;
	return `Spiel ${games.length} · ${describeResult(last).written}`;
}

/** A seat's Bummal at the end of a Partie: dots and the name, e.g. "• •" and "Schneider". */
export function bummalMark(match: MatchState, seat: Seat): { dots: string; name: string } | null {
	const count = match.bummal[seat];
	if (match.winners === null || count <= 0) return null;
	return { dots: formatBummerlCount(count).trim(), name: bummalName(count) };
}
