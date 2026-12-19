import { describe, expect, it } from 'vitest';
import { ALL_CARDS, cardKey, type Card, type Suit } from './cards';
import {
	applyAction,
	cardsInGame,
	IllegalActionError,
	isLegalAction,
	isLegalPlay,
	legalActions,
	newGame,
	playableCards,
	scoreOf,
	type Action,
	type GameState
} from './game';
import { mulberry32, shuffle } from './random';
import { beats, strictFollowCards, trickWinner } from './rules';
import { card, cards, position } from './test-utils';

const keys = (list: readonly Card[]) => list.map(cardKey).sort();

function apply(state: GameState, ...steps: [GameState['leader'], Action][]) {
	let current = state;
	for (const [seat, action] of steps) current = applyAction(current, seat, action).state;
	return current;
}

const playCard = (code: string, announce = false): Action =>
	announce
		? { type: 'play', card: card(code), announce: true }
		: { type: 'play', card: card(code) };

function expectIllegal(state: GameState, seat: GameState['leader'], action: Action, code: string) {
	expect(() => applyAction(state, seat, action)).toThrow(IllegalActionError);
	try {
		applyAction(state, seat, action);
	} catch (error) {
		expect((error as IllegalActionError).code).toBe(code);
	}
}

describe('deal', () => {
	it('deals 3 to forehand, 3 to the dealer, trump up, then 2 + 2; forehand leads', () => {
		const seed = 2024;
		const deck = shuffle(ALL_CARDS, mulberry32(seed));
		const game = newGame({ seed, dealer: 'player' });
		expect(game.forehand).toBe('computer');
		expect(game.hands.computer).toEqual([...deck.slice(0, 3), ...deck.slice(7, 9)]);
		expect(game.hands.player).toEqual([...deck.slice(3, 6), ...deck.slice(9, 11)]);
		expect(game.trumpCard).toEqual(deck[6]);
		expect(game.trump).toBe(deck[6].suit);
		expect(game.talon).toEqual(deck.slice(11));
		expect(game.talon).toHaveLength(9);
		expect(game.turn).toBe('computer');
		expect(game.leader).toBe('computer');
		expect(new Set(cardsInGame(game).map(cardKey)).size).toBe(20);
	});

	it('is deterministic for a seed and differs between seeds', () => {
		expect(newGame({ seed: 5, dealer: 'computer' })).toEqual(
			newGame({ seed: 5, dealer: 'computer' })
		);
		expect(newGame({ seed: 5, dealer: 'computer' }).hands).not.toEqual(
			newGame({ seed: 6, dealer: 'computer' }).hands
		);
	});
});

describe('trick winner', () => {
	it('higher card of the led suit wins, Zehner beats König', () => {
		expect(beats(card('h10'), card('hK'), 'eichel')).toBe(true);
		expect(beats(card('hK'), card('h10'), 'eichel')).toBe(false);
		expect(trickWinner('player', card('sO'), card('sA'), 'herz')).toBe('computer');
		expect(trickWinner('player', card('sA'), card('sO'), 'herz')).toBe('player');
	});

	it('a trump beats any other suit, another suit never wins', () => {
		expect(trickWinner('player', card('sA'), card('hU'), 'herz')).toBe('computer');
		expect(trickWinner('player', card('hU'), card('sA'), 'herz')).toBe('player');
		expect(trickWinner('computer', card('gA'), card('e10'), 'herz')).toBe('computer');
	});
});

