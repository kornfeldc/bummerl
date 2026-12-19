/**
 * State orchestration for the practice table. Holds the authoritative `MatchState` and a display
 * view that steps through each move's events (card to the table, trick held, trick swept, cards
 * drawn) so the table can animate them. The display is always built from the player's own
 * `viewFor(state, 'player')` and `eventsFor(events, 'player')`; hidden state is never shown.
 */
import { COMPUTER_MOVE_DELAY_MS, requestComputerAction } from '$lib/schnapsen/ai/client';
import { cardKey, sameCard, suitName, type Card, type Suit } from '$lib/schnapsen/cards';
import type { Action, GameEvent } from '$lib/schnapsen/game';
import {
	applyMatchAction,
	canStartNextGame,
	computerSeed,
	nextGame,
	resign,
	type MatchState
} from '$lib/schnapsen/match';
import type { Seat } from '$lib/schnapsen/rules';
import { eventsFor, viewFor, type SeatView } from '$lib/schnapsen/view';
import {
	actionForCard,
	announceOptions,
	canCloseTalon,
	canExchangeTrump,
	NO_CARDS,
	playableKeys,
	type AnnounceOption
} from './actions';
import { arrangeHand, moveInOrder, orderedHand, sortHand } from './hand-order';
import { nextAnnounceSuit } from './keys';
import { FLIGHT_MS, PLAY_FLIGHT_MS, prefersReducedMotion } from './motion';
import { describeEvent } from './narration';
import { playCardSound, type CardSound } from './sound';
import { saveGame, saveHandOrder, type PracticeSettings } from './storage';

/** A finished trick stays on the table this long, with the winning card marked, before the sweep. */
export const TRICK_HOLD_MS = 900;
/** How long the computer's announced pair is shown. */
export const ANNOUNCE_FLASH_MS = 1200;
const OWN_ANNOUNCE_MS = 550;
const DEAL_STEP_MS = 120;
const DRAW_STEP_MS = 220;
/** The trick's two cards fly one after another to the winner's pile (`SWEEP_STAGGER_MS` apart). */
const SWEEP_MS = 440;
const CLOSE_CONFIRM_MS = 4000;
const BEFORE_DEAL_MS = 350;
/** Extra time after "Atout tauschen", so the swap can be followed. */
const EXCHANGE_SETTLE_MS = 250;
const CLOSED_BY_COMPUTER_MS = 1000;
const CLOSED_BY_PLAYER_MS = 450;
const GAME_OVER_MS = 800;

export type TablePhase = 'play' | 'result' | 'over';

export interface TableCard {
	seat: Seat;
	card: Card;
}

export interface AnnouncementFlash {
	seat: Seat;
	suit: Suit;
	points: 20 | 40;
}

export interface PracticeGameOptions {
	settings: () => PracticeSettings;
	/** Saved hand order (card keys) when resuming. */
	handOrder?: readonly string[];
	/** Deal the current game card by card instead of showing it as it was saved. */
	deal?: boolean;
}

export class PracticeGame {
	match: MatchState;
	/** What the table shows: the player's view, stepped through the current move's events. */
	view: SeatView;
	/** Cards lying on the table (the current trick). */
	table: TableCard[] = $state.raw([]);
	/** Hand order as card keys. */
	order: string[] = $state.raw([]);
	phase: TablePhase = $state('play');
	/** True while a move is being shown or the computer is deciding. */
	busy = $state(false);
	thinking = $state(false);
	dealing = $state(false);
	/** The pair the player is about to announce (König or Ober is picked next). */
	announceSuit: Suit | null = $state(null);
	/** "Zudrehen" was tapped once and waits for confirmation. */
	closeArmed = $state(false);
	flash: AnnouncementFlash | null = $state.raw(null);
	/** Winner of the trick that is being swept off the table. */
	trickWinner: Seat | null = $state(null);
	/** Winner of the complete trick still on the table: its card is marked until the sweep. */
	taker: Seat | null = $state(null);
	/** Latest line for the screen-reader live region. */
	message = $state('');

	readonly hand = $derived.by(() => orderedHand(this.order, this.view.hand));
	readonly canAct = $derived.by(
		() =>
			!this.busy &&
			this.phase === 'play' &&
			this.view.turn === 'player' &&
			this.view.result === null
	);
	readonly announcements: AnnounceOption[] = $derived.by(() =>
		this.canAct ? announceOptions(this.view) : []
	);
	readonly canExchange = $derived.by(() => this.canAct && canExchangeTrump(this.view));
	readonly canClose = $derived.by(() => this.canAct && canCloseTalon(this.view));
	readonly playable: ReadonlySet<string> = $derived.by(() =>
		this.canAct ? playableKeys(this.view, this.announceSuit) : NO_CARDS
	);

