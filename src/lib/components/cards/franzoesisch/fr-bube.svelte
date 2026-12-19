<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { useCardArt } from '../context';
	import {
		BLUE,
		BLUE_DEEP,
		BROWN,
		GREEN,
		HAIR_BLOND,
		HAIR_BROWN,
		HAIR_DARK,
		INK,
		RED,
		STEEL,
		WHITE,
		YELLOW
	} from '../palette';
	import Halberd from '../parts/halberd.svelte';
	import Hand from '../parts/hand.svelte';
	import Head from '../parts/head.svelte';

	/** French Bube: young page in a plumed beret, with halberd, sword, lance or axe. */
	let { suit }: { suit: Suit } = $props();

	const art = useCardArt();
	const looks = {
		herz: {
			doublet: RED,
			sleeve: YELLOW,
			cap: BLUE,
			plume: WHITE,
			hair: HAIR_BLOND,
			item: 'halberd'
		},
		schelle: {
			doublet: YELLOW,
			sleeve: BLUE,
			cap: RED,
			plume: GREEN,
			hair: HAIR_BROWN,
			item: 'sword'
		},
		gruen: {
			doublet: BLUE,
			sleeve: RED,
			cap: GREEN,
			plume: YELLOW,
			hair: HAIR_DARK,
			item: 'lance'
		},
		eichel: {
			doublet: GREEN,
			sleeve: YELLOW,
			cap: RED,
			plume: WHITE,
			hair: HAIR_BROWN,
			item: 'axe'
		}
	} as const;
	const look = $derived(looks[suit]);
</script>