/** A position where the player has led `lead` and the computer, holding `hand`, must answer. */
function followPosition(lead: string, hand: string, talon: 'open' | 'closed' | 'exhausted') {
	const trump: Suit = 'eichel';
	const used = new Set([lead, ...hand.split(' ')].map((c) => cardKey(card(c))));
	const free = ALL_CARDS.filter((c) => !used.has(cardKey(c)));
	const trumpCard = free.find((c) => c.suit === trump) as Card;
	const others = free.filter((c) => c !== trumpCard);
	const code = (c: Card) => `${c.suit[0]}${c.rank}`;
	const withTalon = talon !== 'exhausted';
	return position({
		trump,
		leader: 'player',
		lead,
		hands: { computer: hand, player: others.slice(3, 7).map(code).join(' ') },
		talon: withTalon ? others.slice(0, 3).map(code).join(' ') : '',
		trumpCard: withTalon ? code(trumpCard) : null,
		closed: talon === 'closed' ? { by: 'player', opponentHadTrick: true } : null,
		playerTricks: withTalon ? '' : [trumpCard, ...others.slice(0, 3)].map(code).join(' ')
	});
}

describe('legal plays', () => {
	it('allows any card on lead', () => {
		const game = newGame({ seed: 1, dealer: 'player' });
		expect(keys(playableCards(game, 'computer'))).toEqual(keys(game.hands.computer));
		expect(playableCards(game, 'player')).toEqual([]);
	});

	it('allows any card while the talon is open', () => {
		const state = followPosition('hK', 'hA hO sA eU g10', 'open');
		expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('hA hO sA eU g10')));
	});

	for (const mode of ['closed', 'exhausted'] as const) {
		describe(`with the talon ${mode}`, () => {
			it('must follow suit with a higher card if possible', () => {
				const state = followPosition('hK', 'hA hO sA eU g10', mode);
				expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('hA')));
				expect(isLegalPlay(state, 'computer', card('hO'))).toBe(false);
				expectIllegal(state, 'computer', playCard('eU'), 'mustFollow');
			});

			it('must follow suit with a lower card when it cannot beat', () => {
				const state = followPosition('hK', 'hO hU sA eU g10', mode);
				expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('hO hU')));
			});

			it('must trump when it cannot follow suit', () => {
				const state = followPosition('hK', 'sA eU eO g10 gK', mode);
				expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('eU eO')));
			});

			it('may play anything without the suit and without trumps', () => {
				const state = followPosition('hK', 'sA s10 g10 gK gO', mode);
				expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('sA s10 g10 gK gO')));
			});

			it('must beat a trump lead with a higher trump', () => {
				const state = followPosition('eK', 'eA eU hA sA gA', mode);
				expect(keys(playableCards(state, 'computer'))).toEqual(keys(cards('eA')));
			});
		});
	}

	it('strictFollowCards matches the rule order', () => {
		expect(keys(strictFollowCards(cards('hU sA eA'), card('hK'), 'eichel'))).toEqual(
			keys(cards('hU'))
		);
	});

	it('rejects actions out of turn and cards not in hand', () => {
		const game = newGame({ seed: 3, dealer: 'computer' });
		expectIllegal(game, 'computer', playCard(cardCode(game.hands.computer[0])), 'notYourTurn');
		const foreign = game.hands.computer[0];
		expectIllegal(game, 'player', { type: 'play', card: foreign }, 'notInHand');
		expect(isLegalAction(game, 'player', { type: 'play', card: game.hands.player[0] })).toBe(true);
	});
});

function cardCode(c: Card): string {
	return `${c.suit[0]}${c.rank}`;
}