	#settings: () => PracticeSettings;
	#epoch = 0;
	#timers: ReturnType<typeof setTimeout>[] = [];
	#closeTimer: ReturnType<typeof setTimeout> | null = null;
	#liveToggle = false;

	constructor(match: MatchState, options: PracticeGameOptions) {
		this.match = $state.raw(match);
		this.view = $state.raw(viewFor(match.current, 'player'));
		this.#settings = options.settings;
		this.order = arrangeHand(options.handOrder ?? [], this.view.hand, this.#arrangeOptions());
		if (this.view.lead) this.table = [{ seat: this.view.leader, card: this.view.lead }];
		if (options.deal) void this.#deal();
		else this.#afterMove();
	}

	/** Stops timers and pending computer moves, e.g. when leaving the table. */
	dispose(): void {
		this.#epoch++;
		for (const timer of this.#timers) clearTimeout(timer);
		this.#timers = [];
		this.#disarmClose();
	}

	play(card: Card): void {
		if (!this.canAct) return;
		const action = actionForCard(this.view, card, this.announceSuit);
		if (action) void this.#perform('player', action);
	}

	/** Plays the card at a position in the hand as shown (keys 1–5). */
	playIndex(index: number): void {
		const card = this.hand[index];
		if (card && this.playable.has(cardKey(card))) this.play(card);
	}

	toggleAnnounce(suit: Suit): void {
		if (!this.canAct) return;
		this.#disarmClose();
		this.announceSuit = this.announceSuit === suit ? null : suit;
	}

	/** Key A: the first pair, the next pair on each press, then none. */
	cycleAnnounce(): void {
		if (!this.canAct) return;
		this.#disarmClose();
		this.announceSuit = nextAnnounceSuit(
			this.announcements.map((option) => option.suit),
			this.announceSuit
		);
	}

	cancel(): void {
		this.announceSuit = null;
		this.#disarmClose();
	}

	exchangeTrump(): void {
		if (this.canExchange) void this.#perform('player', { type: 'exchangeTrump' });
	}

	/** First call arms "Zudrehen", the second (within a few seconds) closes the talon. */
	closeTalon(): void {
		if (!this.canClose) return;
		if (!this.closeArmed) {
			this.announceSuit = null;
			this.closeArmed = true;
			this.#closeTimer = setTimeout(() => this.#disarmClose(), CLOSE_CONFIRM_MS);
			return;
		}
		void this.#perform('player', { type: 'close' });
	}

	/** "Weiter": deals the next game of the Bummal. */
	next(): void {
		if (this.phase !== 'result' || !canStartNextGame(this.match)) return;
		this.match = nextGame(this.match);
		this.#persist();
		void this.#deal();
	}

	resign(): void {
		if (this.match.winner !== null) return;
		this.#epoch++;
		for (const timer of this.#timers) clearTimeout(timer);
		this.#timers = [];
		this.match = resign(this.match);
		this.#persist();
		this.busy = false;
		this.thinking = false;
		this.dealing = false;
		this.flash = null;
		this.cancel();
		this.phase = 'over';
		this.#say('Du hast aufgegeben. Resi gewinnt die Partie.');
	}

	/** Drag to reorder: moves the card at `from` (as shown) to `to`. */
	reorder(from: number, to: number): void {
		this.order = moveInOrder(this.hand.map(cardKey), from, to);
		saveHandOrder(this.order);
	}

	/** Called when "Karten automatisch sortieren" is switched on. */
	sortNow(): void {
		this.order = sortHand(this.view.hand, this.view.trump).map(cardKey);
		saveHandOrder(this.order);
	}

	#arrangeOptions(replaced?: readonly [string, string]) {
		return { trump: this.match.current.trump, autoSort: this.#settings().autoSort, replaced };
	}

	#persist(): void {
		saveGame(this.match, this.order);
	}

	#sound(kind: CardSound): void {
		if (this.#settings().sound) playCardSound(kind);
	}

	#say(text: string | null): void {
		if (!text) return;
		// Alternate a trailing no-break space so a repeated line is announced again.
		this.#liveToggle = !this.#liveToggle;
		this.message = this.#liveToggle ? `${text}\u00a0` : text;
	}

	#wait(ms: number): Promise<void> {
		return new Promise((resolve) => {
			const timer = setTimeout(() => {
				this.#timers = this.#timers.filter((other) => other !== timer);
				resolve();
			}, ms);
			this.#timers.push(timer);
		});
	}

