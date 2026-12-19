<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BROWN,
		BROWN_DEEP,
		GREEN,
		GREEN_DEEP,
		HAIR_BROWN,
		INK,
		RED,
		RED_DEEP,
		WHITE,
		YELLOW
	} from '../../palette';

	// Grün-Daus, Herbst: a vintner treading grapes in a wooden tub amid the vines.
	const art = useCardArt();
	const GRAPE = '#6d3f8c';
	const SOIL = '#dcc08a';
	const HOOP = '#5f6f7c';
	const vines = [
		{ x: 24, top: 100 },
		{ x: 46, top: 108 },
		{ x: 68, top: 116 },
		{ x: 186, top: 116 },
		{ x: 208, top: 108 },
		{ x: 230, top: 100 }
	];
	const grapes = [
		[96, 148],
		[104, 144],
		[112, 147],
		[120, 143],
		[136, 143],
		[144, 146],
		[152, 143],
		[160, 147],
		[100, 141],
		[110, 139],
		[150, 139],
		[158, 141]
	];
</script>

<!-- soil and vine rows -->
<path d="M12 140c40-6 80-8 120-6s74 4 106 0v66H12Z" fill={SOIL} />
<path d="M12 140c40-6 80-8 120-6s74 4 106 0" fill="none" stroke={INK} stroke-width="0.8" />
<path d="M12 160c40-4 80-4 120 0s70 2 106-2v42H12Z" fill={art.url('hatch')} opacity="0.25" />
{#each vines as vine (vine.x)}
	<path d="M{vine.x} {vine.top}v{150 - vine.top}" stroke={INK} stroke-width="2.4" />
	<path d="M{vine.x} {vine.top}v{150 - vine.top}" stroke={BROWN} stroke-width="1.2" />
	<path
		d="M{vine.x - 12} {vine.top +
			16}c-2-10 4-16 12-16s14 6 12 16c4 4 4 12-2 16-4 4-12 4-16 0-8 0-10-10-6-16Z"
		fill={GREEN}
		stroke={INK}
		stroke-width="0.8"
	/>
	<path
		d="M{vine.x} {vine.top + 6}c2 6 2 14 0 22M{vine.x - 8} {vine.top + 16}c4 2 8 2 12 0"
		fill="none"
		stroke={GREEN_DEEP}
		stroke-width="0.7"
	/>
	<g fill={GRAPE} stroke={INK} stroke-width="0.5">
		<circle cx={vine.x + 4} cy={vine.top + 30} r="2.4" />
		<circle cx={vine.x + 8} cy={vine.top + 30} r="2.4" />
		<circle cx={vine.x + 6} cy={vine.top + 34} r="2.4" />
		<circle cx={vine.x + 6} cy={vine.top + 38} r="2" />
	</g>
{/each}
<!-- the vintner -->
<path
	d="M108 98c-12 4-22 10-26 16l-2 40h100l-2-40c-4-6-14-12-26-16Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M110 106c6 2 14 3 20 3s14-1 20-3l2 48h-44Z" fill={RED} stroke={INK} stroke-width="1" />
<path d="M140 108c4-1 8-1 10-2l2 48h-12c2-16 2-32 0-46Z" fill={art.url('hatch')} opacity="0.55" />
<g fill={YELLOW} stroke={INK} stroke-width="0.6">
	{#each [118, 128, 138] as by (by)}
		<circle cx="124" cy={by} r="1.8" />
	{/each}
</g>
<path d="M118 98l12 14 12-14" fill="none" stroke={INK} stroke-width="0.8" />
<path d="M120 98l10 10 10-10" fill={GREEN} stroke={INK} stroke-width="0.7" />
<path
	d="M92 104c-12 2-18 12-18 24 0 8 4 14 10 16l36 2 0-12-26-2c0-8 2-16-2-28Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M74 128c0 8 4 14 10 16l36 2v-4l-34-2c-6-2-10-6-12-12Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M80 118c4 2 8 2 12 0" fill="none" stroke={INK} stroke-width="0.5" />
<path
	d="M168 104c12 2 18 12 18 24 0 8-4 14-10 16-10-4-22-14-34-22l2-12 30 16c2-6 0-14-6-22Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M186 128c0 8-4 14-10 16-10-4-22-14-34-22l1-4 33 20c4-2 8-6 10-10Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M129 98l4 56" stroke={INK} stroke-width="6" stroke-linecap="round" />
<path d="M129 98l4 56" stroke={BROWN} stroke-width="4" stroke-linecap="round" />
<path d="M130.4 104l3.2 46" stroke={BROWN_DEEP} stroke-width="0.8" />
<Hand x={132} y={140} pose="grip" rotate={-176} scale={0.9} />
<Hand x={130} y={112} pose="grip" rotate={4} scale={0.9} />
<!-- tub of grapes -->
<path d="M76 150c0-8 108-8 108 0l-6 52H82Z" fill={BROWN} stroke={INK} stroke-width="1.1" />
<path d="M150 150c14 1 34 2 34 0l-6 52h-22c0-18-2-36-6-52Z" fill={art.url('hatch')} opacity="0.6" />
<g stroke={BROWN_DEEP} stroke-width="0.9">
	{#each [90, 104, 118, 132, 146, 160, 172] as stave (stave)}
		<path d="M{stave} 156l{stave < 130 ? 1 : -1} 44" />
	{/each}
</g>
{#each [164, 186] as hoop (hoop)}
	<path
		d="M78 {hoop}c30 6 74 6 104 0v5c-30 6-74 6-104 0Z"
		fill={HOOP}
		stroke={INK}
		stroke-width="0.8"
	/>
{/each}
<path d="M76 150c0 6 108 6 108 0" fill="none" stroke={INK} stroke-width="0.9" />
<g fill={GRAPE} stroke={INK} stroke-width="0.6">
	{#each grapes as [gx, gy] (gx * gy)}
		<circle cx={gx} cy={gy} r="4" />
	{/each}
</g>
<path
	d="M99 146c1-1 2-1 3 0M117 141c1-1 2-1 3 0M147 144c1-1 2-1 3 0"
	fill="none"
	stroke="#fff"
	stroke-width="0.8"
	opacity="0.7"
/>
<path d="M78 150c0-6 104-6 104 0" fill="none" stroke={RED_DEEP} stroke-width="0.6" opacity="0.5" />
<Head x={128} y={74} scale={1.04} hair="curly" hairColor={HAIR_BROWN} />
