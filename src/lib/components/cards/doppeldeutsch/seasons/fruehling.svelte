<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE,
		BLUE_DEEP,
		BROWN,
		BROWN_DEEP,
		GREEN,
		GREEN_DEEP,
		HAIR_BLOND,
		INK,
		RED,
		RED_DEEP,
		WHITE,
		YELLOW
	} from '../../palette';

	// Herz-Daus, Frühling: a girl with a basket of flowers, a gloriette on the hill behind.
	const art = useCardArt();
	const MEADOW = '#8cc063';
	const blossoms = [
		[96, 160, RED],
		[104, 156, YELLOW],
		[112, 159, WHITE],
		[100, 152, WHITE],
		[109, 151, RED],
		[118, 155, YELLOW],
		[92, 155, YELLOW]
	] as const;
	const roses = [
		[196, 150],
		[212, 162],
		[204, 178],
		[222, 142],
		[188, 172]
	];
</script>

<!-- distant hills and the gloriette -->
<path d="M12 132c20-10 40-16 64-14 30 2 50-6 80-6 30 0 54 8 82 4v86H12Z" fill="#cfe3b8" />
<path
	d="M12 132c20-10 40-16 64-14 30 2 50-6 80-6 30 0 54 8 82 4"
	fill="none"
	stroke={INK}
	stroke-width="0.7"
/>
<path
	d="M12 126c10-12 24-18 40-16 10 2 18 8 26 16"
	fill="none"
	stroke={BLUE_DEEP}
	stroke-width="0.7"
	opacity="0.7"
/>
<g stroke={INK} stroke-width="0.7">
	<path d="M30 122h30v4H30Z" fill={WHITE} />
	<path d="M33 106v16M39 106v16M45 106v16M51 106v16M57 106v16" />
	<path d="M30 106h30v-3H30Z" fill={WHITE} />
	<path d="M32 103c0-10 6-15 13-15s13 5 13 15Z" fill={RED} />
	<path d="M45 88v-5" />
	<circle cx="45" cy="82" r="1.6" fill={YELLOW} />
	<path d="M48 90c4 2 7 7 8 12" fill="none" stroke-width="0.5" />