	#disarmClose(): void {
		if (this.#closeTimer) clearTimeout(this.#closeTimer);
		this.#closeTimer = null;
		this.closeArmed = false;
	}

	#afterMove(): void {
		this.busy = false;
		if (this.match.winner !== null) {
			this.phase = 'over';
			return;
		}
		if (this.match.current.result !== null) {
			this.phase = 'result';
			return;
		}
		this.phase = 'play';
		if (this.match.current.turn === 'computer') void this.#computerTurn();
	}

	async #computerTurn(): Promise<void> {
		const epoch = this.#epoch;
		const match = this.match;
		const view = viewFor(match.current, 'computer');
		this.busy = true;
		this.thinking = true;
		let action: Action;
		try {
			[action] = await Promise.all([
				requestComputerAction(view, match.level, computerSeed(match)),
				this.#wait(COMPUTER_MOVE_DELAY_MS)
			]);
		} catch {
			action = view.legalActions[0];
		}
		if (epoch !== this.#epoch) return;
		this.thinking = false;
		await this.#perform('computer', action);
	}

	async #perform(seat: Seat, action: Action): Promise<void> {
		const epoch = this.#epoch;
		let outcome;
		try {
			outcome = applyMatchAction(this.match, seat, action);
		} catch (error) {
			console.error(error);
			this.busy = false;
			return;
		}
		const after = viewFor(outcome.match.current, 'player');
		this.match = outcome.match;
		saveGame(outcome.match, arrangeHand(this.order, after.hand, this.#arrangeOptions()));
		this.busy = true;
		this.announceSuit = null;
		this.#disarmClose();
		try {
			await this.#present(eventsFor(outcome.events, 'player'), after, epoch);
		} catch (error) {
			// Never leave the table stuck half-way through a move.
			console.error(error);
		}
		if (epoch !== this.#epoch) return;
		this.flash = null;
		this.view = after;
		this.table = after.lead ? [{ seat: after.leader, card: after.lead }] : [];
		this.#persist();
		this.#afterMove();
	}

	/** Steps the display through a move's events, then settles on `after`. */
	async #present(events: GameEvent[], after: SeatView, epoch: number): Promise<void> {
		let frame = this.view;
		const show = (patch: Partial<SeatView>) => {
			frame = { ...frame, ...patch, legalActions: [], turn: null };
			this.view = frame;
		};
		const deck = this.match.deck;

		for (const event of events) {
			if (epoch !== this.#epoch) return;
			this.#say(describeEvent(event, deck));
			switch (event.type) {
				case 'trumpExchanged': {
					if (event.seat === 'player') {
						const hand = frame.hand.map((card) =>
							sameCard(card, event.unter) ? event.took : card
						);
						this.order = arrangeHand(
							this.order,
							hand,
							this.#arrangeOptions([cardKey(event.unter), cardKey(event.took)])
						);
						show({ hand, trumpCard: event.unter });
					} else {
						show({ trumpCard: event.unter });
					}
					this.#sound('place');
					await this.#wait(FLIGHT_MS + EXCHANGE_SETTLE_MS);
					break;
				}
				case 'talonClosed':
					show({ talonClosed: true, closedBy: event.seat, strict: true });
					this.#sound('sweep');
					await this.#wait(event.seat === 'computer' ? CLOSED_BY_COMPUTER_MS : CLOSED_BY_PLAYER_MS);
					break;
				case 'announced': {
					const own = event.seat === 'player';
					const entry = { suit: event.suit, points: event.points, counted: event.counted };
					if (own) show({ announcements: [...frame.announcements, entry], score: after.score });
					else show({ opponentAnnouncements: [...frame.opponentAnnouncements, entry] });
					this.flash = { seat: event.seat, suit: event.suit, points: event.points };
					await this.#wait(own ? OWN_ANNOUNCE_MS : ANNOUNCE_FLASH_MS);
					if (!own) this.flash = null;
					break;
				}
				case 'cardPlayed':
					if (event.seat === 'player') {
						show({ hand: frame.hand.filter((card) => !sameCard(card, event.card)) });
					} else {
						show({ opponentHandCount: frame.opponentHandCount - 1 });
					}
					this.flash = null;
					this.table = [...this.table, { seat: event.seat, card: event.card }];
					this.#sound('place');
					await this.#wait(PLAY_FLIGHT_MS);
					break;
				case 'trickWon':
					this.taker = event.seat;
					await this.#wait(TRICK_HOLD_MS);
					if (epoch !== this.#epoch) return;
					this.trickWinner = event.seat;
					this.taker = null;
					this.table = [];
					show({
						tricks: after.tricks,
						opponentTrickCount: after.opponentTrickCount,
						opponentFirstTrick: after.opponentFirstTrick,
						score: after.score,
						announcements: after.announcements,
						opponentAnnouncements: after.opponentAnnouncements
					});
					this.#sound('sweep');
					await this.#wait(SWEEP_MS);
					break;
				case 'announcementsCounted':
					break;
				case 'cardsDrawn':
					for (const draw of event.draws) {
						if (epoch !== this.#epoch) return;
						if (draw.seat === 'player' && draw.card) {
							const hand = [...frame.hand, draw.card];
							this.order = arrangeHand(this.order, hand, this.#arrangeOptions());
							show({ hand });
						} else if (draw.seat === 'computer') {
							show({ opponentHandCount: frame.opponentHandCount + 1 });
						}
						if (draw.trumpCard) show({ trumpCard: null });
						else show({ talonCount: Math.max(0, frame.talonCount - 1) });
						this.#sound('deal');
						await this.#wait(DRAW_STEP_MS);
					}
					await this.#wait(FLIGHT_MS - DRAW_STEP_MS);
					break;
				case 'gameOver':
					this.flash = null;
					await this.#wait(GAME_OVER_MS);
					break;
			}
		}
		if (epoch !== this.#epoch) return;
		this.order = arrangeHand(this.order, after.hand, this.#arrangeOptions());
	}

	/** Deals the current game card by card: forehand 3, dealer 3, trump card, forehand 2, dealer 2. */
	async #deal(): Promise<void> {
		const epoch = this.#epoch;
		const target = viewFor(this.match.current, 'player');
		this.table = [];
		this.flash = null;
		this.trickWinner = null;
		this.taker = null;
		this.cancel();
		this.phase = 'play';
		const opening = `Neues Spiel. Atout ist ${suitName(this.match.deck, target.trump)}. ${
			target.forehand === 'player' ? 'Du spielst aus.' : 'Resi spielt aus.'
		}`;

		if (prefersReducedMotion()) {
			this.view = target;
			this.order = arrangeHand([], target.hand, this.#arrangeOptions());
			this.#say(opening);
			this.#persist();
			this.#afterMove();
			return;
		}

		this.busy = true;
		this.dealing = true;
		// Save at once, so a reload during the deal resumes this game rather than an older one.
		this.order = arrangeHand([], target.hand, this.#arrangeOptions());
		this.#persist();
		let frame: SeatView = {
			...target,
			hand: [],
			opponentHandCount: 0,
			trumpCard: null,
			legalActions: [],
			turn: null
		};
		this.order = [];
		this.view = frame;
		await this.#wait(BEFORE_DEAL_MS);

		const own = target.forehand === 'player';
		const first = own ? 'own' : 'opp';
		const second = own ? 'opp' : 'own';
		const steps = [
			first,
			first,
			first,
			second,
			second,
			second,
			'trump',
			first,
			first,
			second,
			second
		];
		let dealt = 0;
		for (const step of steps) {
			if (epoch !== this.#epoch) return;
			if (step === 'own') {
				const hand = [...frame.hand, target.hand[dealt++]];
				this.order = arrangeHand(this.order, hand, this.#arrangeOptions());
				frame = { ...frame, hand };
			} else if (step === 'opp') {
				frame = { ...frame, opponentHandCount: frame.opponentHandCount + 1 };
			} else {
				frame = { ...frame, trumpCard: target.trumpCard };
			}
			this.view = frame;
			this.#sound('deal');
			await this.#wait(DEAL_STEP_MS);
		}
		await this.#wait(FLIGHT_MS);
		if (epoch !== this.#epoch) return;
		this.view = target;
		this.dealing = false;
		this.#say(opening);
		this.#persist();
		this.#afterMove();
	}
}