describe('drawing', () => {
	it('the trick winner draws first, then the loser', () => {
		const game = newGame({ seed: 11, dealer: 'computer' });
		const lead = game.hands.player[0];
		const follow = game.hands.computer[0];
		const { state, events } = applyAction(
			applyAction(game, 'player', { type: 'play', card: lead }).state,
			'computer',
			{ type: 'play', card: follow }
		);
		const winner = trickWinner('player', lead, follow, game.trump);
		const loser = winner === 'player' ? 'computer' : 'player';
		expect(state.hands[winner]).toContainEqual(game.talon[0]);
		expect(state.hands[loser]).toContainEqual(game.talon[1]);
		expect(state.talon).toEqual(game.talon.slice(2));
		expect(state.hands.player).toHaveLength(5);
		expect(state.hands.computer).toHaveLength(5);
		expect(state.turn).toBe(winner);
		expect(events.map((e) => e.type)).toEqual(['cardPlayed', 'trickWon', 'cardsDrawn']);
	});

	it('draws the face-up trump card last', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'sU',
			leader: 'player',
			hands: { player: 'hA h10 sA s10 sK', computer: 'gA g10 gK gO eA' },
			playerTricks: 'hO hU sO gU'
		});
		const after = apply(state, ['player', playCard('sA')]);
		const { state: next, events } = applyAction(after, 'computer', playCard('gO'));
		expect(next.hands.player).toContainEqual(card('sU'));
		expect(next.hands.computer).toContainEqual(card('hK'));
		expect(next.trumpCard).toBeNull();
		expect(next.talon).toEqual([]);
		expect(events.at(-1)).toEqual({
			type: 'cardsDrawn',
			draws: [
				{ seat: 'player', card: card('sU'), trumpCard: false },
				{ seat: 'computer', card: card('hK'), trumpCard: true }
			]
		});
	});

	it('emits typed events for each trick', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'sU',
			leader: 'player',
			hands: { player: 'hA h10 sA s10 sK', computer: 'gA g10 gK gO eA' },
			playerTricks: 'hO hU sO gU'
		});
		const { events } = applyAction(
			apply(state, ['player', playCard('sA')]),
			'computer',
			playCard('gO')
		);
		expect(events[0]).toEqual({
			type: 'cardPlayed',
			seat: 'computer',
			card: card('gO'),
			lead: false
		});
		expect(events[1]).toEqual({
			type: 'trickWon',
			seat: 'player',
			trick: { leader: 'player', lead: card('sA'), follow: card('gO') },
			points: 14
		});
	});
});

describe('announcements (20/40)', () => {
	const pairPosition = () =>
		position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK hA h10',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'gU eO hO sK e10' }
		});

	it('offers an announcing lead for König and Ober of a pair', () => {
		const actions = legalActions(pairPosition(), 'player');
		expect(actions).toContainEqual(playCard('gK', true));
		expect(actions).toContainEqual(playCard('gO', true));
		expect(actions).not.toContainEqual(playCard('sO', true));
	});

	it('is pending until the first trick, then counts', () => {
		const { state, events } = applyAction(pairPosition(), 'player', playCard('gK', true));
		expect(events[0]).toEqual({
			type: 'announced',
			seat: 'player',
			suit: 'gruen',
			points: 20,
			card: card('gK'),
			counted: false
		});
		expect(scoreOf(state, 'player')).toMatchObject({ pending: 20, announced: 0, total: 0 });
		expect(state.hands.player).toContainEqual(card('gO'));

		const won = applyAction(state, 'computer', playCard('gU'));
		expect(won.events.map((e) => e.type)).toEqual([
			'cardPlayed',
			'trickWon',
			'announcementsCounted',
			'cardsDrawn'
		]);
		expect(scoreOf(won.state, 'player')).toMatchObject({ pending: 0, announced: 20, total: 26 });
	});

	it('scores 40 for the trump pair', () => {
		const state = position({
			trump: 'gruen',
			trumpCard: 'gA',
			talon: 'eK hA h10',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'gU eO hO sK e10' }
		});
		const { events } = applyAction(state, 'player', playCard('gO', true));
		expect(events[0]).toMatchObject({ type: 'announced', points: 40 });
	});

	it('is only possible on lead and with the pair in hand', () => {
		const state = followPosition('hA', 'sK sO gU eU gO', 'open');
		expectIllegal(state, 'computer', playCard('sK', true), 'notOnLead');
		const lead = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK hA h10',
			leader: 'player',
			hands: { player: 'gK sO sU gU eU', computer: 'gO eO hO sK e10' }
		});
		expectIllegal(lead, 'player', playCard('gK', true), 'noPair');
	});

	it('ends the game at once when it reaches 66 with a trick in hand', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'hU eO gU sK hO' },
			playerTricks: 'hA h10 sA s10 gA g10'
		});
		const { state: next, events } = applyAction(state, 'player', playCard('gO', true));
		expect(events.map((e) => e.type)).toEqual(['announced', 'gameOver']);
		expect(next.result).toMatchObject({
			winner: 'player',
			reason: 'reached66',
			byAnnouncement: true,
			gamePoints: 2,
			points: { player: 83, computer: 21 }
		});
		expect(next.hands.player).toContainEqual(card('gO'));
		expect(next.lead).toBeNull();
		expect(next.turn).toBeNull();
		expectIllegal(next, 'player', playCard('sU'), 'gameOver');
	});

	it('does not end the game while the announcement is pending', () => {
		const state = position({
			trump: 'gruen',
			trumpCard: 'gA',
			talon: 'eK hA h10',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'gU eO hO sK e10' }
		});
		const next = apply(state, ['player', playCard('gK', true)]);
		expect(next.result).toBeNull();
	});

	it('is allowed after the talon is closed', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eK hA h10',
			leader: 'player',
			hands: { player: 'gK gO sU sO eU', computer: 'gU eO hO sK e10' },
			closed: { by: 'computer', opponentHadTrick: false }
		});
		expect(legalActions(state, 'player')).toContainEqual(playCard('gK', true));
	});
});

