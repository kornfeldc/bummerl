<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { useCardArt } from '../context';
	import {
		BLUE,
		BROWN,
		FUR,
		GREEN,
		HAIR_BLOND,
		HAIR_BROWN,
		HAIR_DARK,
		HAIR_GREY,
		INK,
		RED,
		RED_DEEP,
		STEEL,
		YELLOW,
		YELLOW_DEEP
	} from '../palette';
	import Crown from '../parts/crown.svelte';
	import Hand from '../parts/hand.svelte';
	import Head from '../parts/head.svelte';

	/** French König: crowned, ermine-caped, with sceptre, axe or sword. */
	let { suit }: { suit: Suit } = $props();

	const art = useCardArt();
	const looks = {
		herz: {
			robe: RED,
			panel: YELLOW,
			mantle: BLUE,
			hair: HAIR_BROWN,
			beard: 'full',
			item: 'sceptre'
		},
		schelle: {
			robe: BLUE,
			panel: RED,
			mantle: YELLOW,
			hair: HAIR_BLOND,
			beard: 'short',
			item: 'axe'
		},
		gruen: {
			robe: GREEN,
			panel: YELLOW,
			mantle: RED,
			hair: HAIR_DARK,
			beard: 'pointed',
			item: 'sword'
		},
		eichel: { robe: YELLOW, panel: BLUE, mantle: RED, hair: HAIR_GREY, beard: 'long', item: 'orb' }
	} as const;
	const look = $derived(looks[suit]);
</script>

