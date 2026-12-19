<script lang="ts">
	import type { Card } from '$lib/schnapsen/cards';
	import { DD_FRAME } from '../geometry';
	import { INK } from '../palette';
	import DdDaus from './dd-daus.svelte';
	import DdFigure from './dd-figure.svelte';
	import DdKoenig from './dd-koenig.svelte';
	import DdZehner from './dd-zehner.svelte';

	let { card }: { card: Card } = $props();
</script>

{#if card.rank === 'A'}
	<DdDaus suit={card.suit} />
{:else if card.rank === '10'}
	<DdZehner suit={card.suit} />
{:else if card.rank === 'K'}
	<DdKoenig suit={card.suit} />
{:else}
	<DdFigure suit={card.suit} rank={card.rank} />
{/if}
<rect
	x={DD_FRAME.x}
	y={DD_FRAME.y}
	width={DD_FRAME.width}
	height={DD_FRAME.height}
	rx={DD_FRAME.radius}
	fill="none"
	stroke={INK}
	stroke-width="1.1"
/>
<line
	x1={DD_FRAME.x}
	y1="200"
	x2={DD_FRAME.x + DD_FRAME.width}
	y2="200"
	stroke={INK}
	stroke-width="0.9"
/>