describe('exchanging the trump card (Atout tauschen)', () => {
	const onLead = (talon: string, closed: GameState['closed'] = null) =>
		position({
			trump: 'herz',
			trumpCard: 'hK',
			talon,
			leader: 'player',
			hands: { player: 'hU sA s10 gK gO', computer: 'eA e10 eK sK sO' },
			playerTricks: 'gU eU',
			closed
		});

	it('swaps the trump Unter for the trump card and keeps the turn', () => {
		const { state, events } = applyAction(onLead('eO gA g10'), 'player', { type: 'exchangeTrump' });
		expect(state.trumpCard).toEqual(card('hU'));
		expect(state.hands.player).toContainEqual(card('hK'));
		expect(state.hands.player).not.toContainEqual(card('hU'));
		expect(state.turn).toBe('player');
		expect(events).toEqual([
			{ type: 'trumpExchanged', seat: 'player', unter: card('hU'), took: card('hK') }
		]);
		expect(legalActions(state, 'player')).not.toContainEqual({ type: 'exchangeTrump' });
	});

	it('is allowed with only one face-down card left', () => {
		expect(legalActions(onLead('eO'), 'player')).toContainEqual({ type: 'exchangeTrump' });
	});

	it('is allowed before the first trick', () => {
		for (let seed = 0; seed < 500; seed++) {
			const game = newGame({ seed, dealer: 'computer' });
			if (game.hands.player.some((c) => c.suit === game.trump && c.rank === 'U')) {
				expect(isLegalAction(game, 'player', { type: 'exchangeTrump' })).toBe(true);
				return;
			}
		}
		throw new Error('no deal with the trump Unter in forehand');
	});

	it('is not allowed after closing, when following, without the Unter, or once the trump card is drawn', () => {
		expectIllegal(
			onLead('eO gA g10', { by: 'player', opponentHadTrick: true }),
			'player',
			{ type: 'exchangeTrump' },
			'cannotExchange'
		);
		const following = followPosition('sA', 'eU eO hA gA gK', 'open');
		expect(following.trump).toBe('eichel');
		expectIllegal(following, 'computer', { type: 'exchangeTrump' }, 'cannotExchange');
		const noUnter = position({
			trump: 'herz',
			trumpCard: 'hK',
			talon: 'eO gA g10',
			leader: 'computer',
			hands: { player: 'hU sA s10 gK gO', computer: 'eA e10 eK sK sO' },
			playerTricks: 'gU eU'
		});
		expectIllegal(noUnter, 'computer', { type: 'exchangeTrump' }, 'cannotExchange');
		const drawn = position({
			trump: 'herz',
			leader: 'player',
			hands: { player: 'hU sA s10 gK gO', computer: 'eA e10 eK sK sO' },
			playerTricks: 'gU eU'
		});
		expectIllegal(drawn, 'player', { type: 'exchangeTrump' }, 'cannotExchange');
	});

	it('allows swapping, closing and leading in the same turn', () => {
		const state = apply(
			onLead('eO gA g10'),
			['player', { type: 'exchangeTrump' }],
			['player', { type: 'close' }],
			['player', playCard('hK')]
		);
		expect(state.closed).toEqual({ by: 'player', opponentHadTrick: true });
		expect(state.lead).toEqual(card('hK'));
		expect(state.turn).toBe('computer');
	});
});

