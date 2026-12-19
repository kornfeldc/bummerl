/**
 * State orchestration for the three-player table (you against Franz and Resi). Holds the
 * authoritative Dreierschnapsen `MatchState` and a display view that steps through each move's
 * events (deal packets, calls as speech bubbles, the talon, discards, cards to the trick, the trick
 * held and swept) so the table can animate them. The display is always built from the player's own
 * `viewFor(state, 'player')` and `eventsFor(events, 'player')`; hidden state is never shown.
 */
import {
	checkDreierClaim,
	COMPUTER_MOVE_DELAY_MS,
	requestDreierAction
} from '$lib/dreier/ai/client';
import {
	applyMatchAction,
	canStartNextGame,
	computerSeed,
	CONTRACTS,
	describeMatchResult,
	eventsFor,
	nextGame,
	openingEvents,
	resign,
	viewFor,
	type Action,
	type ContractId,
	type GameEvent,
	type MatchState,
	type Seat,
	type SeatView
} from '$lib/dreier';
import { cardKey, sameCard, type Card, type Suit } from '$lib/schnapsen/cards';
import {
	actionForCard,
	announceOptions,
	bidAction,
	bidChoices,
	contractLabel,
	discardAction,
	keySet,
	pickableDiscards,
	playableKeys,
	playerDecision,
	raiseChoices,
	talonNeed,
	togglePick,
	type AnnounceOption,
	type BidChoice,
	type Decision
} from './dreier-actions';
import { bubbleFor, describeDreierEvent, type BubbleTone } from './dreier-narration';
import { arrangeHand, moveInOrder, orderedHand, sortHand } from './hand-order';
import { nextAnnounceSuit } from './keys';
import { FLIGHT_MS, prefersReducedMotion } from './motion';
import { playCardSound, type CardSound } from './sound';
import { saveDreierGame, saveDreierHandOrder, type PracticeSettings } from './storage';

/** A finished trick stays on the table this long before it goes to the winner. */
export const TRICK_HOLD_MS = 700;
/** How long an opponent's announced pair is shown. */
export const ANNOUNCE_FLASH_MS = 900;
/** How long an instant win (Farbenringerl, Herrenschnapser) shows the hand before the result. */
export const REVEAL_MS = 2200;
const DEAL_STEP_MS = 95;
const SWEEP_MS = 320;
/** Pause after a computer's call, so its bubble is read before the next seat acts. */
const CALL_PAUSE_MS = 450;
const OWN_CALL_PAUSE_MS = 150;

export type DreierTablePhase = 'play' | 'result' | 'over';

export interface DreierTableCard {
	seat: Seat;
	card: Card;
}

export interface Bubble {
	text: string;
	tone: BubbleTone;
	/** Changes with every call, so a repeated "Weiter" pops again. */
	id: number;
}

export interface SeatFlash {
	seat: Seat;
	suit: Suit;
	points: 20 | 40;
}

export interface Reveal {
	seat: Seat;
	hand: Card[];
}

export interface DreierGameOptions {
	settings: () => PracticeSettings;
	/** Saved hand order (card keys) when resuming. */
	handOrder?: readonly string[];
	/** Deal the current game packet by packet instead of showing it as it was saved. */
	deal?: boolean;
}

/** The trump the hand is sorted by: the named trump, or none once a contract without trump is fixed. */
function sortTrump(view: Pick<SeatView, 'trump' | 'contract' | 'contractTrump'>): Suit | null {
	return view.contract === null ? view.trump : view.contractTrump;
}

