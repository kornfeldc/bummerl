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
		INK,
		RED,
		RED_DEEP,
		STEEL,
		WHITE,
		YELLOW
	} from '../../palette';

	// Eichel-Ober: Wilhelm Tell, crossbow on his shoulder and an arrow in hand.
	const art = useCardArt();
</script>

<!-- jerkin -->
<path
	d="M114 92c-12 4-24 8-32 16l-2 22c3 18 7 34 10 48-2 8-5 16-7 24h94c-2-8-5-16-7-24 3-14 6-30 8-48v-22c-8-8-20-13-32-16Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M150 95c10 3 20 7 28 13v22c-2 18-5 34-8 48 2 8 5 16 7 24h-17c2-32 2-72-10-107Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M130 97c-1 34-1 60 0 80" fill="none" stroke={INK} stroke-width="0.7" />
<g fill="none" stroke={INK} stroke-width="0.6">
	<path d="M98 146c3 10 4 20 3 30M160 146c-2 10-3 20-2 30M112 150c1 8 1 18 0 26" />
</g>
{#each [[106, 124], [117, 128], [143, 128], [154, 124]] as [cx, cy] (cx)}
	<path
		d="M{cx} {cy - 10}c4 5 4 15 0 20-4-5-4-15 0-20Z"
		fill={RED}
		stroke={INK}
		stroke-width="0.8"
	/>
	<path d="M{cx - 1} {cy - 5}v8" stroke={WHITE} stroke-width="1" stroke-linecap="round" />
{/each}
<!-- bandolier -->
<path d="M88 104c28 24 56 52 84 80" fill="none" stroke={INK} stroke-width="14" />
<path d="M88 104c28 24 56 52 84 80" fill="none" stroke={GREEN} stroke-width="11.6" />
<path
	d="M91 108c27 23 54 50 80 76"
	fill="none"
	stroke={GREEN_DEEP}
	stroke-width="3"
	opacity="0.7"
/>
<!-- belt and skirt -->
<path d="M89 175c20 6 62 6 82 0v10c-20 6-62 6-82 0Z" fill={BROWN} stroke={INK} stroke-width="1" />
<path d="M123 177h14v13h-14Z" fill={YELLOW} stroke={INK} stroke-width="1" />
<path d="M127 180h6v7h-6Z" fill="none" stroke={INK} stroke-width="0.8" />
<g stroke={INK} stroke-width="0.6">
	<path d="M97 189l-2 11M109 190l-1 10M151 190l1 10M163 189l2 11" />
</g>
<!-- ruff -->
<path
	d="M110 91c8-6 32-6 40 0 2 5-3 9-10 10-8 2-16 2-22 0-7-1-10-5-8-10Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="0.9"
/>
<path
	d="M115 92l-1 7M121 90v10M127 90v11M133 90v11M139 90v10M145 92l1 7"
	stroke={INK}
	stroke-width="0.55"
/>
<!-- arm holding the arrow (viewer's left) -->
<path
	d="M86 106c-14 2-22 12-22 26 0 12 4 20 10 26 8 10 18 18 26 24l10-14c-6-6-14-16-18-24 0-12 2-24 4-32Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M64 132c0 12 4 20 10 26 8 10 18 18 26 24l3-4c-10-6-20-14-26-24-5-8-8-16-7-26Z"
	fill={art.url('hatch')}
	opacity="0.7"
/>
<g fill="none" stroke={INK} stroke-width="0.6">
	<path d="M67 122c5 3 13 3 19 0M65 138c6 3 14 3 21-1M74 157c5 0 10-3 13-7M84 168c4-1 8-4 10-8" />
</g>
<path d="M98 180c4-8 9-12 15-14l5 6c-5 2-9 6-12 13Z" fill={WHITE} stroke={INK} stroke-width="0.9" />
<path
	d="M100 101c-14-6-34-2-40 20-1 6 0 12 3 16 4-12 12-20 22-24 6-2 11-3 15-3Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
	stroke-linejoin="round"
/>
<path d="M66 118c4-8 10-12 18-14-8 4-14 10-18 18Z" fill={RED_DEEP} opacity="0.5" />
<g fill="none" stroke={WHITE} stroke-width="1.4" stroke-linecap="round">
	<path d="M92 97.6l-2 8.4M83 97.6l-.6 9.6M74.4 101l1.4 9.6M67.4 107.4l3.6 8M62.4 117.4l5 5.4" />
</g>
<!-- arrow -->
<path d="M66 196l88-60" stroke={INK} stroke-width="2.8" stroke-linecap="round" />
<path d="M66 196l88-60" stroke={BROWN} stroke-width="1.3" stroke-linecap="round" />
<path d="M152 137.4l10.6-9.4-3.4 9.6-2.2 3.6Z" fill={STEEL} stroke={INK} stroke-width="0.8" />
<path
	d="M64 189l9-8 4 3-8 9ZM72 201l12-2 1-5-12 2Z"
	fill={RED}
	stroke={INK}
	stroke-width="0.8"
	stroke-linejoin="round"
/>
<Hand x={108} y={165} pose="grip" rotate={-124} scale={1.1} />
<!-- arm holding the crossbow (viewer's right) -->
<path
	d="M170 106c16-4 30 6 36 22 6 12 8 24 2 32-8 4-16-2-20-10-4-10-8-18-18-22Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M206 128c6 12 8 24 2 32-4 2-8 1-11-2 6-8 8-18 9-30Z"
	fill={art.url('hatch')}
	opacity="0.7"
/>
<path
	d="M162 101c14-6 36-2 42 20 1 6 0 12-3 16-4-12-12-20-22-24-6-2-12-3-17-3Z"
	fill={RED}
	stroke={INK}
	stroke-width="1"
	stroke-linejoin="round"
/>
<path d="M198 118c-4-8-10-12-18-14 8 4 14 10 18 18Z" fill={RED_DEEP} opacity="0.5" />
<g fill="none" stroke={WHITE} stroke-width="1.4" stroke-linecap="round">
	<path
		d="M170 97.6l2 8.4M179 97.6l.6 9.6M187.6 101l-1.4 9.6M194.6 107.4l-3.6 8M199.6 117.4l-5 5.4"
	/>
</g>
<!-- crossbow -->
<path d="M148 196l55-132" stroke={INK} stroke-width="9" stroke-linecap="round" />
<path d="M148 196l55-132" stroke={BROWN} stroke-width="6.6" stroke-linecap="round" />
<path d="M151 186l49-117" stroke={BROWN_DEEP} stroke-width="1.2" />
<path d="M203 64l4-10" stroke={INK} stroke-width="5" stroke-linecap="round" />
<path d="M203 64l4-10" stroke={BROWN} stroke-width="3" stroke-linecap="round" />
<path d="M205.2 53.6a4.4 4.4 0 1 1 3.4 1.4" fill="none" stroke={INK} stroke-width="1.6" />
<path
	d="M176.8 59.4Q205.3 58.5 224.6 79.6"
	fill="none"
	stroke={INK}
	stroke-width="4.6"
	stroke-linecap="round"
/>
<path
	d="M176.8 59.4Q205.3 58.5 224.6 79.6"
	fill="none"
	stroke={STEEL}
	stroke-width="2.6"
	stroke-linecap="round"
/>
<path d="M177.4 61l14 30.6 32.4-10.6" fill="none" stroke={INK} stroke-width="0.7" />
<path d="M191 88l-1.6 7 5 1.6" fill="none" stroke={INK} stroke-width="1.2" />
<path
	d="M212 150c-4 10-14 12-22 6l-10-12 10-14c8 6 16 12 22 20Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="1"
/>
<path d="M212 150c-4 10-14 12-22 6l-3-4c8 2 18 0 25-2Z" fill={art.url('hatch')} opacity="0.7" />
<path d="M176 140l8-14 7 4-7 14Z" fill={WHITE} stroke={INK} stroke-width="0.9" />
<Hand x={174} y={130} pose="grip" rotate={23} scale={1.1} />
<Head x={130} y={58} scale={1.25} hair="curly" hairColor="#5b3a22" beard="full">
	{#snippet hat()}
		<path
			d="M-22-17c-4-6 8-15 26-15 18 0 30 5 27 13-3 4-13 6-27 6-14 0-24-1-26-4Z"
			fill={BLUE}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M14-31c10 2 18 6 17 12-3 4-11 6-21 6 4-5 6-11 4-18Z" fill={BLUE_DEEP} opacity="0.5" />
		<path
			d="M18-30c8 3 13 7 12 12-2 3-6 4-11 5 3-5 3-11-1-17Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<g fill="none" stroke={INK} stroke-width="0.5">
			<path d="M-14-24c4-3 8-5 13-6M-4-20c3-5 7-9 12-11M8-18c2-5 5-10 9-13" />
		</g>
		<path
			d="M-18-16c8 4 30 4 40-1l.6 3.4c-10 5-33 5-41.4.8Z"
			fill={BLUE_DEEP}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M18-25c8-8 22-8 30-1-5 0-9 1-12 3 4 0 8 2 9 6-7-4-15-4-22-4Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M21-24c7-3 15-2 22 2M23-21c6 0 13 1 18 4"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
	{/snippet}
</Head>
