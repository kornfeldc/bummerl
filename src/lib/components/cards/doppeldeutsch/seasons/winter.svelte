<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE,
		BLUE_DEEP,
		BROWN,
		BROWN_DEEP,
		GREEN_DEEP,
		INK,
		RED,
		RED_DEEP,
		WHITE,
		YELLOW
	} from '../../palette';

	// Eichel-Daus, Winter: an old woman carrying firewood through the snow.
	const art = useCardArt();
	const SNOW = '#f3f6f7';
	const SHADOW = '#b9cad8';
	const WALL = '#d7b27a';
	const firs = [176, 190, 162];
	const sticks = [0, 4, 8, 12, 16];
</script>

<!-- snow field, firs and cottage -->
<path d="M12 138c40-6 80-8 120-6s74 4 106 0v68H12Z" fill={SNOW} />
<path d="M12 138c40-6 80-8 120-6s74 4 106 0" fill="none" stroke={INK} stroke-width="0.8" />
<path
	d="M12 156c30 4 70 2 100-2-30 8-60 12-100 10ZM150 160c30-2 60-4 88-2v10c-30-4-60-4-88-8Z"
	fill={SHADOW}
/>
<path d="M12 176c40-2 80-2 120 2s70 4 106 0v22H12Z" fill={art.url('lines')} opacity="0.35" />
{#each firs as fx, i (fx)}
	<path
		d="M{fx} {108 + i * 4}l9 14h-4l8 12h-26l8-12h-4Z"
		fill={GREEN_DEEP}
		stroke={INK}
		stroke-width="0.7"
		stroke-linejoin="round"
	/>
	<path d="M{fx - 6} {122 + i * 4}l6-3 6 3" fill="none" stroke={WHITE} stroke-width="1.6" />
{/each}
<g stroke={INK} stroke-width="0.8" stroke-linejoin="round">
	<path d="M24 118h40v24H24Z" fill={WALL} />
	<path d="M24 118h40v24H24Z" fill={art.url('lines')} opacity="0.4" />
	<path d="M18 120l26-20 26 20Z" fill={SNOW} />
	<path d="M20 120c8-2 16 2 24 0s16-2 24 0" fill="none" stroke={SHADOW} stroke-width="1.6" />
	<path d="M34 124h8v8h-8Z" fill={YELLOW} />
	<path d="M38 124v8M34 128h8" stroke-width="0.6" />
	<path d="M50 126h8v16h-8Z" fill={BROWN} />
	<path d="M56 104v-10h6v14" fill={RED_DEEP} />
	<path
		d="M60 92c-2-6 4-8 2-14M58 90c-4-4 0-8-2-12"
		fill="none"
		stroke={SHADOW}
		stroke-width="1.2"
	/>
</g>
<!-- bare tree -->
<g fill="none" stroke={INK} stroke-linecap="round" transform="translate(0 22)">
	<path
		d="M210 142c-2-20 0-40 4-60M212 110c8-6 12-14 14-22M211 120c-8-6-14-14-16-24M213 96c-6-4-8-10-8-16M214 90c4-6 4-12 2-18"
		stroke-width="4"
	/>
	<path
		d="M210 142c-2-20 0-40 4-60M212 110c8-6 12-14 14-22M211 120c-8-6-14-14-16-24M213 96c-6-4-8-10-8-16M214 90c4-6 4-12 2-18"
		stroke={BROWN}
		stroke-width="2.4"
	/>
	<path d="M200 102l-6-4M222 94l6-2M206 84l-4-6" stroke-width="1" />
	<path d="M194 98c4-2 8-2 10 0M218 88c4 0 8 2 10 2" stroke={WHITE} stroke-width="1.6" />
</g>
<!-- skirt and apron -->
<path
	d="M90 156c-12 12-20 28-22 46h128c-2-18-10-34-22-46Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
<path d="M152 158c12 10 18 26 20 44h24c-2-18-10-34-22-46Z" fill={RED_DEEP} opacity="0.45" />
<path d="M152 158c12 10 18 26 20 44h24c-2-18-10-34-22-46Z" fill={art.url('hatch')} opacity="0.5" />
<path d="M108 158c4 14 6 28 6 44h34c0-16 2-30 6-44Z" fill={BLUE} stroke={INK} stroke-width="0.9" />
<path d="M138 160c4 14 6 28 6 42h4c0-14 2-28 6-42Z" fill={art.url('hatch')} opacity="0.5" />
<!-- cloak over the shoulders -->
<path
	d="M104 100c-14 4-24 10-28 18-4 14-4 28 0 42h108c4-14 4-28 0-42-4-8-14-14-28-18Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M156 102c12 4 20 10 24 16 4 14 4 28 0 42h-14c4-20 2-40-10-58Z"
	fill={BLUE_DEEP}
	opacity="0.4"
/>
<path
	d="M156 102c12 4 20 10 24 16 4 14 4 28 0 42h-14c4-20 2-40-10-58Z"
	fill={art.url('hatch')}
	opacity="0.55"
/>
<path
	d="M98 120c4 12 4 26 2 38M118 112c2 14 2 30 0 46M144 112c2 14 2 30 0 46"
	fill="none"
	stroke={INK}
	stroke-width="0.6"
/>
<path d="M112 102c4 6 10 10 18 10s14-4 18-10" fill="none" stroke={WHITE} stroke-width="2.4" />
<!-- walking stick (viewer's left) -->
<path d="M80 96l6 108" stroke={INK} stroke-width="5" stroke-linecap="round" />
<path d="M80 96l6 108" stroke={BROWN} stroke-width="3" stroke-linecap="round" />
<path d="M80 96c-4-4-8-4-10 0" fill="none" stroke={INK} stroke-width="1.2" />
<path
	d="M96 116c-10 4-14 14-12 24 2 6 6 8 10 8l10-6c-2-6-2-14 0-22Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<Hand x={84} y={140} pose="grip" rotate={172} scale={0.92} glove />
<!-- bundle of firewood (viewer's right) -->
<g stroke={INK} stroke-linecap="round">
	{#each sticks as offset (offset)}
		<path
			d="M{138 + offset} {170 - offset * 0.4}l{66 - offset} -{64 - offset * 0.6}"
			stroke-width="5.4"
		/>
		<path
			d="M{138 + offset} {170 - offset * 0.4}l{66 - offset} -{64 - offset * 0.6}"
			stroke={BROWN}
			stroke-width="3.6"
		/>
	{/each}
	<path d="M170 132l14 10M156 150l14 10" stroke={BROWN_DEEP} stroke-width="2.6" />
</g>
<path
	d="M164 108c12 4 18 14 18 26 0 8-4 14-10 16l-16-6 4-10c4 0 6-2 6-6 0-8 0-14-2-20Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M182 134c0 8-4 14-10 16l-6-2c6-4 10-10 12-18Z" fill={art.url('hatch')} opacity="0.6" />
<Hand x={168} y={146} pose="grip" rotate={-50} scale={0.92} glove />
<Head x={126} y={78} scale={1.04} female hair="none" neck={false}>
	{#snippet behind()}
		<path
			d="M-16-12c-2-16 8-26 20-26 14 0 24 10 24 26 0 18-6 32-12 42H-4c6-8 10-18 12-28Z"
			fill={BLUE}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M14-32c8 6 12 14 12 24 0 16-4 28-10 38h-8c6-12 10-26 8-40Z"
			fill={art.url('hatch')}
			opacity="0.55"
		/>
	{/snippet}
	{#snippet hat()}
		<path
			d="M-12-15c2-10 10-16 18-16 8 0 14 4 16 10 2 8 0 16-4 22 2-10 0-18-6-22-6-2-14 0-24 6Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-14-14c2-14 12-22 22-22 12 0 20 8 22 20"
			fill="none"
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-14-14c2-14 12-22 22-22 12 0 20 8 22 20 2 10 0 22-4 32-6 4-10 6-14 8 6-10 8-20 6-32-2-6-8-10-14-10-6 0-12 2-18 4Z"
			fill={BLUE}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M4-34c8 2 14 8 16 16" fill="none" stroke={INK} stroke-width="0.5" />
	{/snippet}
</Head>
