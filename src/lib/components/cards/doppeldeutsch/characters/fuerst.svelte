<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE,
		BLUE_DEEP,
		BROWN_DEEP,
		HAIR_GREY,
		INK,
		RED,
		RED_DEEP,
		YELLOW
	} from '../../palette';

	// Grün-Unter: Walter Fürst, the old man of Uri, hands folded over his long beard.
	const art = useCardArt();
	const FUR_BROWN = '#a8743f';
</script>

<!-- long coat -->
<path
	d="M112 94c-16 4-28 10-34 18-4 24-6 54-4 88h112c2-34 0-64-4-88-6-8-18-14-34-18Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M158 98c12 4 20 8 24 14 4 24 6 54 4 88h-18c2-36 0-70-10-102Z"
	fill={BLUE_DEEP}
	opacity="0.4"
/>
<path
	d="M158 98c12 4 20 8 24 14 4 24 6 54 4 88h-18c2-36 0-70-10-102Z"
	fill={art.url('hatch')}
	opacity="0.55"
/>
<!-- doublet with embroidered lozenges -->
<path
	d="M110 100h42c4 32 4 66 2 100h-46c-2-34-2-68 2-100Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
{#each [128, 148, 168, 188] as ly (ly)}
	<path d="M131 {ly - 7}l5 7-5 7-5-7Z" fill={YELLOW} stroke={INK} stroke-width="0.7" />
	<path d="M131 {ly - 2.4}l1.8 2.4-1.8 2.4-1.8-2.4Z" fill={RED_DEEP} />
{/each}
<path d="M142 100h10c4 32 4 66 2 100h-10c2-34 2-66-2-100Z" fill={art.url('hatch')} opacity="0.5" />
<!-- fur lapels -->
<path
	d="M112 96c-8 20-10 54-8 104h12c-2-46 0-76 6-100Z"
	fill={FUR_BROWN}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M150 96c8 20 10 54 8 104h-12c2-46 0-76-6-100Z"
	fill={FUR_BROWN}
	stroke={INK}
	stroke-width="1"
/>
<g fill="none" stroke={INK} stroke-width="0.55" stroke-linecap="round">
	<path
		d="M108 116c2 3 1 7-1 9M107 140c2 3 1 7-1 9M107 164c2 3 1 7-1 9M154 116c-2 3-1 7 1 9M155 140c-2 3-1 7 1 9M155 164c-2 3-1 7 1 9"
	/>
</g>
<path
	d="M104 178c18 4 36 4 54 0v8c-18 4-36 4-54 0Z"
	fill={BROWN_DEEP}
	stroke={INK}
	stroke-width="0.9"
/>
<!-- sleeves folding in to the clasped hands -->
<path
	d="M88 106c-12 4-16 16-16 32 0 14 4 26 12 34 10 6 26 6 36 2l-2-14c-10 2-20 0-26-6-2-14 0-32-4-48Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M72 138c0 14 4 26 12 34 10 6 26 6 36 2v-4c-12 4-24 2-34-4-8-8-12-18-14-28Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M76 126c6 2 12 2 16-1M74 146c6 2 12 1 16-2M88 166c6 2 14 2 20 0"
	fill="none"
	stroke={INK}
	stroke-width="0.55"
/>
<path
	d="M108 158c6-2 12 0 14 4l-2 14c-6 2-12 0-14-4Z"
	fill={FUR_BROWN}
	stroke={INK}
	stroke-width="0.9"
/>
<path
	d="M174 106c12 4 16 16 16 32 0 14-4 26-12 34-10 6-26 6-36 2l2-14c10 2 20 0 26-6 2-14 0-32 4-48Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M190 138c0 14-4 26-12 34-10 6-26 6-36 2v-4c12 4 24 2 34-4 8-8 12-18 14-28Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M186 126c-6 2-12 2-16-1M188 146c-6 2-12 1-16-2"
	fill="none"
	stroke={INK}
	stroke-width="0.55"
/>
<path
	d="M154 158c-6-2-12 0-14 4l2 14c6 2 12 0 14-4Z"
	fill={FUR_BROWN}
	stroke={INK}
	stroke-width="0.9"
/>
<Hand x={140} y={164} pose="rest" rotate={-64} scale={1.04} />
<Hand x={122} y={168} pose="rest" rotate={70} scale={1.04} flip />
<Head
	x={130}
	y={58}
	scale={1.22}
	hair="short"
	hairColor={HAIR_GREY}
	beard="long"
	beardColor={HAIR_GREY}
	old
>
	{#snippet hat()}
		<path
			d="M-15-17c-2-12 7-18 19-18 12 0 19 6 17 18Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M10-34c7 3 12 8 11 17h-9c1-6 0-12-2-17Z" fill={art.url('hatch')} opacity="0.55" />
		<path
			d="M-2-35c-2 5-3 11-2 17M7-35c1 6 1 12 0 17"
			fill="none"
			stroke={INK}
			stroke-width="0.5"
		/>
		<path
			d="M-19-19c10-5 32-5 44 0 1 3 1 6 0 9-12 4-34 4-44 0-1-3-1-6 0-9Z"
			fill={FUR_BROWN}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-15-17c1 2 1 4 0 6M-9-18c1 2 1 4 0 6M-3-18c1 2 1 4 0 6M3-18c1 2 1 4 0 6M9-18c1 2 1 4 0 6M15-18c1 2 1 4 0 6M21-17c1 2 1 4 0 6"
			fill="none"
			stroke={INK}
			stroke-width="0.5"
		/>
	{/snippet}
</Head>
