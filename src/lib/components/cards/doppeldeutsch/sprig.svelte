<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { BROWN, GREEN, INK, RED, YELLOW } from '../palette';

	/** Slender sprig between the two pip columns of a Zehner. */
	let { suit }: { suit: Suit } = $props();

	const leaf = 'M0 0C6-6 18-7.5 27-2.5 18 3.5 7 4.5 0 0Z';
	const pairs = [
		{ y: 172, length: 1.05, angle: -28 },
		{ y: 146, length: 1, angle: -32 },
		{ y: 120, length: 0.92, angle: -36 },
		{ y: 95, length: 0.8, angle: -42 },
		{ y: 74, length: 0.62, angle: -50 }
	];
	const bud = $derived({ herz: RED, schelle: YELLOW, gruen: GREEN, eichel: BROWN }[suit]);
</script>

<path d="M125 199c-2-30 2-70 0-136" fill="none" stroke={INK} stroke-width="2.6" />
<path d="M125 199c-2-30 2-70 0-136" fill="none" stroke={BROWN} stroke-width="1.2" />
{#each pairs as pair (pair.y)}
	{#each [1, -1] as side (side)}
		<g
			transform="translate({125 + side * 0.8} {pair.y}) scale({side *
				pair.length} {pair.length}) rotate({pair.angle})"
		>
			<path d={leaf} fill={GREEN} stroke={INK} stroke-width="0.9" stroke-linejoin="round" />
			<path d="M1 0C9-2 17-3 25-2.4" fill="none" stroke={INK} stroke-width="0.6" />
		</g>
	{/each}
{/each}
<ellipse cx="125" cy="59" rx="3.6" ry="6" fill={bud} stroke={INK} stroke-width="0.9" />
