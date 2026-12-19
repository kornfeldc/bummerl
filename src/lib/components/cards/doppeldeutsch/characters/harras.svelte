<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BROWN,
		BROWN_DEEP,
		HAIR_DARK,
		INK,
		RED,
		RED_DEEP,
		STEEL,
		STEEL_DEEP,
		WHITE,
		YELLOW
	} from '../../palette';

	// Eichel-Unter: Rudolf der Harras, Geszler's master of the horse, in morion and cuirass.
	const art = useCardArt();
</script>

<!-- cuirass -->
<path
	d="M108 96c-12 4-22 10-26 18-4 20-2 42 4 62l-2 24h92l-2-24c6-20 8-42 4-62-4-8-14-14-26-18-8-2-14-3-22-3s-14 1-22 3Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="1.1"
/>
<path d="M130 94v82" stroke={INK} stroke-width="0.8" />
<path
	d="M130 96c10 0 22 4 30 10 6 4 8 10 10 16 2 18 0 36-6 54h-34Z"
	fill={STEEL_DEEP}
	opacity="0.35"
/>
<path
	d="M152 98c10 4 16 10 18 16 4 20 2 42-4 62h-12c6-26 6-52-2-78Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M100 116c-4 12-4 26 0 38"
	fill="none"
	stroke={WHITE}
	stroke-width="2.4"
	stroke-linecap="round"
	opacity="0.8"
/>
{#each [120, 136, 152] as by (by)}
	<path d="M92 {by}c24 6 52 6 76 0" fill="none" stroke={INK} stroke-width="0.6" />
{/each}
<!-- sash -->
<path d="M162 100c-22 30-46 54-74 74" fill="none" stroke={INK} stroke-width="12" />
<path d="M162 100c-22 30-46 54-74 74" fill="none" stroke={RED} stroke-width="9.6" />
<path
	d="M159 104c-21 28-44 52-70 70"
	fill="none"
	stroke={RED_DEEP}
	stroke-width="2.6"
	opacity="0.6"
/>
<!-- belt and tassets -->
<path d="M86 172c26 5 62 5 88 0v9c-26 5-62 5-88 0Z" fill={BROWN} stroke={INK} stroke-width="0.9" />
<path d="M124 172h12v12h-12Z" fill={YELLOW} stroke={INK} stroke-width="0.8" />
<path d="M86 183c26 5 62 5 88 0l4 17H82Z" fill={STEEL} stroke={INK} stroke-width="1" />
<path d="M84 192c26 5 66 5 92 0" fill="none" stroke={INK} stroke-width="0.7" />
<!-- gorget -->
<path
	d="M112 90c10-4 26-4 36 0l2 10c-12-4-28-4-40 0Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M111 96c12-4 28-4 39 0" fill="none" stroke={INK} stroke-width="0.6" />
<!-- arm on the viewer's left, hand on the belt -->
<path
	d="M92 102c-14 2-22 12-24 26-2 10 0 18 4 24 8 8 18 14 28 20l6-12c-8-4-16-10-20-18 0-12 4-24 6-40Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M68 128c-2 10 0 18 4 24 8 8 18 14 28 20l2-4c-12-6-22-14-28-24-3-5-4-10-6-16Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<g stroke={RED} stroke-width="2.6" stroke-linecap="round">
	<path d="M80 110l-2 14M74 128l-1 12M86 146l-6 8" />
</g>
<path d="M98 100c-8-6-22-4-28 8l6 6c6-6 14-8 22-6Z" fill={STEEL} stroke={INK} stroke-width="0.9" />
<Hand x={106} y={170} pose="rest" rotate={-70} scale={1.04} />
<!-- spear with pennant (viewer's right) -->
<path d="M198 204V40" stroke={INK} stroke-width="6" stroke-linecap="round" />
<path d="M198 204V40" stroke={BROWN} stroke-width="4" stroke-linecap="round" />
<path d="M199 196V46" stroke={BROWN_DEEP} stroke-width="0.8" />
<path d="M198 14c6 8 7 18 3 26h-6c-4-8-3-18 3-26Z" fill={STEEL} stroke={INK} stroke-width="0.9" />
<path d="M198 18v20" stroke={INK} stroke-width="0.6" />
<path
	d="M200 44c10-2 22 2 34 0l-8 8 8 8c-12 2-24-2-34 0Z"
	fill={RED}
	stroke={INK}
	stroke-width="0.9"
	stroke-linejoin="round"
/>
<path d="M200 52c10-2 20 0 30 0" fill="none" stroke={YELLOW} stroke-width="3" />
<path d="M195 40h6v8h-6Z" fill={STEEL} stroke={INK} stroke-width="0.8" />
<!-- arm holding the spear -->
<path
	d="M168 102c14 0 24 8 30 20 4 10 4 20 0 26-6 2-14 0-18-6-4-10-6-20-12-28Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M198 122c4 10 4 20 0 26-3 2-7 2-10 0 6-8 8-16 10-26Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<g stroke={RED} stroke-width="2.6" stroke-linecap="round">
	<path d="M178 108l4 12M190 114l2 12" />
</g>
<path
	d="M162 100c8-6 22-4 28 8l-6 6c-6-6-14-8-22-6Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="0.9"
/>
<path
	d="M206 142c0 8-6 12-14 10l-8-4 2-12 12 0c4 1 8 3 8 6Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<Hand x={198} y={138} pose="grip" rotate={-2} scale={1.04} />
<Head
	x={128}
	y={62}
	scale={1.22}
	hair="none"
	hairColor={HAIR_DARK}
	beard="pointed"
	beardColor={HAIR_DARK}
>
	{#snippet hat()}
		<path
			d="M18-28c8-6 18-2 20 6 2 8-2 14-8 16 2-6 0-10-4-12 2 6 0 10-4 12 0-6-2-10-6-12Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path
			d="M-15-14c-2-14 6-24 19-24 13 0 20 10 18 24Z"
			fill={STEEL}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M10-37c8 4 12 12 12 23h-8c0-8-1-16-4-23Z" fill={art.url('hatch')} opacity="0.6" />
		<path d="M-6-38c2-8 14-9 18 0Z" fill={STEEL} stroke={INK} stroke-width="0.8" />
		<path d="M-8-36c4-2 14-2 20 0" fill="none" stroke={INK} stroke-width="0.5" />
		<path
			d="M-28-12c6-4 14-4 20-3 8-1 18-1 26 0 6-1 14-1 20 3-6 2-14 1-20 1-8 1-18 1-26 0-6 0-14 1-20-1Z"
			fill={STEEL}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-6-30c-2 4-2 9-1 14"
			fill="none"
			stroke={WHITE}
			stroke-width="1.6"
			stroke-linecap="round"
			opacity="0.8"
		/>
		<path
			d="M-12-6c-1 6 0 14 2 18M20-6c1 6 0 12-2 16"
			fill="none"
			stroke={INK}
			stroke-width="0.8"
		/>
	{/snippet}
</Head>