export class DreierGame {
	match: MatchState;
	/** What the table shows: the player's view, stepped through the current move's events. */
	view: SeatView;
	/** Cards lying on the table (the current trick). */
	table: DreierTableCard[] = $state.raw([]);
	/** Hand order as card keys. */
	order: string[] = $state.raw([]);
	phase: DreierTablePhase = $state('play');
	/** True while a move is being shown or a computer is deciding. */
	busy = $state(false);
	/** The computer that is deciding. */
	thinking: Seat | null = $state(null);
	dealing = $state(false);
	/** The latest call of each seat, shown as a speech bubble. */
	bubbles: Partial<Record<Seat, Bubble>> = $state.raw({});
	flash: SeatFlash | null = $state.raw(null);
	/** Winner of the trick that is being swept off the table. */
	trickWinner: Seat | null = $state(null);
	/** The turned-up card while it lies face up in the middle (before it is dealt to Vorhand). */
	turnUpCard: Card | null = $state.raw(null);
	/** An instant win, a missing Ringerl or "Auflegen": the declarer's hand shown to everyone. */
	reveal: Reveal | null = $state.raw(null);
	/** The player, as declarer on turn, may lay down ("Auflegen"); checked in the background. */
	claimable = $state(false);
	/** Keys of the talon cards just taken into the hand, marked as new until the discard. */
	fresh: string[] = $state.raw([]);

	/** The pair the player is about to announce (König or Ober is picked next). */
	announceSuit: Suit | null = $state(null);
	/** Picked discard cards (keys), at most two. */
	discardPick: string[] = $state.raw([]);
	/** Picked contract in the bidding panel. */
	bidPick: ContractId | null = $state(null);
	/** The bidding switch "ohne Talon (+1)". */
	withoutTalon = $state(false);
	/** "Erhöhen …" was tapped: the panel lists the higher contracts. */
	raiseOpen = $state(false);
	raisePick: ContractId | null = $state(null);
	/** Latest line for the screen-reader live region. */
	message = $state('');

	readonly hand = $derived.by(() => orderedHand(this.order, this.view.hand));
	readonly canAct = $derived.by(
		() => !this.busy && this.phase === 'play' && this.view.turn === 'player' && !this.view.result
	);
	readonly decision: Decision | null = $derived.by(() =>
		this.canAct ? playerDecision(this.view) : null
	);
	readonly bidChoices: BidChoice[] = $derived.by(() =>
		this.decision === 'bid' ? bidChoices(this.view) : []
	);
	readonly raiseChoices: ContractId[] = $derived.by(() =>
		this.decision === 'raise' ? raiseChoices(this.view) : []
	);
	readonly announcements: AnnounceOption[] = $derived.by(() =>
		this.decision === 'play' ? announceOptions(this.view) : []
	);
	/** Cards a tap acts on: playable cards in play, pickable cards while discarding. */
	readonly playable: ReadonlySet<string> = $derived.by(() => {
		if (this.decision === 'play') return playableKeys(this.view, this.announceSuit);
		if (this.decision === 'discard') return pickableDiscards(this.view, this.discardPick);
		return keySet([]);
	});
	readonly picked: ReadonlySet<string> = $derived.by(() => keySet(this.discardPick));
	readonly freshKeys: ReadonlySet<string> = $derived.by(() => keySet(this.fresh));

	#settings: () => PracticeSettings;
	#epoch = 0;
	#timers: ReturnType<typeof setTimeout>[] = [];
	#liveToggle = false;
	#bubbleId = 0;
	/** The trump the hand was last fully sorted by (undefined: not sorted yet). */
	#sortedBy: Suit | null | undefined = undefined;

