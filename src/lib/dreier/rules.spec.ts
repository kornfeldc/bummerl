import { describe, expect, it } from 'vitest';
import {
	announcementPoints,
	BID_CONTRACTS,
	bidBeats,
	canAnnounceWith,
	compareBids,
	CONTRACT_IDS,
	CONTRACTS,
	contractTrump,
	fullSuitOf,
	hasFullSuit,
	isInstantWinHand,
	legalFollowCards,
	mayBid,
	nextSeat,
	roleOf,
	rolesFor,
	SEATS,
	seatsFrom,
	trickWinner,
	type Bid,
	type CardOrder,
	type PlayedCard,
	type Seat
} from './rules';
import { card, cards, keys } from './test-utils';
import type { Suit } from '$lib/schnapsen/cards';

describe('seats and roles', () => {
	it('play runs clockwise player → franz → resi → player', () => {
		expect(SEATS).toEqual(['player', 'franz', 'resi']);
		expect(nextSeat('player')).toBe('franz');
		expect(nextSeat('franz')).toBe('resi');
		expect(nextSeat('resi')).toBe('player');
		expect(seatsFrom('resi')).toEqual(['resi', 'player', 'franz']);
	});

	it('Vorhand sits after the dealer, Mittelhand next, the dealer is Hinterhand', () => {
		expect(rolesFor('player')).toEqual({
			vorhand: 'franz',
			mittelhand: 'resi',
			hinterhand: 'player'
		});
		expect(rolesFor('resi')).toEqual({
			vorhand: 'player',
			mittelhand: 'franz',
			hinterhand: 'resi'
		});
		for (const dealer of SEATS) {
			const roles = rolesFor(dealer);
			expect(roleOf(dealer, roles.vorhand)).toBe('vorhand');
			expect(roleOf(dealer, roles.mittelhand)).toBe('mittelhand');
			expect(roleOf(dealer, roles.hinterhand)).toBe('hinterhand');
		}
	});
});

describe('contract table', () => {
	it('has the spec values, ordered by value', () => {
		expect(CONTRACT_IDS.map((id) => CONTRACTS[id].value)).toEqual([
			1, 4, 5, 6, 9, 10, 12, 12, 18, 24, 24
		]);
		expect(BID_CONTRACTS).not.toContain('normal');
		expect(BID_CONTRACTS).toHaveLength(10);
		expect(CONTRACTS.assBettler.name).toBe('Ass-Bettler');
		expect(CONTRACTS.zehnerloch.accusative).toBe('das Zehnerloch');
	});

	it('knows who may bid what', () => {
		const vorhandOnly = BID_CONTRACTS.filter((id) => CONTRACTS[id].bidders === 'vorhand');
		const othersOnly = BID_CONTRACTS.filter((id) => CONTRACTS[id].bidders === 'others');
		expect(vorhandOnly).toEqual(['schnapser', 'bauernschnapser', 'herrenschnapser']);
		expect(othersOnly).toEqual(['kontraschnapser', 'kontrabauernschnapser']);
		expect(mayBid('schnapser', 'vorhand')).toBe(true);
		expect(mayBid('schnapser', 'mittelhand')).toBe(false);
		expect(mayBid('kontraschnapser', 'vorhand')).toBe(false);
		expect(mayBid('kontraschnapser', 'hinterhand')).toBe(true);
		expect(mayBid('gang', 'hinterhand')).toBe(true);
		expect(mayBid('normal', 'vorhand')).toBe(false);
	});

	it('marks trump, 20/40, Kontra, lead and goal per contract', () => {
		const noTrump = CONTRACT_IDS.filter((id) => !CONTRACTS[id].trump);
		expect(noTrump).toEqual(['bettler', 'assBettler', 'gang', 'zehnerloch', 'farbenringerl']);
		const withPairs = CONTRACT_IDS.filter((id) => CONTRACTS[id].announcements);
		expect(withPairs).toEqual(['normal', 'schnapser', 'kontraschnapser']);
		const noKontra = CONTRACT_IDS.filter((id) => !CONTRACTS[id].kontra);
		expect(noKontra).toEqual(['farbenringerl', 'kontrabauernschnapser', 'herrenschnapser']);
		const vorhandLeads = CONTRACT_IDS.filter((id) => CONTRACTS[id].lead === 'vorhand');
		expect(vorhandLeads).toEqual([
			'normal',
			'schnapser',
			'bauernschnapser',
			'kontraschnapser',
			'kontrabauernschnapser',
			'herrenschnapser'
		]);
		expect(CONTRACTS.kontraschnapser.goal).toBe('schnapser');
		expect(CONTRACTS.bettler.goal).toBe('noTricks');
		expect(CONTRACTS.herrenschnapser.needsFullSuit).toBe('trump');
		expect(CONTRACTS.farbenringerl.needsFullSuit).toBe('anySuit');
		const fullSuit = CONTRACT_IDS.filter((id) => CONTRACTS[id].needsFullSuit !== null);
		expect(fullSuit).toEqual(['farbenringerl', 'herrenschnapser']);
		for (const id of CONTRACT_IDS) {
			expect(CONTRACTS[id].instantWin).toBe(CONTRACTS[id].needsFullSuit);
		}
	});

	it('ignores the named trump in no-trump contracts', () => {
		expect(contractTrump('gang', 'herz')).toBeNull();
		expect(contractTrump('schnapser', 'herz')).toBe('herz');
	});
});

