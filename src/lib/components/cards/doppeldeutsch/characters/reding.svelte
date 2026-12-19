<script lang="ts">
	import { useCardArt } from '../../context';
	import Halberd from '../../parts/halberd.svelte';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import { BROWN, BROWN_DEEP, INK, RED, RED_DEEP, STEEL, WHITE, YELLOW } from '../../palette';

	// Schelle-Unter: Itel Reding, the elder statesman, in a fur-collared coat with his halberd.
	const art = useCardArt();
	const FUR_BROWN = '#a8743f';
</script>

<!-- coat -->
<path
	d="M110 96c-14 4-26 10-32 18-4 22-6 50-4 86h112c2-36 0-64-4-86-6-8-18-14-32-18Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1.1"
/>
<!-- striped doublet front -->
<path
	d="M108 104h44c4 30 4 64 2 96h-48c-2-32-2-66 2-96Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
{#each [116, 126, 136, 146] as sx (sx)}
	<path d="M{sx} 106c1 30 1 62 0 94" fill="none" stroke={WHITE} stroke-width="3" />
	<path
		d="M{sx} 106c1 30 1 62 0 94"
		fill="none"
		stroke={INK}
		stroke-width="0.45"
		stroke-dasharray="6 4"
	/>
{/each}
<path d="M140 104h12c4 30 4 64 2 96h-12c2-32 2-64-2-96Z" fill={art.url('hatch')} opacity="0.5" />
<path
	d="M158 100c12 4 20 8 24 14 4 22 6 50 4 86h-20c2-34 0-66-8-100Z"
	fill={art.url('hatch')}
	opacity="0.55"
/>
<!-- fur shawl collar and lapels -->
<g fill={FUR_BROWN} stroke={INK} stroke-width="1" stroke-linejoin="round">
	<path
		d="M78 114c8-12 22-19 34-22 4 4 6 8 4 12-6 8-8 20-8 36l2 60H98c-2-30-2-56 0-74-8-2-14-6-20-12Z"
	/>
	<path
		d="M182 114c-8-12-22-19-34-22-4 4-6 8-4 12 6 8 8 20 8 36l-2 60h12c2-30 2-56 0-74 8-2 14-6 20-12Z"
	/>
</g>
<path
	d="M156 104c6 8 8 20 8 36l-2 60h-6l2-60c0-14-2-26-6-34Z"
	fill={art.url('hatch')}
	opacity="0.5"
/>
<g fill="none" stroke={INK} stroke-width="0.55" stroke-linecap="round">
	<path
		d="M86 108c2 3 2 6 0 9M98 100c2 3 2 6 0 9M104 132c2 3 1 7-1 9M102 160c2 3 1 7-1 9M103 184c2 3 1 6-1 8M174 108c-2 3-2 6 0 9M162 100c-2 3-2 6 0 9M158 132c-2 3-1 7 1 9M160 160c-2 3-1 7 1 9M159 184c-2 3-1 6 1 8"
	/>
</g>
<!-- belt and sword at the left hip -->
<path
	d="M106 176c16 4 32 4 48 0v9c-16 4-32 4-48 0Z"
	fill={BROWN_DEEP}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M102 172l-28 28" stroke={INK} stroke-width="6" stroke-linecap="round" />
<path d="M102 172l-28 28" stroke={BROWN} stroke-width="4" stroke-linecap="round" />
<path d="M90 168l20 14" stroke={INK} stroke-width="4.4" stroke-linecap="round" />
<path d="M90 168l20 14" stroke={STEEL} stroke-width="2.4" stroke-linecap="round" />
<path d="M104 174l10-12" stroke={INK} stroke-width="4" stroke-linecap="round" />
<circle cx="115" cy="160" r="3.4" fill={STEEL} stroke={INK} stroke-width="0.8" />
<!-- arm on the viewer's left, hand on the hilt -->
<path
	d="M86 112c-12 4-16 16-16 30 0 10 2 18 8 24 8 4 18 2 24-4l-4-12c-6 0-10-4-10-10 0-10 2-20-2-28Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
{#each [[78, 124], [74, 140], [80, 156]] as [sx, sy] (sy)}
	<path d="M{sx} {sy}c4-2 10-2 14 0" fill="none" stroke={WHITE} stroke-width="2.6" />
{/each}
<path
	d="M70 142c0 10 2 18 8 24 6 3 13 3 19-1-10-4-18-12-22-24Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<Hand x={108} y={164} pose="grip" rotate={-52} scale={1.04} />
<!-- halberd and the arm holding it (viewer's right) -->
<Halberd x={198} top={14} bottom={204} />
<path
	d="M174 112c12 4 18 14 20 26 2 10 0 18-4 22-6 2-12 0-16-6-2-10-2-20-6-28Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
{#each [[176, 122], [182, 138]] as [sx, sy] (sy)}
	<path d="M{sx} {sy}c4-2 10-2 14 0" fill="none" stroke={WHITE} stroke-width="2.6" />
{/each}
<path
	d="M192 136c2 10 0 18-4 22-3 1-6 1-9-1 6-6 10-12 13-21Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M174 146c6 6 16 8 24 6l2 8c-8 4-20 2-26-4Z"
	fill={FUR_BROWN}
	stroke={INK}
	stroke-width="0.9"
/>
<Hand x={200} y={152} pose="grip" rotate={190} scale={1.04} />
<Head
	x={128}
	y={60}
	scale={1.22}
	hair="short"
	hairColor="#8b7b66"
	beard="full"
	beardColor="#a39684"
	old
>
	{#snippet hat()}
		<path
			d="M-21-16c-4-7 7-16 24-16 17 0 28 6 25 14-3 4-13 6-25 6-13 0-22-1-24-4Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M16-30c8 3 12 7 11 12-2 3-6 4-11 5 3-5 3-11 0-17Z" fill={RED_DEEP} opacity="0.5" />
		<path
			d="M16-30c8 3 12 7 11 12-2 3-6 4-11 5 3-5 3-11 0-17Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<path
			d="M-17-15c8 4 29 4 39-1l.5 3.4c-10 5-32 5-40 .8Z"
			fill={RED_DEEP}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-16-22c-8-6-10-16-6-22 4 4 8 8 14 10-4-4-6-8-6-12 6 4 10 10 10 18Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-18-26c-2-4-3-8-2-12M-12-24c-2-3-3-6-2-9"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
	{/snippet}
</Head>
