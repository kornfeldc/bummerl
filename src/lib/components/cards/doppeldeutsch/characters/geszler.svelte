<script lang="ts">
	import { useCardArt } from '../../context';
	import Falcon from '../../parts/falcon.svelte';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE,
		FUR,
		GREEN,
		HAIR_BROWN,
		INK,
		RED,
		RED_DEEP,
		STEEL,
		YELLOW,
		YELLOW_DEEP
	} from '../../palette';

	// Herz-Ober: Hermann Geszler, the governor, in a fur-lined mantle with his falcon.
	const art = useCardArt();
</script>

<!-- mantle -->
<path
	d="M112 92c-16 4-30 10-38 18-6 20-8 54-6 90h126c2-36 0-70-6-90-8-8-22-14-38-18Z"
	fill={RED}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M172 104c8 3 12 5 16 6 6 20 8 54 6 90h-20c4-30 4-64-2-96Z"
	fill={RED_DEEP}
	opacity="0.45"
/>
<path
	d="M172 104c8 3 12 5 16 6 6 20 8 54 6 90h-20c4-30 4-64-2-96Z"
	fill={art.url('hatch')}
	opacity="0.5"
/>
<!-- doublet -->
<path
	d="M110 100h42c5 30 6 64 4 100h-50c-2-36-1-70 4-100Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1"
/>
<path d="M142 100h10c5 30 6 64 4 100h-12c2-34 1-68-2-100Z" fill={art.url('hatch')} opacity="0.55" />
<g fill={YELLOW} stroke={INK} stroke-width="0.7">
	{#each [150, 164, 178, 192] as by (by)}
		<circle cx="131" cy={by} r="2.2" />
	{/each}
</g>
<path d="M131 146v52" stroke={INK} stroke-width="0.6" />
<!-- ermine lapels and collar -->
<g stroke={INK} stroke-width="0.95">
	<path d="M112 94c-9 18-12 54-10 106h14c-2-46 0-78 8-104Z" fill={FUR} />
	<path d="M150 94c9 18 12 54 10 106h-14c2-46 0-78-8-104Z" fill={FUR} />
	<path d="M112 94c-9 18-12 54-10 106h14c-2-46 0-78 8-104Z" fill={art.url('ermine')} />
	<path d="M150 94c9 18 12 54 10 106h-14c2-46 0-78-8-104Z" fill={art.url('ermine')} />
	<path
		d="M80 106c14-12 34-16 52-16 18 0 38 4 52 16-2 6-6 10-10 12-12-8-28-12-42-12s-30 4-42 12c-4-2-8-6-10-12Z"
		fill={FUR}
	/>
	<path
		d="M80 106c14-12 34-16 52-16 18 0 38 4 52 16-2 6-6 10-10 12-12-8-28-12-42-12s-30 4-42 12c-4-2-8-6-10-12Z"
		fill={art.url('ermine')}
	/>
</g>
<!-- gold chain -->
<path
	d="M114 108c4 18 10 30 17 34 7-4 13-16 17-34"
	fill="none"
	stroke={INK}
	stroke-width="3.6"
	stroke-dasharray="3 1.2"
/>
<path
	d="M114 108c4 18 10 30 17 34 7-4 13-16 17-34"
	fill="none"
	stroke={YELLOW}
	stroke-width="2.2"
	stroke-dasharray="3 1.2"
/>
<circle cx="131" cy="146" r="5" fill={YELLOW} stroke={INK} stroke-width="0.9" />
<circle cx="131" cy="146" r="2.2" fill={RED} stroke={INK} stroke-width="0.6" />
<!-- sword at the right hip -->
<path d="M190 160l-34 40" stroke={INK} stroke-width="6.4" stroke-linecap="round" />
<path d="M190 160l-34 40" stroke={RED_DEEP} stroke-width="4.2" stroke-linecap="round" />
<path d="M177 158l24 18" stroke={INK} stroke-width="4.6" stroke-linecap="round" />
<path d="M177 158l24 18" stroke={YELLOW} stroke-width="2.6" stroke-linecap="round" />
<!-- right arm in a wide mantle sleeve, hand on the pommel -->
<path
	d="M172 106c16 2 26 14 28 30 2 10 0 18-4 24-6 2-14 0-20-4-2-10-4-22-12-34Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M199 132c1 10 0 18-3 24-4 1-8 1-11-1 8-6 12-14 14-23Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M178 118c6 8 10 16 12 26M186 114c6 10 8 20 8 30"
	fill="none"
	stroke={INK}
	stroke-width="0.6"
/>
<path d="M174 152c8 6 18 6 26 2l1 10c-8 5-20 5-28-1Z" fill={FUR} stroke={INK} stroke-width="0.9" />
<path d="M174 152c8 6 18 6 26 2l1 10c-8 5-20 5-28-1Z" fill={art.url('ermine')} />
<circle cx="188" cy="166" r="4" fill={YELLOW} stroke={INK} stroke-width="0.9" />
<Hand x={190} y={168} pose="rest" rotate={-24} scale={1.05} />
<!-- left arm raised, gloved, carrying the falcon -->
<path
	d="M90 106c-16 4-24 18-24 36 0 12 4 22 12 26 8 2 14-2 18-8l-4-30c0-10 0-18-2-24Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M66 142c0 12 4 22 12 26 4 1 8 0 11-2-8-6-14-16-16-30Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M74 126c6 2 12 2 16 0M70 146c6 2 12 1 18-2" fill="none" stroke={INK} stroke-width="0.6" />
<path d="M72 160c6 10 18 10 26 2l12-18-12-10-14 14Z" fill={RED} stroke={INK} stroke-width="1" />
<path
	d="M90 132c6-4 14-2 18 4l2 14c-6 2-12 0-16-4Z"
	fill={YELLOW_DEEP}
	stroke={INK}
	stroke-width="0.9"
/>
<path d="M94 136l10 10M92 142l8 6" fill="none" stroke={INK} stroke-width="0.5" />
<Hand x={98} y={128} pose="grip" rotate={-90} scale={1.05} glove />
<Falcon x={98} y={118} scale={1.05} />
<Head x={132} y={58} scale={1.25} hair="long" hairColor={HAIR_BROWN} beard="pointed">
	{#snippet hat()}
		<path
			d="M-22-17c-4-6 8-15 26-15 18 0 30 5 27 13-3 4-13 6-27 6-14 0-24-1-26-4Z"
			fill={BLUE}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M18-30c8 3 13 7 12 12-2 3-6 4-11 5 3-5 3-11-1-17Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<path
			d="M-18-16c8 4 30 4 40-1l.6 3.4c-10 5-33 5-41.4.8Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M8-26c6-12 22-16 32-10 6 4 7 12 4 18-2-6-7-9-12-9 4 3 6 7 5 11-4-5-10-7-15-7 2 2 3 5 2 8-4-5-10-7-16-11Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path
			d="M12-26c6-6 16-8 24-4M16-22c6-3 12-3 18 0M20-18c4 0 8 2 10 4"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
		<circle cx="18" cy="-17" r="2.4" fill={STEEL} stroke={INK} stroke-width="0.6" />
	{/snippet}
</Head>
