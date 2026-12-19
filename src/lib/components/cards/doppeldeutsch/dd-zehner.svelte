<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import DoubleHeaded from '../double-headed.svelte';
	import RomanX from '../roman-x.svelte';
	import SuitSign from '../suit-sign.svelte';
	import Sprig from './sprig.svelte';

	let { suit }: { suit: Suit } = $props();

	// Each half repeats all ten signs: two columns of five, stacked like shingles.
	// Hearts and bells stand upright; leaves and acorns lie on their side, tips outward.
	const lying = $derived(suit === 'gruen' || suit === 'eichel');
	const rows = $derived(lying ? [52, 82, 112, 142, 172] : [48, 78, 108, 138, 168]);
	const columns = [
		{ x: 60, turn: -90 },
		{ x: 190, turn: 90 }
	];
</script>

<DoubleHeaded clip="dd-half">
	<Sprig {suit} />
	<RomanX x={125} y={36} />
	{#each columns as column (column.x)}
		{#each rows as y (y)}
			<SuitSign {suit} x={column.x} {y} size={lying ? 60 : 56} rotate={lying ? column.turn : 0} />
		{/each}
	{/each}
</DoubleHeaded>