describe('closing the talon (Zudrehen)', () => {
	const onLead = (talon: string) =>
		position({
			trump: 'herz',
			trumpCard: 'hK',
			talon,
			leader: 'player',
			hands: { player: 'hU sA s10 gK gO', computer: 'eA e10 eK sK sO' },
			playerTricks: 'gU eU'
		});

	it('needs at least two face-down cards', () => {
		expect(isLegalAction(onLead('eO gA g10'), 'player', { type: 'close' })).toBe(true);
		expectIllegal(onLead('eO'), 'player', { type: 'close' }, 'cannotClose');
	});

	it('is allowed before the first trick and only on lead', () => {
		const game = newGame({ seed: 8, dealer: 'player' });
		expect(legalActions(game, 'computer')).toContainEqual({ type: 'close' });
		const led = apply(game, ['computer', { type: 'play', card: game.hands.computer[0] }]);
		expectIllegal(led, 'player', { type: 'close' }, 'cannotClose');
	});

	it('records whether the opponent had a trick and stops drawing', () => {
		const { state, events } = applyAction(onLead('eO gA g10'), 'player', { type: 'close' });
		expect(events).toEqual([{ type: 'talonClosed', seat: 'player', opponentHadTrick: true }]);
		expectIllegal(state, 'player', { type: 'close' }, 'cannotClose');
		const after = apply(state, ['player', playCard('sA')], ['computer', playCard('sK')]);
		expect(after.talon).toHaveLength(3);
		expect(after.hands.player).toHaveLength(4);
		expect(after.trumpCard).toEqual(card('hK'));
	});

	it('scores the opponent of the closer normally when the closer reaches 66', () => {
		const state = position({
			trump: 'herz',
			trumpCard: 'hU',
			talon: 'gU gO eU',
			leader: 'player',
			hands: { player: 'hA h10 sA eA eK', computer: 'hO sU sO gK e10' },
			playerTricks: 'g10 gA s10 sK',
			closed: { by: 'player', opponentHadTrick: true }
		});
		expect(keys(playableCards(apply(state, ['player', playCard('hA')]), 'computer'))).toEqual(
			keys(cards('hO'))
		);
		const end = apply(
			state,
			['player', playCard('hA')],
			['computer', playCard('hO')],
			['player', playCard('h10')],
			['computer', playCard('sU')],
			['player', playCard('sA')],
			['computer', playCard('sO')]
		);
		expect(end.result).toMatchObject({
			winner: 'player',
			reason: 'reached66',
			closedBy: 'player',
			gamePoints: 2,
			points: { player: 75, computer: 7 }
		});
	});

	const failing = (opponentHadTrick: boolean) =>
		apply(
			position({
				trump: 'herz',
				trumpCard: 'h10',
				talon: 'hA sA gA',
				leader: 'player',
				hands: { player: 'eA hU', computer: 'gU eU' },
				playerTricks: 'hK hO sK sO',
				closed: { by: 'player', opponentHadTrick }
			}),
			['player', playCard('eA')],
			['computer', playCard('eU')],
			['player', playCard('hU')],
			['computer', playCard('gU')]
		);

	it('gives the opponent 2 points when the closer misses 66, even with the last trick', () => {
		expect(failing(true).result).toMatchObject({
			winner: 'computer',
			reason: 'closerFailed',
			gamePoints: 2,
			points: { player: 31, computer: 46 }
		});
	});

	it('gives the opponent 3 points if it had no trick when the talon was closed', () => {
		expect(failing(false).result).toMatchObject({
			winner: 'computer',
			reason: 'closerFailed',
			gamePoints: 3
		});
	});

	const defending = (opponentHadTrick: boolean) =>
		apply(
			position({
				trump: 'herz',
				trumpCard: 'hK',
				talon: 'gK gO eO',
				leader: 'player',
				hands: { player: 'hA sA', computer: 'hU s10' },
				playerTricks: 'gA g10 eA eU',
				closed: { by: 'computer', opponentHadTrick }
			}),
			['player', playCard('hA')],
			['computer', playCard('hU')],
			['player', playCard('sA')],
			['computer', playCard('s10')]
		);

	it('gives the opponent the closing penalty when it reaches 66 first (rule decision 1)', () => {
		// The closer has 38 Augen, so normal scoring would give only 1 point.
		expect(defending(true).result).toMatchObject({
			winner: 'player',
			reason: 'defenderReached66',
			closedBy: 'computer',
			gamePoints: 2,
			points: { player: 68, computer: 38 }
		});
		expect(defending(false).result).toMatchObject({ gamePoints: 3 });
	});
});