<g transform="matrix(1.14 0 0 0.94 -17.5 12)">
	<!-- doublet -->
	<path
		d="M108 96c-12 4-22 8-28 16l-2 22c2 16 6 30 8 44l-2 26h82l-2-26c2-14 6-28 8-44l-2-22c-6-8-16-12-28-16Z"
		fill={look.doublet}
		stroke={INK}
		stroke-width="1.1"
	/>
	<path
		d="M150 98c10 4 16 8 20 14l2 22c-2 16-6 30-8 44l2 26h-14c2-36 2-72-2-106Z"
		fill={art.url('hatch')}
		opacity="0.55"
	/>
	<path d="M125 98v80" stroke={INK} stroke-width="0.7" />
	<g fill={look.doublet === YELLOW ? RED : YELLOW} stroke={INK} stroke-width="0.5">
		{#each [112, 124, 136, 148, 160] as by (by)}
			<circle cx="125" cy={by} r="1.9" />
		{/each}
	</g>
	<path
		d="M106 112c6 12 6 28 4 44M144 112c-6 12-6 28-4 44"
		fill="none"
		stroke={look.sleeve}
		stroke-width="3"
	/>
	<path
		d="M106 112c6 12 6 28 4 44M144 112c-6 12-6 28-4 44"
		fill="none"
		stroke={INK}
		stroke-width="0.5"
	/>
	<path
		d="M88 172c22 5 52 5 74 0v9c-22 5-52 5-74 0Z"
		fill={BROWN}
		stroke={INK}
		stroke-width="0.9"
	/>
	<path d="M119 173h12v11h-12Z" fill={YELLOW} stroke={INK} stroke-width="0.8" />
	<path d="M90 184l-2 20M104 185l-1 19M146 185l1 19M160 184l2 20" stroke={INK} stroke-width="0.6" />
	<!-- collar -->
	<path
		d="M108 92c10-5 24-5 34 0 2 4-2 8-8 9-6 1-12 1-18 0-6-1-10-5-8-9Z"
		fill={WHITE}
		stroke={INK}
		stroke-width="0.85"
	/>
	<path d="M113 93l-1 6M119 92v8M125 92v8M131 92v8M137 93l1 6" stroke={INK} stroke-width="0.5" />
	<!-- arm on the viewer's left, hand on the hip -->
	<path
		d="M88 104c-12 2-20 12-22 24-2 10 0 18 4 24 6 8 16 14 26 20l6-12c-8-4-14-10-18-18 0-12 4-22 4-38Z"
		fill={look.sleeve}
		stroke={INK}
		stroke-width="1"
	/>
	<path
		d="M66 128c-2 10 0 18 4 24 6 8 16 14 26 20l2-4c-10-6-20-14-26-24-3-5-4-10-6-16Z"
		fill={art.url('hatch')}
		opacity="0.6"
	/>
	<g stroke={look.doublet} stroke-width="2.4" stroke-linecap="round">
		<path d="M78 110l-2 12M72 128l-1 12M82 146l-5 8" />
	</g>
	<Hand x={102} y={170} pose="rest" rotate={-70} scale={0.98} />
	<!-- the arm with the weapon (viewer's right) -->
	{#if look.item === 'halberd'}
		<Halberd x={176} top={22} bottom={204} />
	{:else if look.item === 'lance'}
		<path d="M176 204V40" stroke={INK} stroke-width="5.6" stroke-linecap="round" />
		<path d="M176 204V40" stroke={BROWN} stroke-width="3.6" stroke-linecap="round" />
		<path
			d="M176 18c6 8 7 18 3 26h-6c-4-8-3-18 3-26Z"
			fill={STEEL}
			stroke={INK}
			stroke-width="0.9"
		/>
		<path d="M170 48c4-2 8-2 12 0l-2 6h-8Z" fill={RED} stroke={INK} stroke-width="0.7" />
		<path
			d="M172 54c-2 6-2 10 0 14M180 54c2 6 2 10 0 14"
			fill="none"
			stroke={RED}
			stroke-width="2"
		/>
	{:else if look.item === 'axe'}
		<path d="M176 204V44" stroke={INK} stroke-width="5.6" stroke-linecap="round" />
		<path d="M176 204V44" stroke={BROWN} stroke-width="3.6" stroke-linecap="round" />
		<path
			d="M178 48c10-6 20-4 26 4-2 8-2 16 0 24-8 6-18 6-26 0Z"
			fill={STEEL}
			stroke={INK}
			stroke-width="0.9"
		/>
		<path d="M174 50c-6-2-10 0-12 4 4 2 8 2 12 0Z" fill={STEEL} stroke={INK} stroke-width="0.8" />
		<path d="M192 54c3 6 3 14 1 20" fill="none" stroke={INK} stroke-width="0.5" />
	{:else}
		<path d="M150 194l46-150 6 2-40 152Z" fill={STEEL} stroke={INK} stroke-width="0.9" />
		<path d="M164 172l34-124" stroke={INK} stroke-width="0.5" />
		<path d="M150 170l26 10" stroke={INK} stroke-width="4.6" stroke-linecap="round" />
		<path d="M150 170l26 10" stroke={YELLOW} stroke-width="2.6" stroke-linecap="round" />
	{/if}
	<path
		d="M164 104c12 2 20 12 22 24 2 10 0 18-4 22-6 4-14 2-18-4-2-10-2-20-6-28Z"
		fill={look.sleeve}
		stroke={INK}
		stroke-width="1"
	/>
	<path
		d="M186 128c2 10 0 18-4 22-3 2-7 2-10 0 6-6 10-14 12-22Z"
		fill={art.url('hatch')}
		opacity="0.6"
	/>
	<g stroke={look.doublet} stroke-width="2.4" stroke-linecap="round">
		<path d="M172 110l2 12M180 128l1 12" />
	</g>
	<path
		d="M186 144c0 8-6 12-12 10l-8-4 2-10 10-1c4 1 8 3 8 5Z"
		fill={look.sleeve}
		stroke={INK}
		stroke-width="1"
	/>
	{#if look.item === 'sword'}
		<Hand x={170} y={172} pose="grip" rotate={-70} scale={0.98} />
	{:else}
		<Hand x={176} y={146} pose="grip" rotate={180} scale={0.98} />
	{/if}
</g>
<Head
	x={125}
	y={72}
	scale={1.22}
	hair="curly"
	hairColor={look.hair}
	beard={suit === 'gruen' ? 'moustache' : 'none'}
>
	{#snippet hat()}
		<path
			d="M-21-16c-4-7 7-16 24-16 17 0 28 6 25 14-3 4-13 6-25 6-13 0-22-1-24-4Z"
			fill={look.cap}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M16-30c8 3 12 7 11 12-2 3-6 4-11 5 3-5 3-11 0-17Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<path
			d="M-17-15c8 4 29 4 39-1l.5 3.4c-10 5-32 5-40 .8Z"
			fill={BLUE_DEEP}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-13-25c-10-2-17-7-18-14 5 1 9 3 13 6-2-4-2-7-1-10 5 4 9 10 9 17Z"
			fill={look.plume}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-15-27c-4-2-8-5-11-9M-11-27c-1-3-2-6-1-9"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
	{/snippet}
</Head>