	constructor(match: MatchState, options: DreierGameOptions) {
		this.match = $state.raw(match);
		this.view = $state.raw(viewFor(match.current, 'player'));
		this.#settings = options.settings;
		this.#sortedBy = sortTrump(this.view);
		this.order = arrangeHand(options.handOrder ?? [], this.view.hand, this.#arrangeOptions());
		this.table = this.view.trick.map(({ seat, card }) => ({ seat, card }));
		if (this.view.phase === 'discard' && this.view.takenTalon) {
			this.fresh = this.view.takenTalon.map(cardKey);
		}
		if (options.deal) void this.#deal();
		else {
			if (this.view.phase === 'bidding') this.bubbles = this.#auctionBubbles(this.view);
			if (this.view.phase === 'kontra' && this.view.kontraBy) {
				this.#bubble(this.view.kontraBy, 'Kontra!', 'double');
			}
			this.#afterMove();
		}
	}

	/** Stops timers and pending computer moves, e.g. when leaving the table. */
	dispose(): void {
		this.#epoch++;
		for (const timer of this.#timers) clearTimeout(timer);
		this.#timers = [];
	}

	// Player actions ------------------------------------------------------------------------------

	chooseTrump(suit: Suit): void {
		if (this.decision === 'trump') void this.#perform('player', { type: 'chooseTrump', suit });
	}

	turnUp(): void {
		if (this.decision === 'trump') void this.#perform('player', { type: 'turnUp' });
	}

	redeal(): void {
		if (this.decision === 'trump') void this.#perform('player', { type: 'redeal' });
	}

	/** Picks (or unpicks) a contract in the bidding panel; sets the switch when it is not optional. */
	pickBid(contract: ContractId): void {
		if (this.decision !== 'bid') return;
		if (this.bidPick === contract) {
			this.bidPick = null;
			return;
		}
		const choice = this.bidChoices.find((candidate) => candidate.contract === contract);
		if (!choice) return;
		const need = talonNeed(choice);
		if (need !== 'either') this.withoutTalon = need === 'on';
		this.bidPick = contract;
	}

	setWithoutTalon(on: boolean): void {
		this.withoutTalon = on;
		if (this.bidPick && !bidAction(this.bidChoices, this.bidPick, on)) this.bidPick = null;
	}

	/** Announces the picked contract. */
	bid(): void {
		if (this.decision !== 'bid' || !this.bidPick) return;
		const action = bidAction(this.bidChoices, this.bidPick, this.withoutTalon);
		if (action) void this.#perform('player', action);
	}

	pass(): void {
		if (this.decision === 'bid') void this.#perform('player', { type: 'pass' });
	}

	takeTalon(): void {
		if (this.decision === 'talon') void this.#perform('player', { type: 'takeTalon' });
	}

	skipTalon(): void {
		if (this.decision === 'talon') void this.#perform('player', { type: 'skipTalon' });
	}

	/** Discards the two picked cards. */
	discard(): void {
		if (this.decision !== 'discard') return;
		const action = discardAction(this.view, this.discardPick);
		if (action) void this.#perform('player', action);
	}

	/** "Spielen: <Spiel>": keeps the contract after discarding. */
	keep(): void {
		if (this.decision === 'raise') void this.#perform('player', { type: 'keep' });
	}

	openRaise(): void {
		if (this.decision !== 'raise' || this.raiseChoices.length === 0) return;
		this.raiseOpen = true;
		this.raisePick = null;
	}

	closeRaise(): void {
		this.raiseOpen = false;
		this.raisePick = null;
	}

	pickRaise(contract: ContractId): void {
		if (this.decision !== 'raise' || !this.raiseChoices.includes(contract)) return;
		this.raisePick = this.raisePick === contract ? null : contract;
	}

	raise(): void {
		if (this.decision !== 'raise' || !this.raisePick) return;
		void this.#perform('player', { type: 'raise', contract: this.raisePick });
	}

	kontra(): void {
		if (this.decision === 'kontra') void this.#perform('player', { type: 'kontra' });
	}

	re(): void {
		if (this.decision === 're') void this.#perform('player', { type: 're' });
	}

	noDouble(): void {
		if (this.decision === 'kontra' || this.decision === 're') {
			void this.#perform('player', { type: 'noDouble' });
		}
	}

	/** A tap on a card: plays it, or picks it while discarding. */
	tap(card: Card): void {
		if (this.decision === 'discard') {
			this.discardPick = togglePick(this.view, this.discardPick, cardKey(card));
			return;
		}
		if (this.decision !== 'play') return;
		const action = actionForCard(this.view, card, this.announceSuit);
		if (action) void this.#perform('player', action);
	}

	/** Taps the card at a position in the hand as shown (keys 1–8). */
	tapIndex(index: number): void {
		const card = this.hand[index];
		if (card && this.playable.has(cardKey(card))) this.tap(card);
	}

	toggleAnnounce(suit: Suit): void {
		if (this.decision !== 'play') return;
		this.announceSuit = this.announceSuit === suit ? null : suit;
	}

	/** Key A: the first pair, the next pair on each press, then none. */
	cycleAnnounce(): void {
		if (this.decision !== 'play') return;
		this.announceSuit = nextAnnounceSuit(
			this.announcements.map((option) => option.suit),
			this.announceSuit
		);
	}

	/** "Auflegen": lays the hand down and wins the contract (only when it is certain). */
	claim(): void {
		if (this.decision === 'play' && this.claimable) void this.#perform('player', { type: 'claim' });
	}

	/** Enter: the action of the button marked with the Enter hint ("Weiter" in most phases). */
	primary(): void {
		switch (this.decision) {
			case 'bid':
				if (this.bidPick) this.bid();
				else this.pass();
				break;
			case 'discard':
				this.discard();
				break;
			case 'raise':
				if (!this.raiseOpen) this.keep();
				else this.raise();
				break;
			case 'kontra':
			case 're':
				this.noDouble();
				break;
		}
	}

	/** Escape: drops an announcement, picks or the open raise list. */
	cancel(): void {
		this.announceSuit = null;
		this.discardPick = [];
		this.bidPick = null;
		this.closeRaise();
	}

	/** "Weiter": deals the next game of the Bummal. */
	next(): void {
		if (this.phase !== 'result' || !canStartNextGame(this.match)) return;
		this.match = nextGame(this.match);
		this.#persist();
		void this.#deal();
	}

	resign(): void {
		if (this.match.winners !== null) return;
		this.dispose();
		this.match = resign(this.match);
		this.#persist();
		this.busy = false;
		this.thinking = null;
		this.dealing = false;
		this.flash = null;
		this.claimable = false;
		this.cancel();
		this.phase = 'over';
		this.#say(describeMatchResult(this.match));
	}

	/** Drag to reorder: moves the card at `from` (as shown) to `to`. */
	reorder(from: number, to: number): void {
		this.order = moveInOrder(this.hand.map(cardKey), from, to);
		saveDreierHandOrder(this.order);
	}

	/** Called when "Karten automatisch sortieren" is switched on. */
	sortNow(): void {
		this.order = sortHand(this.view.hand, sortTrump(this.view)).map(cardKey);
		this.#sortedBy = sortTrump(this.view);
		saveDreierHandOrder(this.order);
	}

	// Internals -----------------------------------------------------------------------------------

	#arrangeOptions() {
		return { trump: sortTrump(this.view), autoSort: this.#settings().autoSort };
	}

	/** Places changed cards; sorts the whole hand again when the trump to sort by changed. */
	#arrange(hand: readonly Card[], frame: Pick<SeatView, 'trump' | 'contract' | 'contractTrump'>) {
		const trump = sortTrump(frame);
		const autoSort = this.#settings().autoSort;
		if (autoSort && trump !== this.#sortedBy) {
			this.#sortedBy = trump;
			this.order = sortHand(hand, trump).map(cardKey);
			return;
		}
		this.order = arrangeHand(this.order, hand, { trump, autoSort });
	}

	#persist(): void {
		saveDreierGame(this.match, this.order);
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

	#resetChoices(): void {
		this.announceSuit = null;
		this.bidPick = null;
		this.raiseOpen = false;
		this.raisePick = null;
	}

