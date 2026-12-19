import { SCHNEIDER_LIMIT, type Seat } from './rules';

export type GamePoints = 1 | 2 | 3;

/**
 * Why a game ended:
 * - `reached66`: the winner reached 66 Augen (after a trick, or by announcing with a trick in hand);
 *   if the winner had closed the talon, this is the successful close.
 * - `closerFailed`: the talon was closed and all cards were played without the closer reaching 66.
 * - `defenderReached66`: the talon was closed and the closer's opponent reached 66 first.
 * - `lastTrick`: the talon ran out normally, nobody reached 66, the last trick decides.
 */
export type ResultReason = 'reached66' | 'closerFailed' | 'defenderReached66' | 'lastTrick';

export interface GameResult {
	winner: Seat;
	gamePoints: GamePoints;
	reason: ResultReason;
	/** True when the game ended at a 20/40 announcement rather than after a trick. */
	byAnnouncement: boolean;
	/** Who closed the talon (Zudrehen), if anybody did. */
	closedBy: Seat | null;
	/** Augen at the end: trick points plus announcements (announcements only count with a trick). */
	points: Record<Seat, number>;
	/** Tricks won by each seat. */
	tricks: Record<Seat, number>;
}

/** Normal scoring: 3 if the loser has no trick (Schwarz), 2 below 33 Augen (Schneider), else 1. */
export function gamePointsAgainst(loserTricks: number, loserPoints: number): GamePoints {
	if (loserTricks === 0) return 3;
	return loserPoints < SCHNEIDER_LIMIT ? 2 : 1;
}

/** Tournament closing penalty for the closer: 2, or 3 if the opponent had no trick when the talon was closed. */
export function closingPenalty(opponentHadTrick: boolean): GamePoints {
	return opponentHadTrick ? 2 : 3;
}

function pointsLabel(points: number): string {
	return points === 1 ? '1 Punkt' : `${points} Punkte`;
}

function reasonText(result: GameResult): string {
	const playerWon = result.winner === 'player';
	switch (result.reason) {
		case 'reached66':
			return result.closedBy === result.winner ? 'zugedreht und 66 erreicht' : '66 erreicht';
		case 'closerFailed':
			return playerWon
				? 'der Computer hat zugedreht und keine 66 erreicht'
				: 'du hast zugedreht und keine 66 erreicht';
		case 'defenderReached66':
			return playerWon
				? '66 erreicht, nachdem der Computer zugedreht hat'
				: '66 erreicht, nachdem du zugedreht hast';
		case 'lastTrick':
			return 'letzter Stich';
	}
}

/** German result line from the player's point of view, e.g. "Du gewinnst dieses Spiel: 2 Punkte (66 erreicht)". */
export function describeResult(result: GameResult): string {
	const who = result.winner === 'player' ? 'Du gewinnst' : 'Der Computer gewinnt';
	return `${who} dieses Spiel: ${pointsLabel(result.gamePoints)} (${reasonText(result)})`;
}
