import type { Suit } from '$lib/schnapsen/cards';

/** Names printed beside the Ober and Unter of the Tell pattern (from Schiller's play). */
export const CHARACTER_NAMES: Record<Suit, { O: string; U: string }> = {
	herz: { O: 'Hermann Geszler.', U: 'Kuoni der Hirt.' },
	schelle: { O: 'Stüssi der Flurschütz.', U: 'Itel Reding.' },
	gruen: { O: 'Ulrich Rudenz.', U: 'Walter Fürst.' },
	eichel: { O: 'Wilhelm Tell.', U: 'Rudolf Harras.' }
};

/** Season shown on each Daus, with the name printed at the top. */
export const SEASONS: Record<Suit, string> = {
	herz: 'Frühling.',
	schelle: 'Sommer.',
	gruen: 'Herbst.',
	eichel: 'Winter.'
};