	#afterMove(): void {
		this.busy = false;
		if (this.match.winners !== null) {
			this.phase = 'over';
			return;
		}
		if (this.match.current.result !== null) {
			this.phase = 'result';
			return;
		}
		this.phase = 'play';
		const turn = this.match.current.turn;
		if (turn === 'franz' || turn === 'resi') void this.#computerTurn(turn);
		else if (turn === 'player') void this.#checkClaim();
	}

	/** Shows "Auflegen" once the background check says the player's contract is certain. */
	async #checkClaim(): Promise<void> {
		const epoch = this.#epoch;
		const state = this.match.current;
		const view = viewFor(state, 'player');
		let claimable: boolean;
		try {
			claimable = await checkDreierClaim(view);
		} catch {
			return;
		}
		if (claimable && epoch === this.#epoch && state === this.match.current) this.claimable = true;
	}

	async #computerTurn(seat: Seat): Promise<void> {
		const epoch = this.#epoch;
		const match = this.match;
		const view = viewFor(match.current, seat);
		this.busy = true;
		this.thinking = seat;
		let action: Action;
		try {
			[action] = await Promise.all([
				// The standing lets `schwer` double "auf Stand" when the declarer would win anyway.
				requestDreierAction(view, match.level, computerSeed(match, seat), {
					remaining: { ...match.remaining },
					mode: match.mode
				}),
				this.#wait(COMPUTER_MOVE_DELAY_MS)
			]);
		} catch {
			action = view.legalActions[0];
		}
		if (epoch !== this.#epoch) return;
		this.thinking = null;
		await this.#perform(seat, action);
	}

	async #perform(seat: Seat, action: Action): Promise<void> {
		const epoch = this.#epoch;
		this.claimable = false;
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
		saveDreierGame(
			outcome.match,
			arrangeHand(this.order, after.hand, { trump: sortTrump(after), autoSort: false })
		);
		this.busy = true;
		this.#resetChoices();
		if (action.type === 'discard') this.discardPick = [];
		try {
			await this.#present(eventsFor(outcome.events, 'player'), after, epoch);
		} catch (error) {
			// Never leave the table stuck half-way through a move.
			console.error(error);
		}
		if (epoch !== this.#epoch) return;
		this.#settle(after);
		this.#persist();
		this.#afterMove();
	}

	/** Shows `after` as it is, without animation. */
	#settle(after: SeatView): void {
		this.flash = null;
		this.turnUpCard = null;
		this.view = after;
		this.#arrange(after.hand, after);
		this.table = after.trick.map(({ seat, card }) => ({ seat, card }));
		if (after.phase !== 'discard') this.fresh = [];
	}

	/** Each seat's latest call of the auction, e.g. after resuming a saved game. */
	#auctionBubbles(view: SeatView): Partial<Record<Seat, Bubble>> {
		const bubbles: Partial<Record<Seat, Bubble>> = {};
		for (const entry of view.auction) {
			const text = entry.contract ? contractLabel(entry.contract, entry.withoutTalon) : 'Weiter';
			bubbles[entry.seat] = { text, tone: entry.contract ? 'call' : 'pass', id: ++this.#bubbleId };
		}
		return bubbles;
	}

	#bubble(seat: Seat, text: string, tone: BubbleTone): void {
		this.bubbles = { ...this.bubbles, [seat]: { text, tone, id: ++this.#bubbleId } };
	}

	/** Steps the display through a move's events, then settles on `after`. */
	async #present(events: GameEvent[], after: SeatView, epoch: number): Promise<void> {
		let frame = this.view;
		const show = (patch: Partial<SeatView>) => {
			frame = { ...frame, ...patch, legalActions: [], turn: null };
			this.view = frame;
		};
		const counts = (seat: Seat, delta: number) => ({
			...frame.handCounts,
			[seat]: Math.max(0, frame.handCounts[seat] + delta)
		});
		const deck = this.match.deck;

		for (const event of events) {
			if (epoch !== this.#epoch) return;
			this.#say(describeDreierEvent(event, deck));
			const call = bubbleFor(event, deck);
			if (call) this.#bubble(call.seat, call.text, call.tone);
			const pause = call?.seat === 'player' ? OWN_CALL_PAUSE_MS : CALL_PAUSE_MS;

			switch (event.type) {
				case 'dealt': {
					for (const packet of event.packets) {
						for (const card of packet.cards) {
							if (epoch !== this.#epoch) return;
							if (packet.seat === 'player' && card) {
								const hand = [...frame.hand, card];
								this.#arrange(hand, frame);
								show({ hand });
							} else {
								show({ handCounts: counts(packet.seat, 1) });
							}
							if (card && this.turnUpCard && sameCard(card, this.turnUpCard)) {
								this.turnUpCard = null;
							}
							show({ stockCount: Math.max(0, frame.stockCount - 1) });
							this.#sound('deal');
							await this.#wait(DEAL_STEP_MS);
						}
					}
					await this.#wait(FLIGHT_MS - DEAL_STEP_MS);
					break;
				}
				case 'talonDealt':
					for (let i = 0; i < event.count; i++) {
						show({
							talonCount: frame.talonCount + 1,
							stockCount: Math.max(0, frame.stockCount - 1)
						});
						this.#sound('deal');
						await this.#wait(DEAL_STEP_MS);
					}
					break;
				case 'trumpNamed':
					show({ trump: event.suit });
					this.#arrange(frame.hand, frame);
					await this.#wait(pause + 200);
					break;
				case 'trumpTurnedUp':
					show({ trump: event.suit, turnedUp: event.card });
					this.turnUpCard = event.card;
					this.#sound('place');
					await this.#wait(1100);
					break;
				case 'redealt':
					show({
						hand: [],
						handCounts: { player: 0, franz: 0, resi: 0 },
						stockCount: 20,
						talonCount: 0
					});
					this.order = [];
					this.#sound('sweep');
					await this.#wait(700);
					this.bubbles = {};
					break;
				case 'bid':
				case 'passed':
				case 'talonSkipped':
				case 'noDouble':
					if (event.type === 'talonSkipped') show({ withoutTalon: true });
					await this.#wait(pause);
					break;
				case 'auctionWon':
				case 'allPassed': {
					const declarer = event.seat;
					const contract: ContractId = event.type === 'allPassed' ? 'normal' : event.contract;
					const withoutTalon = event.type === 'auctionWon' && event.withoutTalon;
					show({
						declarer,
						contract,
						withoutTalon,
						contractTrump: CONTRACTS[contract].trump ? frame.trump : null,
						side: declarer === 'player' ? 'declarer' : 'defenders',
						partner:
							declarer === 'player'
								? null
								: ((['franz', 'resi'] as const).find((seat) => seat !== declarer) ?? null)
					});
					await this.#wait(500);
					break;
				}
				case 'talonTaken':
					if (event.seat === 'player') {
						const taken = event.cards.filter((card): card is Card => card !== null);
						const hand = [...frame.hand, ...taken];
						this.#arrange(hand, frame);
						this.fresh = taken.map(cardKey);
						show({ hand, talonCount: 0, talonTaken: true });
					} else {
						show({
							handCounts: counts(event.seat, event.cards.length),
							talonCount: 0,
							talonTaken: true
						});
					}
					this.#sound('deal');
					await this.#wait(FLIGHT_MS + 150);
					break;
				case 'discarded':
					if (event.seat === 'player') {
						const hand = frame.hand.filter(
							(held) => !event.cards.some((card) => card && sameCard(card, held))
						);
						this.fresh = [];
						const discards = event.cards.filter((card): card is Card => card !== null);
						show({ hand, discardCount: discards.length, discards });
					} else {
						show({
							handCounts: counts(event.seat, -event.cards.length),
							discardCount: event.cards.length
						});
					}
					this.#sound('place');
					await this.#wait(FLIGHT_MS + 100);
					break;
				case 'raised':
					show({
						contract: event.contract,
						contractTrump: CONTRACTS[event.contract].trump ? frame.trump : null
					});
					await this.#wait(pause);
					break;
				case 'kept':
					break;
				case 'contractFixed':
					show({
						contract: event.contract,
						withoutTalon: event.withoutTalon,
						contractTrump: CONTRACTS[event.contract].trump ? frame.trump : null
					});
					this.#arrange(frame.hand, frame);
					await this.#wait(350);
					this.bubbles = {};
					break;
				case 'kontra':
					show({ kontraBy: event.seat, multiplier: event.multiplier });
					await this.#wait(pause + 250);
					break;
				case 're':
					show({ reBy: event.seat, multiplier: event.multiplier });
					await this.#wait(pause + 250);
					break;
				case 'playStarted':
					await this.#wait(300);
					this.bubbles = {};
					show({ phase: 'play', leader: event.leader });
					break;
				case 'instantWin':
				case 'ringerlMissing':
				case 'claimed':
					if (event.type !== 'claimed') this.bubbles = {};
					this.reveal = { seat: event.seat, hand: event.hand };
					this.#sound('sweep');
					await this.#wait(REVEAL_MS);
					break;
				case 'announced': {
					const own = event.seat === 'player';
					const entry = { suit: event.suit, points: event.points, counted: event.counted };
					show({
						announcements: {
							...frame.announcements,
							[event.seat]: [...frame.announcements[event.seat], entry]
						},
						sideScore: own ? after.sideScore : frame.sideScore
					});
					this.flash = { seat: event.seat, suit: event.suit, points: event.points };
					await this.#wait(own ? 420 : ANNOUNCE_FLASH_MS);
					if (!own) this.flash = null;
					break;
				}
				case 'cardPlayed':
					if (event.seat === 'player') {
						show({ hand: frame.hand.filter((card) => !sameCard(card, event.card)) });
					} else {
						show({ handCounts: counts(event.seat, -1) });
					}
					this.flash = null;
					this.table = [...this.table, { seat: event.seat, card: event.card }];
					this.#sound('place');
					await this.#wait(FLIGHT_MS);
					break;
				case 'trickWon':
					await this.#wait(TRICK_HOLD_MS);
					if (epoch !== this.#epoch) return;
					this.trickWinner = event.seat;
					this.table = [];
					show({
						trickCount: after.trickCount,
						trickCounts: after.trickCounts,
						sideTricks: after.sideTricks,
						sideScore: after.sideScore,
						firstTricks: after.firstTricks,
						announcements: after.announcements
					});
					this.#sound('sweep');
					await this.#wait(SWEEP_MS);
					break;
				case 'announcementsCounted':
					break;
				case 'gameOver':
					this.flash = null;
					await this.#wait(450);
					break;
			}
		}
	}

	/** Deals the current game: 3 cards each, starting with Vorhand, then Vorhand chooses trump. */
	async #deal(): Promise<void> {
		const epoch = this.#epoch;
		const target = viewFor(this.match.current, 'player');
		this.table = [];
		this.flash = null;
		this.trickWinner = null;
		this.reveal = null;
		this.claimable = false;
		this.turnUpCard = null;
		this.bubbles = {};
		this.fresh = [];
		this.discardPick = [];
		this.withoutTalon = false;
		this.#resetChoices();
		this.phase = 'play';
		this.#sortedBy = undefined;

		if (prefersReducedMotion()) {
			this.view = target;
			this.order = [];
			this.#arrange(target.hand, target);
			this.#say(describeDreierEvent(openingEvents(this.match.current)[0], this.match.deck));
			this.#persist();
			this.#afterMove();
			return;
		}

		this.busy = true;
		this.dealing = true;
		// Save at once, so a reload during the deal resumes this game rather than an older one.
		this.order = sortHand(target.hand, null).map(cardKey);
		this.#persist();
		this.order = [];
		this.view = {
			...target,
			hand: [],
			handCounts: { player: 0, franz: 0, resi: 0 },
			stockCount: 20,
			talonCount: 0,
			legalActions: [],
			turn: null
		};
		await this.#wait(260);
		if (epoch !== this.#epoch) return;
		try {
			await this.#present(eventsFor(openingEvents(this.match.current), 'player'), target, epoch);
		} catch (error) {
			console.error(error);
		}
		if (epoch !== this.#epoch) return;
		this.dealing = false;
		this.#settle(target);
		this.#persist();
		this.#afterMove();
	}
}