describe('end of the game and game points', () => {
	it('gives the last trick 1 point when nobody reached 66 (rule decision 4)', () => {
		const end = apply(
			position({
				trump: 'herz',
				leader: 'player',
				hands: { player: 'sA', computer: 'sU' },
				playerTricks: 'hA h10 gA g10 eK eU'
			}),
			['player', playCard('sA')],
			['computer', playCard('sU')]
		);
		expect(end.result).toMatchObject({
			winner: 'player',
			reason: 'lastTrick',
			gamePoints: 1,
			points: { player: 61, computer: 59 }
		});
	});

	it('scores 1 point when the loser has 33 or more', () => {
		const end = apply(
			position({
				trump: 'herz',
				leader: 'player',
				hands: { player: 'hA sU', computer: 'hU eU' },
				playerTricks: 'sA s10 gA g10 eK eO hK hO'
			}),
			['player', playCard('hA')],
			['computer', playCard('hU')]
		);
		expect(end.result).toMatchObject({ winner: 'player', reason: 'reached66', gamePoints: 1 });
		expect(end.result?.points.computer).toBe(47);
	});

	it('scores 2 points when the loser has fewer than 33 (Schneider)', () => {
		const end = apply(
			position({
				trump: 'herz',
				trumpCard: 'hK',
				talon: 'eK',
				leader: 'player',
				hands: { player: 'hA sU sO gU gO', computer: 'hU eU eO gK sK' },
				playerTricks: 'sA s10 g10 gA eA e10'
			}),
			['player', playCard('hA')],
			['computer', playCard('eU')]
		);
		expect(end.result).toMatchObject({ winner: 'player', gamePoints: 2, points: { computer: 13 } });
	});

	it('scores 3 points when the loser has no trick, ignoring its pending announcements (rule decision 2)', () => {
		const end = apply(
			position({
				trump: 'herz',
				trumpCard: 'hK',
				talon: 'sK eK gA',
				leader: 'player',
				hands: { player: 'hA sU sO gU gO', computer: 'hU eU eO e10 gK' },
				rest: 'player',
				announcements: { computer: [{ suit: 'gruen', points: 20 }] }
			}),
			['player', playCard('hA')],
			['computer', playCard('eU')]
		);
		expect(end.result).toMatchObject({
			winner: 'player',
			reason: 'reached66',
			gamePoints: 3,
			points: { player: 68, computer: 0 },
			tricks: { computer: 0 }
		});
	});
});

describe('immutability', () => {
	it('never mutates the input state', () => {
		const game = newGame({ seed: 77, dealer: 'computer' });
		const snapshot = JSON.stringify(game);
		const next = applyAction(game, 'player', legalActions(game, 'player')[0]).state;
		expect(JSON.stringify(game)).toBe(snapshot);
		expect(next).not.toBe(game);
		expect(next.moves).toBe(1);
	});
});
