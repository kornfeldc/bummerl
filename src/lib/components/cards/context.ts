import { getContext, setContext } from 'svelte';

const KEY = Symbol('playing-card-art');

/** Resolves per-card SVG ids, so several cards on one page never share patterns or clip paths. */
export interface CardArt {
	id: (name: string) => string;
	url: (name: string) => string;
}

export function setCardArt(uid: string): CardArt {
	const art: CardArt = {
		id: (name) => `${uid}-${name}`,
		url: (name) => `url(#${uid}-${name})`
	};
	setContext(KEY, art);
	return art;
}

export function useCardArt(): CardArt {
	const art = getContext<CardArt | undefined>(KEY);
	if (!art) throw new Error('Card art parts must be rendered inside <PlayingCard>.');
	return art;
}