</g>
<!-- meadow -->
<path d="M12 150c30-6 60-8 100-6s80 6 126 2v58H12Z" fill={MEADOW} />
<path d="M12 150c30-6 60-8 100-6s80 6 126 2" fill="none" stroke={INK} stroke-width="0.8" />
<path d="M12 168c40-4 80-4 120 0s70 2 106-2v40H12Z" fill={art.url('hatch')} opacity="0.25" />
<g stroke={INK} stroke-width="0.5">
	{#each [[24, 176], [38, 188], [56, 170], [30, 160], [150, 186], [170, 192], [60, 194]] as [fx, fy], i (i)}
		<path d="M{fx} {fy + 4}v-4" fill="none" stroke={GREEN_DEEP} />
		<circle cx={fx} cy={fy} r="2" fill={i % 2 ? RED : YELLOW} />
	{/each}
</g>
<!-- rose bush -->
<path
	d="M178 200c-4-14 0-30 8-40 2-12 10-22 22-24 10-2 20 2 26 10v54Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M206 140c10-2 20 2 26 10v50h-16c4-20 2-42-10-60Z" fill={art.url('hatch')} opacity="0.5" />
<g fill="none" stroke={GREEN_DEEP} stroke-width="0.7">
	<path d="M190 168c4-4 8-6 12-6M200 186c4-4 10-6 14-4M210 152c4-2 8-2 12 0" />
</g>
{#each roses as [rx, ry] (rx * ry)}
	<circle cx={rx} cy={ry} r="4.4" fill={RED} stroke={INK} stroke-width="0.7" />
	<path
		d="M{rx - 2} {ry}c1-2 3-2 4 0-1 1.6-3 1.6-4 0Z"
		fill="none"
		stroke={RED_DEEP}
		stroke-width="0.8"
	/>
{/each}
<!-- skirt -->
<path
	d="M88 156c-12 10-22 26-26 46h134c-4-20-12-36-26-46Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M150 158c14 8 22 24 26 44h20c-4-20-12-36-26-46Z" fill={BLUE_DEEP} opacity="0.4" />
<path d="M150 158c14 8 22 24 26 44h20c-4-20-12-36-26-46Z" fill={art.url('hatch')} opacity="0.5" />
<path
	d="M100 166c-8 10-12 22-14 36M126 168c0 10 0 22-2 34M150 166c6 10 10 22 12 36"
	fill="none"
	stroke={INK}
	stroke-width="0.6"
/>
<!-- bodice and blouse -->
<path
	d="M104 102c-10 4-18 8-20 14l6 42h80l6-42c-2-6-10-10-20-14Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M106 116c8 2 16 3 24 3s16-1 24-3l-4 42h-40Z" fill={RED} stroke={INK} stroke-width="1" />
<path d="M140 118c6-1 10-1 14-2l-4 42h-12c2-14 2-28 2-40Z" fill={art.url('hatch')} opacity="0.55" />
<path
	d="M124 122l12 8-12 8 12 8-12 8M136 122l-12 8 12 8-12 8 12 8"
	fill="none"
	stroke={YELLOW}
	stroke-width="1.2"
/>
<path d="M116 102c4 8 10 12 14 12s10-4 14-12" fill="none" stroke={INK} stroke-width="0.7" />
<!-- sleeves and arms around the basket -->
<path
	d="M92 108c-12 2-18 12-18 24 0 8 2 14 6 18 6 4 14 4 20 0l2-14c-4 0-6-2-6-6 0-8 0-16-4-22Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M74 132c0 8 2 14 6 18 6 4 14 4 20 0v-4c-8 2-16 0-22-6-2-2-3-5-4-8Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M80 120c4 2 8 2 12 0M78 134c4 2 8 2 12 0" fill="none" stroke={INK} stroke-width="0.5" />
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
<!-- basket of flowers -->
<path d="M88 160c0-8 18-10 30-6l-2 4c-8-2-20-2-24 4Z" fill="none" stroke={INK} stroke-width="4" />
<path d="M88 160c0-8 18-10 30-6l-2 4c-8-2-20-2-24 4Z" fill="none" stroke={BROWN} stroke-width="2" />
{#each blossoms as [bx, by, color], i (i)}
	<circle cx={bx} cy={by} r="3.8" fill={color} stroke={INK} stroke-width="0.6" />
	<circle cx={bx} cy={by} r="1" fill={i % 3 === 0 ? YELLOW : RED_DEEP} />
{/each}
<path
	d="M90 150c-3-2-6-1-8 1 3 1 5 1 8-1ZM120 150c3-3 6-3 8-1-3 2-5 2-8 1Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="0.6"
/>
<path d="M84 160c2 10 8 16 20 16s20-4 22-16Z" fill={YELLOW} stroke={INK} stroke-width="0.9" />
<path d="M84 160c2 10 8 16 20 16s20-4 22-16Z" fill={art.url('cross')} opacity="0.5" />
<path d="M84 160h42" stroke={BROWN_DEEP} stroke-width="1.6" />
<Hand x={96} y={152} pose="rest" rotate={-80} scale={0.9} />
<Hand x={160} y={152} pose="rest" rotate={70} scale={0.9} flip />
<Head x={128} y={80} scale={1.04} female hair="bun" hairColor={HAIR_BLOND}>
	{#snippet hat()}
		<path
			d="M-32-16c4-8 24-12 36-12 14 0 30 2 34 10-4 6-22 8-34 8-14 0-32-1-36-6Z"
			fill="#f1dc8e"
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-32-16c4-8 24-12 36-12 14 0 30 2 34 10-4 6-22 8-34 8-14 0-32-1-36-6Z"
			fill={art.url('cross')}
			opacity="0.3"
		/>
		<path
			d="M-14-19c-1-10 6-16 17-16 10 0 16 6 15 16-10 3-22 3-32 0Z"
			fill="#f1dc8e"
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-14-21c10 3 22 3 32 0v4c-10 3-22 3-32 0Z"
			fill={BLUE}
			stroke={INK}
			stroke-width="0.7"
		/>
		<path
			d="M18-18c6 4 8 12 6 22M20-18c8 2 12 8 12 16"
			fill="none"
			stroke={BLUE}
			stroke-width="2"
			stroke-linecap="round"
		/>
		<g stroke={INK} stroke-width="0.55">
			<circle cx="-10" cy="-24" r="3.2" fill={RED} />
			<circle cx="-4" cy="-27" r="2.8" fill={WHITE} />
			<circle cx="13" cy="-25" r="3" fill={RED} />
			<path d="M-16-22c-2-2-4-2-6 0 2 1 4 1 6 0Z" fill={GREEN} />
		</g>
	{/snippet}
</Head>