<g transform="matrix(1.14 0 0 0.94 -17.5 12)">
	<!-- mantle -->
	<path
		d="M104 96c-14 4-26 10-32 20-6 26-8 54-8 88h122c0-34-2-62-8-88-6-10-18-16-32-20Z"
		fill={look.mantle}
		stroke={INK}
		stroke-width="1.1"
	/>
	<path
		d="M166 108c6 4 10 6 12 8 6 26 8 54 8 88h-14c0-36-2-66-6-96Z"
		fill={art.url('hatch')}
		opacity="0.55"
	/>
	<!-- robe and brocade panel -->
	<path
		d="M96 118c10-6 48-6 58 0 4 28 6 56 6 86H90c0-30 2-58 6-86Z"
		fill={look.robe}
		stroke={INK}
		stroke-width="1"
	/>
	<path
		d="M110 112h30c4 30 6 60 6 92h-42c0-32 2-62 6-92Z"
		fill={look.panel}
		stroke={INK}
		stroke-width="1"
	/>
	<g fill={look.robe === YELLOW ? RED : YELLOW} stroke={INK} stroke-width="0.4">
		{#each [124, 142, 160, 178, 196] as py (py)}
			{#each [116, 125, 134] as px (px)}
				<path d="M{px} {py - 3}l2.4 3-2.4 3-2.4-3Z" />
			{/each}
		{/each}
	</g>
	<path d="M132 112c4 30 6 60 8 92h6c0-32-2-62-6-92Z" fill={art.url('hatch')} opacity="0.5" />
	<!-- ermine collar and borders -->
	<g stroke={INK} stroke-width="0.95">
		<path d="M96 122c-6 26-8 52-8 82h8c0-30 2-56 8-80Z" fill={FUR} />
		<path d="M154 122c6 26 8 52 8 82h-8c0-30-2-56-8-80Z" fill={FUR} />
		<path
			d="M78 110c14-12 30-18 47-18s33 6 47 18c-4 8-10 12-16 14-8-10-20-16-31-16s-23 6-31 16c-6-2-12-6-16-14Z"
			fill={FUR}
		/>
	</g>
	<path d="M96 122c-6 26-8 52-8 82h8c0-30 2-56 8-80Z" fill={art.url('ermine')} />
	<path d="M154 122c6 26 8 52 8 82h-8c0-30-2-56-8-80Z" fill={art.url('ermine')} />
	<path
		d="M78 110c14-12 30-18 47-18s33 6 47 18c-4 8-10 12-16 14-8-10-20-16-31-16s-23 6-31 16c-6-2-12-6-16-14Z"
		fill={art.url('ermine')}
	/>
	<path
		d="M96 116c8 14 18 22 29 22s21-8 29-22"
		fill="none"
		stroke={INK}
		stroke-width="3.4"
		stroke-dasharray="2.6 1.4"
	/>
	<path
		d="M96 116c8 14 18 22 29 22s21-8 29-22"
		fill="none"
		stroke={YELLOW}
		stroke-width="2"
		stroke-dasharray="2.6 1.4"
	/>
	<circle cx="125" cy="140" r="4.4" fill={YELLOW} stroke={INK} stroke-width="0.8" />
	<!-- arm with the attribute (viewer's right) -->
	{#if look.item === 'sceptre'}
		<path d="M172 40v150" stroke={INK} stroke-width="5" stroke-linecap="round" />
		<path d="M172 40v150" stroke={YELLOW} stroke-width="3" stroke-linecap="round" />
		<path d="M166 40c0-8 12-8 12 0l-6 6Z" fill={YELLOW} stroke={INK} stroke-width="0.8" />
		<path
			d="M172 34c-6-4-10-10-8-16 4 2 6 6 8 10 2-4 4-8 8-10 2 6-2 12-8 16Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path d="M172 32V18" stroke={INK} stroke-width="0.8" />
	{:else if look.item === 'axe'}
		<path d="M172 34v160" stroke={INK} stroke-width="5.4" stroke-linecap="round" />
		<path d="M172 34v160" stroke={BROWN} stroke-width="3.4" stroke-linecap="round" />
		<path
			d="M174 40c10-4 22-2 28 6-2 10-2 20 0 30-8 6-20 6-28 2Z"
			fill={STEEL}
			stroke={INK}
			stroke-width="0.9"
		/>
		<path d="M190 48c4 8 4 18 2 26" fill="none" stroke={INK} stroke-width="0.5" />
		<path d="M170 38l-8-8 8 2Z" fill={STEEL} stroke={INK} stroke-width="0.8" />
	{:else if look.item === 'sword'}
		<path d="M168 24l4-10 4 10v126h-8Z" fill={STEEL} stroke={INK} stroke-width="0.9" />
		<path d="M172 20v128" stroke={INK} stroke-width="0.5" />
		<path d="M158 150h28" stroke={INK} stroke-width="5" stroke-linecap="round" />
		<path d="M158 150h28" stroke={YELLOW} stroke-width="3" stroke-linecap="round" />
		<path d="M172 150v30" stroke={INK} stroke-width="5" />
		<path d="M172 150v30" stroke={RED_DEEP} stroke-width="3" />
		<circle cx="172" cy="184" r="4" fill={YELLOW} stroke={INK} stroke-width="0.8" />
	{:else}
		<path d="M172 40v150" stroke={INK} stroke-width="5" stroke-linecap="round" />
		<path d="M172 40v150" stroke={YELLOW} stroke-width="3" stroke-linecap="round" />
		<circle cx="172" cy="36" r="6" fill={YELLOW} stroke={INK} stroke-width="0.9" />
		<path d="M172 30V18M167 23h10" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
	{/if}
	<path
		d="M168 110c12 2 20 12 22 26 1 10-2 18-8 20-6 0-12-4-14-10-2-10-2-20-6-28Z"
		fill={look.robe}
		stroke={INK}
		stroke-width="1"
	/>
	<path
		d="M190 136c1 10-2 18-8 20-3 0-6-1-8-3 8-4 12-10 16-17Z"
		fill={art.url('hatch')}
		opacity="0.6"
	/>
	<path d="M168 150c6 4 14 4 20 0l1 8c-6 4-15 4-21 0Z" fill={FUR} stroke={INK} stroke-width="0.9" />
	<Hand x={172} y={160} pose="grip" rotate={180} scale={0.98} />
	<!-- other arm (viewer's left), on the chest or holding the orb -->
	<path
		d="M82 110c-12 2-20 12-22 26-1 10 2 18 8 22 8 4 18 2 26-2l-2-12c-6 0-12-2-14-6 0-10 2-20 4-28Z"
		fill={look.robe}
		stroke={INK}
		stroke-width="1"
	/>
	<path
		d="M60 136c-1 10 2 18 8 22 8 4 18 2 26-2v-4c-10 2-20 0-26-4-4-4-6-8-8-12Z"
		fill={art.url('hatch')}
		opacity="0.6"
	/>
	<path
		d="M88 146c6-2 12 0 14 4l-2 10c-6 2-12 0-14-4Z"
		fill={FUR}
		stroke={INK}
		stroke-width="0.9"
	/>
	{#if look.item === 'orb'}
		<circle cx="108" cy="146" r="9" fill={YELLOW} stroke={INK} stroke-width="0.9" />
		<path d="M99 146h18M108 137v-6M105 133h6" stroke={INK} stroke-width="1" />
		<path d="M108 155a9 9 0 0 0 8-6" fill="none" stroke={YELLOW_DEEP} stroke-width="2" />
		<Hand x={106} y={160} pose="rest" rotate={-90} scale={0.95} />
	{:else}
		<Hand x={110} y={154} pose="rest" rotate={-70} scale={0.95} />
	{/if}
</g>
<Head
	x={125}
	y={69}
	scale={1.24}
	hair="long"
	hairColor={look.hair}
	beard={look.beard}
	old={suit === 'eichel'}
>
	{#snippet hat()}
		<Crown cap={look.robe === RED ? BLUE : RED} />
	{/snippet}
</Head>
