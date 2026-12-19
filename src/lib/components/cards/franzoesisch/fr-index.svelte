<script lang="ts">
	import type { Card } from '$lib/schnapsen/cards';
	import FrenchPip from '../french-pip.svelte';
	import { FRENCH_BLACK, FRENCH_RED, SERIF } from '../palette';

	/** Corner index: rank letter with a small pip underneath. */
	let { card }: { card: Card } = $props();

	const letters = { A: 'A', '10': '10', K: 'K', O: 'D', U: 'B' };
	const fill = $derived(
		card.suit === 'herz' || card.suit === 'schelle' ? FRENCH_RED : FRENCH_BLACK
	);
</script>

<text
	x="21.5"
	y="41"
	text-anchor="middle"
	font-family={SERIF}
	font-size={card.rank === '10' ? 23 : 27}
	font-weight="700"
	letter-spacing={card.rank === '10' ? -2 : 0}
	{fill}>{letters[card.rank]}</text
>
<FrenchPip suit={card.suit} x={21.5} y={57} size={19} />
