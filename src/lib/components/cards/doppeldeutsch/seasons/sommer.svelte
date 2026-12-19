<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE_DEEP,
		BROWN,
		GREEN,
		HAIR_BROWN,
		INK,
		RED,
		RED_DEEP,
		SKIN,
		STEEL,
		WHITE,
		YELLOW,
		YELLOW_DEEP
	} from '../../palette';

	// Schelle-Daus, Sommer: a reaper with sickle and sheaf before the ripe field.
	const art = useCardArt();
	const WHEAT = '#ecc95e';
	const MOUNTAIN = '#c5d8e8';
	const sheaves = [32, 52];
</script>

<!-- mountains and field -->
<path d="M12 118l22-14 16 8 26-18 24 16 20-8 30 14 24-10 22 12 30-8 12 6v84H12Z" fill={MOUNTAIN} />
<path
	d="M12 118l22-14 16 8 26-18 24 16 20-8 30 14 24-10 22 12 30-8 12 6"
	fill="none"
	stroke={BLUE_DEEP}
	stroke-width="0.7"
/>
<path d="M12 128c40-4 80-6 120-4s76 4 106 0v76H12Z" fill={WHEAT} />
<path d="M12 128c40-4 80-6 120-4s76 4 106 0" fill="none" stroke={INK} stroke-width="0.8" />
<g stroke={YELLOW_DEEP} stroke-width="0.7">
	{#each Array.from({ length: 22 }, (_, i) => 18 + i * 10) as gx (gx)}
		<path d="M{gx} 136l-2 8M{gx + 4} 150l-2 10M{gx - 2} 170l-2 12" />
	{/each}
</g>
<path d="M12 160c40-4 80-4 120 0s70 2 106-2v42H12Z" fill={art.url('hatch')} opacity="0.2" />
<!-- sheaves on the field -->
{#each sheaves as sx (sx)}
	<path d="M{sx - 10} 150l4-30c2-6 10-6 12 0l4 30Z" fill={WHEAT} stroke={INK} stroke-width="0.8" />
	<path
		d="M{sx - 8} 118c2-8 4-12 8-14 4 2 6 6 8 14-4-2-12-2-16 0Z"
		fill={YELLOW}
		stroke={INK}
		stroke-width="0.7"
	/>
	<path d="M{sx - 7} 132h14" stroke={BROWN} stroke-width="2" />
	<path
		d="M{sx - 4} 136l-2 12M{sx} 136v12M{sx + 4} 136l2 12"
		stroke={YELLOW_DEEP}
		stroke-width="0.6"
	/>
{/each}
<!-- skirt -->
<path
	d="M90 156c-12 12-20 28-22 46h128c-2-18-10-34-22-46Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
<path d="M152 158c12 10 18 26 20 44h24c-2-18-10-34-22-46Z" fill={RED_DEEP} opacity="0.4" />
<path d="M152 158c12 10 18 26 20 44h24c-2-18-10-34-22-46Z" fill={art.url('hatch')} opacity="0.5" />
<path
	d="M104 166c-6 10-10 22-12 36M150 166c4 10 8 22 10 36"
	fill="none"
	stroke={INK}
	stroke-width="0.6"
/>
<path
	d="M108 158c6 14 8 28 8 44h30c0-16 2-30 8-44Z"
	fill="#e8eef2"
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M136 160c4 14 6 28 6 42h4c0-14 2-28 8-42Z" fill={art.url('hatch')} opacity="0.5" />
<!-- blouse and bodice -->
<path
	d="M104 102c-10 4-18 8-20 14l6 42h80l6-42c-2-6-10-10-20-14Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M106 116c8 2 16 3 24 3s16-1 24-3l-4 42h-40Z" fill={GREEN} stroke={INK} stroke-width="1" />
<path d="M140 118c6-1 10-1 14-2l-4 42h-12c2-14 2-28 2-40Z" fill={art.url('hatch')} opacity="0.55" />
<path d="M108 120c8 2 14 3 22 3s14-1 22-3" fill="none" stroke={YELLOW} stroke-width="2" />
<path d="M130 124v32" stroke={YELLOW} stroke-width="1.4" />
<path d="M116 102c4 8 10 12 14 12s10-4 14-12" fill="none" stroke={INK} stroke-width="0.7" />
<path d="M118 104c2 4 6 8 12 8s10-4 12-8" fill="none" stroke={RED} stroke-width="1.6" />
<!-- arm with the sickle (viewer's left) -->
<path
	d="M94 108c-12 2-20 12-20 26 0 10 2 18 8 22l12-2c-2-8-2-16 0-24 1-8 2-16 0-22Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M74 134c0 10 2 18 8 22l6-1c-6-6-10-14-14-21Z" fill={art.url('hatch')} opacity="0.6" />
<path d="M80 154c-4-8-4-18 0-24l8 2c-2 6-2 14 0 20Z" fill={SKIN} stroke={INK} stroke-width="0.9" />
<path
	d="M62 126c-14-6-16-26-4-34 6-4 14-4 18 2-6-2-12 0-14 4-6 8-4 20 2 26Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M60 112c0-8 4-14 10-16" fill="none" stroke={INK} stroke-width="0.5" />
<path d="M62 126l22 2" stroke={INK} stroke-width="5" stroke-linecap="round" />
<path d="M62 126l22 2" stroke={BROWN} stroke-width="3" stroke-linecap="round" />
<Hand x={78} y={128} pose="grip" rotate={95} scale={0.9} />
<!-- sheaf in the other arm (viewer's right) -->
<g stroke={INK} stroke-linejoin="round">
	<path d="M150 196c6-20 14-38 26-54l10 8c-10 16-18 34-22 52Z" fill={WHEAT} stroke-width="0.9" />
	<path
		d="M176 142c4-12 10-26 20-38l10-4c2 4 2 8 0 12-4 10-10 22-20 38Z"
		fill={WHEAT}
		stroke-width="0.9"
	/>
	<g fill="none" stroke={YELLOW_DEEP} stroke-width="0.6">
		<path
			d="M156 194c6-18 12-34 22-48M162 196c4-16 12-32 20-44M180 140c4-12 10-24 18-34M184 144c4-12 10-24 18-34"
		/>
	</g>
	<g fill={YELLOW} stroke-width="0.6">
		<path
			d="M196 104c-2-8 0-14 4-16 2 4 2 10 0 16ZM204 106c0-8 4-12 8-14 1 5-1 10-4 14ZM190 102c-4-6-4-12-2-16 4 2 6 8 5 14ZM208 114c2-6 6-10 10-10 0 4-3 8-7 11ZM200 98c0-8 2-12 6-16 2 6 0 12-3 16Z"
		/>
	</g>
	<path d="M170 140l18 10" stroke={BROWN} stroke-width="3.4" />
</g>
<path
	d="M166 108c12 2 18 12 18 24 0 8-2 14-6 18-6 4-14 4-20 0l-2-14c4 0 6-2 6-6 0-8 0-16 4-22Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M184 132c0 8-2 14-6 18-6 4-14 4-20 0v-4c8 2 16 0 22-6 2-2 3-5 4-8Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<Hand x={164} y={152} pose="rest" rotate={50} scale={0.9} flip />
<Head x={128} y={80} scale={1.04} female hair="bun" hairColor={HAIR_BROWN}>
	{#snippet hat()}
		<path
			d="M-34-14c2-8 22-14 38-14 16 0 32 4 34 12-4 6-20 8-34 8-16 0-34-1-38-6Z"
			fill="#f1dc8e"
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-34-14c2-8 22-14 38-14 16 0 32 4 34 12-4 6-20 8-34 8-16 0-34-1-38-6Z"
			fill={art.url('cross')}
			opacity="0.3"
		/>
		<path
			d="M-13-18c-1-9 6-14 16-14s15 5 14 14c-10 3-20 3-30 0Z"
			fill="#f1dc8e"
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-13-20c10 3 20 3 30 0v4c-10 3-20 3-30 0Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.7"
		/>
		<g stroke={INK} stroke-width="0.55">
			<circle cx="14" cy="-22" r="2.6" fill={BLUE_DEEP} />
			<circle cx="9" cy="-24" r="2.2" fill={WHITE} />
			<path d="M18-22c3-2 5-1 6 1-2 1-4 1-6-1Z" fill={GREEN} />
		</g>
	{/snippet}
</Head>
