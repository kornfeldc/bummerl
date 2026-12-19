<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BROWN,
		GREEN,
		GREEN_DEEP,
		HAIR_BROWN,
		INK,
		RED,
		RED_DEEP,
		STEEL,
		STEEL_DEEP,
		WHITE,
		YELLOW
	} from '../../palette';

	// Grün-Ober: Ulrich von Rudenz, the young knight, in armour with a red cloak.
	const art = useCardArt();
</script>

<!-- cloak behind -->
<path
	d="M98 98c-20 4-34 14-40 30-4 24-4 48-2 72h150c2-24 2-48-2-72-6-16-20-26-40-30Z"
	fill={RED}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M190 116c8 8 12 14 14 22 2 24 2 46 0 62h-14c2-28 2-56 0-84Z"
	fill={RED_DEEP}
	opacity="0.5"
/>
<path d="M62 120c-6 8-6 18-8 30-2 18-2 34 0 50h10c-2-26-2-52-2-80Z" fill={RED_DEEP} opacity="0.5" />
<!-- breastplate -->
<path
	d="M104 98c-8 6-12 18-12 32 0 18 4 34 8 46h64c4-12 8-28 8-46 0-14-4-26-12-32-8-4-20-6-28-6s-20 2-28 6Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="1.1"
/>
<path d="M132 92c0 30 0 58 0 84" stroke={INK} stroke-width="0.8" />
<path
	d="M132 96c10 0 22 2 28 6 8 6 12 18 12 30 0 16-4 32-8 44h-32Z"
	fill={STEEL_DEEP}
	opacity="0.35"
/>
<path
	d="M148 98c8 3 14 6 16 12 6 16 4 40-2 66h-12c4-26 4-54-2-78Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M108 112c-4 10-4 22-2 32"
	fill="none"
	stroke={WHITE}
	stroke-width="2.4"
	stroke-linecap="round"
	opacity="0.8"
/>
<g fill={YELLOW} stroke={INK} stroke-width="0.6">
	{#each [[106, 104], [158, 104], [104, 166], [160, 166]] as [rx, ry] (rx * ry)}
		<circle cx={rx} cy={ry} r="1.8" />
	{/each}
</g>
<path d="M100 150c20 4 44 4 64 0" fill="none" stroke={INK} stroke-width="0.7" />
<!-- tassets and belt -->
<path d="M98 174c22 5 46 5 68 0v8c-22 5-46 5-68 0Z" fill={BROWN} stroke={INK} stroke-width="0.9" />
<path d="M96 184c22 5 50 5 72 0l4 16H92Z" fill={STEEL} stroke={INK} stroke-width="1" />
<path d="M96 192c22 5 50 5 72 0" fill="none" stroke={INK} stroke-width="0.7" />
<path d="M150 186l4 14h14l-4-16Z" fill={art.url('hatch')} opacity="0.5" />
<!-- gorget -->
<path
	d="M114 90c10-4 26-4 36 0l2 10c-12-4-28-4-40 0Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M113 96c12-4 28-4 39 0" fill="none" stroke={INK} stroke-width="0.6" />
<!-- sword hilt at the right hip -->
<path d="M180 164l-26 36" stroke={INK} stroke-width="6" stroke-linecap="round" />
<path d="M180 164l-26 36" stroke={BROWN} stroke-width="4" stroke-linecap="round" />
<path d="M170 158l22 16" stroke={INK} stroke-width="4.4" stroke-linecap="round" />
<path d="M170 158l22 16" stroke={YELLOW} stroke-width="2.4" stroke-linecap="round" />
<!-- right arm (viewer's right), hand on the hilt -->
<path
	d="M170 102c14 2 22 12 26 24 4 12 2 24-2 30-6 4-14 2-18-4-2-10-2-22-8-30Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M194 126c4 12 2 24-2 30-3 2-7 2-10 0 6-8 10-18 12-30Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<g stroke={YELLOW} stroke-width="2.6" stroke-linecap="round">
	<path d="M176 108l2 14M186 114l2 14" />
</g>
<path
	d="M164 100c8-6 22-4 28 6l-6 8c-6-6-14-8-22-6Z"
	fill={STEEL}
	stroke={INK}
	stroke-width="0.9"
/>
<path
	d="M196 150c0 10-8 14-16 12l-8-4 2-12 14-2c4 1 8 3 8 6Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1"
/>
<Hand x={180} y={158} pose="grip" rotate={-48} scale={1.05} />
<!-- left arm (viewer's left), hand stretched out -->
<path
	d="M96 102c-14 2-24 12-26 26-2 10 0 18 4 24l18 2c-2-8-2-16 0-24 2-10 4-20 4-28Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1"
/>
<path d="M70 128c-2 10 0 18 4 24l6 1c-4-8-6-16-6-26Z" fill={art.url('hatch')} opacity="0.6" />
<g stroke={YELLOW} stroke-width="2.6" stroke-linecap="round">
	<path d="M84 108l-4 14M92 112l-2 14" />
</g>
<path d="M100 100c-8-6-22-4-28 6l6 8c6-6 14-8 22-6Z" fill={STEEL} stroke={INK} stroke-width="0.9" />
<path
	d="M74 150c-2-8 4-14 12-14l14 2 2 14-16 2c-6 0-10-1-12-4Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1"
/>
<path d="M76 140c0 4 0 10 2 14" fill="none" stroke={WHITE} stroke-width="3" />
<Hand x={86} y={146} pose="open" rotate={6} scale={1.08} />
<Head x={132} y={58} scale={1.25} hair="curly" hairColor={HAIR_BROWN} beard="short">
	{#snippet hat()}
		<path
			d="M-22-17c-4-6 8-15 26-15 18 0 30 5 27 13-3 4-13 6-27 6-14 0-24-1-26-4Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M18-30c8 3 13 7 12 12-2 3-6 4-11 5 3-5 3-11-1-17Z" fill={RED_DEEP} opacity="0.5" />
		<path
			d="M18-30c8 3 13 7 12 12-2 3-6 4-11 5 3-5 3-11-1-17Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<path
			d="M-18-16c8 4 30 4 40-1l.6 3.4c-10 5-33 5-41.4.8Z"
			fill={GREEN_DEEP}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M14-26c4-12 20-18 32-12 6 4 6 12 2 18-1-6-6-9-11-9 4 3 5 7 4 11-4-5-10-6-15-6 2 2 2 5 1 8-4-4-9-6-13-10Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path
			d="M18-26c6-6 16-8 24-4M21-22c6-3 12-2 17 1"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
	{/snippet}
</Head>