describe('bid ranking (base value, ohne Talon, seat priority)', () => {
	// Dealer resi: Vorhand player, Mittelhand franz, Hinterhand resi.
	const dealer: Seat = 'resi';
	const b = (seat: Seat, contract: Bid['contract'], withoutTalon = false): Bid => ({
		seat,
		contract,
		withoutTalon
	});

	it('a higher base value always beats a lower one, even ohne Talon', () => {
		expect(bidBeats(b('resi', 'assBettler'), b('player', 'bettler', true), dealer)).toBe(true);
		expect(bidBeats(b('player', 'bettler', true), b('resi', 'assBettler'), dealer)).toBe(false);
	});

	it('with equal base values, ohne Talon beats mit Talon', () => {
		expect(bidBeats(b('resi', 'gang', true), b('player', 'gang'), dealer)).toBe(true);
		expect(compareBids(b('resi', 'gang', true), b('player', 'gang'), dealer)).toBeGreaterThan(0);
	});

	it('then Vorhand beats Mittelhand beats Hinterhand', () => {
		expect(bidBeats(b('player', 'gang'), b('franz', 'gang'), dealer)).toBe(true);
		expect(bidBeats(b('franz', 'gang'), b('resi', 'gang'), dealer)).toBe(true);
		expect(bidBeats(b('franz', 'gang'), b('player', 'gang'), dealer)).toBe(false);
		expect(bidBeats(b('resi', 'gang'), b('resi', 'gang'), dealer)).toBe(false);
	});

	it('ranks the equal-value pairs by seat priority', () => {
		expect(bidBeats(b('player', 'bauernschnapser'), b('franz', 'kontraschnapser'), dealer)).toBe(
			true
		);
		expect(bidBeats(b('franz', 'kontraschnapser'), b('player', 'bauernschnapser'), dealer)).toBe(
			false
		);
		expect(
			bidBeats(b('franz', 'kontraschnapser', true), b('player', 'bauernschnapser'), dealer)
		).toBe(true);
		expect(
			bidBeats(b('player', 'herrenschnapser'), b('resi', 'kontrabauernschnapser'), dealer)
		).toBe(true);
	});

	it('any bid beats no bid', () => {
		expect(bidBeats(b('resi', 'bettler'), null, dealer)).toBe(true);
	});
});

function trickOf(leader: Seat, notation: string): PlayedCard[] {
	let seat = leader;
	return cards(notation).map((c) => {
		const played = { seat, card: c };
		seat = nextSeat(seat);
		return played;
	});
}

describe('trick winner', () => {
	it('the highest card of the led suit wins; other suits never win', () => {
		expect(trickWinner(trickOf('player', 'hK hA h10'), 'eichel', 'standard')).toBe('franz');
		expect(trickWinner(trickOf('player', 'hK sA gA'), 'eichel', 'standard')).toBe('player');
	});

	it('the highest trump wins', () => {
		expect(trickWinner(trickOf('franz', 'hA eU sA'), 'eichel', 'standard')).toBe('resi');
		expect(trickWinner(trickOf('franz', 'hA eU eO'), 'eichel', 'standard')).toBe('player');
	});

	it('without trump, a would-be trump is just another suit', () => {
		expect(trickWinner(trickOf('franz', 'hU eA sA'), null, 'standard')).toBe('franz');
	});

	it('Zehnerloch: Zehner > König > Ober > Unter > Ass', () => {
		expect(trickWinner(trickOf('player', 'hA hU hO'), null, 'zehnerloch')).toBe('resi');
		expect(trickWinner(trickOf('player', 'hK h10 hA'), null, 'zehnerloch')).toBe('franz');
		expect(trickWinner(trickOf('player', 'hU hA sA'), null, 'zehnerloch')).toBe('player');
	});
});

describe('follow rules', () => {
	const follow = (
		hand: string,
		trick: string,
		trump: Suit | null = 'eichel',
		order: CardOrder = 'standard'
	) => keys(legalFollowCards(cards(hand), cards(trick), trump, order));

	it('any card on lead', () => {
		expect(follow('hA sU eK', '')).toEqual(keys(cards('hA sU eK')));
	});

	it('must follow suit and beat the winning card if possible', () => {
		expect(follow('hA hO sA eU', 'hK')).toEqual(keys(cards('hA')));
		expect(follow('hA hO sA eU', 'hU hK')).toEqual(keys(cards('hA')));
	});

	it('must follow suit with any card when it cannot beat', () => {
		expect(follow('hO hU sA eU', 'hK')).toEqual(keys(cards('hO hU')));
		expect(follow('hO hU sA', 'hK hA')).toEqual(keys(cards('hO hU')));
	});

	it('any card of the led suit when the trick is already trumped', () => {
		expect(follow('hA hO sA eA', 'hK eU')).toEqual(keys(cards('hA hO')));
	});

	it('must trump when void, overtrump when the trick is trumped', () => {
		expect(follow('sA eU eO g10', 'hK')).toEqual(keys(cards('eU eO')));
		expect(follow('sA eU eA g10', 'hK eO')).toEqual(keys(cards('eA')));
	});

	it('any trump when it cannot overtrump', () => {
		expect(follow('sA eU eO g10', 'hK eA')).toEqual(keys(cards('eU eO')));
	});

	it('a trump lead must be beaten with a higher trump if possible', () => {
		expect(follow('eA eU hA', 'eK')).toEqual(keys(cards('eA')));
		expect(follow('eO eU hA', 'eK')).toEqual(keys(cards('eO eU')));
	});

	it('any card without the suit and without trumps', () => {
		expect(follow('sA s10 gK', 'hK')).toEqual(keys(cards('sA s10 gK')));
	});

	it('no duty to trump in no-trump contracts', () => {
		expect(follow('sA eU eO g10', 'hK', null)).toEqual(keys(cards('sA eU eO g10')));
	});

	it('the beat duty follows the Zehnerloch order', () => {
		// Ass is the lowest: it cannot beat a König, the Zehner can.
		expect(follow('hA h10 hU', 'hK', null, 'zehnerloch')).toEqual(keys(cards('h10')));
		expect(follow('hA hU', 'hO', null, 'zehnerloch')).toEqual(keys(cards('hA hU')));
		expect(follow('hO hU', 'hA', null, 'zehnerloch')).toEqual(keys(cards('hO hU')));
	});
});

describe('20/40 and instant win helpers', () => {
	it('announces only with König or Ober of a pair, 40 in trump', () => {
		const hand = cards('hK hO sK eA');
		expect(canAnnounceWith(hand, card('hK'))).toBe(true);
		expect(canAnnounceWith(hand, card('hO'))).toBe(true);
		expect(canAnnounceWith(hand, card('sK'))).toBe(false);
		expect(canAnnounceWith(hand, card('eA'))).toBe(false);
		expect(announcementPoints('herz', 'herz')).toBe(40);
		expect(announcementPoints('herz', 'eichel')).toBe(20);
	});

	it('finds all five cards of a suit, of any suit or of trump', () => {
		const herz = cards('hA h10 hK hO hU s10');
		expect(fullSuitOf(herz, 'anySuit', 'eichel')).toBe('herz');
		expect(hasFullSuit(herz, 'anySuit', 'eichel')).toBe(true);
		expect(hasFullSuit(herz, 'trump', 'eichel')).toBe(false);
		expect(hasFullSuit(herz, 'trump', 'herz')).toBe(true);
		expect(hasFullSuit(cards('hA h10 hK hO sA s10'), 'anySuit', 'herz')).toBe(false);
		expect(hasFullSuit(cards('hA h10 hK hO sA s10'), null, 'herz')).toBe(true);
		expect(fullSuitOf(herz, null, 'herz')).toBeNull();
		// Eight cards after taking the talon still count.
		expect(hasFullSuit(cards('gA g10 gK gO gU eA eO eU'), 'anySuit', 'herz')).toBe(true);
	});

	it('needs all five cards of a suit and an Ass of another suit', () => {
		const ringerl = cards('gA g10 gK gO gU sA');
		expect(isInstantWinHand(ringerl, 'anySuit', 'herz')).toBe(true);
		expect(isInstantWinHand(ringerl, 'trump', 'herz')).toBe(false);
		expect(isInstantWinHand(ringerl, 'trump', 'gruen')).toBe(true);
		expect(isInstantWinHand(cards('gA g10 gK gO gU s10'), 'anySuit', 'herz')).toBe(false);
		expect(isInstantWinHand(cards('gA g10 gK gO sA hA'), 'anySuit', 'herz')).toBe(false);
		expect(isInstantWinHand(ringerl, null, 'gruen')).toBe(false);
	});
});
