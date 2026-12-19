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
		WHITE,
		YELLOW
	} from '../../palette';

	// Schelle-Ober: Stüssi the field warden, longbow at his side and quiver on his back.
	const art = useCardArt();
</script>

<!-- quiver behind the shoulder -->
<path d="M84 112l10-32 12 4-8 32Z" fill={BROWN} stroke={INK} stroke-width="1" />
<g stroke={INK} stroke-width="0.9">
	<path d="M92 82l2-14M98 84l4-13M88 80l-1-14" />
	<path d="M90 70l4-8 3 9ZM96 72l7-6 1 9ZM84 68l2-8 3 8Z" fill={RED} />
</g>
<!-- doublet -->
<path
	d="M112 94c-12 4-24 8-30 16l-2 24c2 16 6 30 10 44l-4 22h92l-4-22c4-14 8-28 10-44l-2-24c-6-8-18-12-30-16Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M154 97c12 4 18 8 22 13l2 24c-2 16-6 30-10 44l4 22h-16c4-34 4-70-2-103Z"
	fill={BLUE_DEEP}
	opacity="0.4"
/>
<path
	d="M154 97c12 4 18 8 22 13l2 24c-2 16-6 30-10 44l4 22h-16c4-34 4-70-2-103Z"
	fill={art.url('hatch')}
	opacity="0.55"
/>
<g fill={YELLOW} stroke={INK} stroke-width="0.8">
	{#each [112, 126, 140, 154] as by (by)}
		<path d="M110 {by}c6-3 34-3 40 0v5c-6-3-34-3-40 0Z" />
	{/each}
</g>
<path d="M130 98v80" stroke={INK} stroke-width="0.6" />
<!-- belt -->
<path d="M88 172c22 5 62 5 84 0v10c-22 5-62 5-84 0Z" fill={BROWN} stroke={INK} stroke-width="1" />
<path d="M124 173h12v12h-12Z" fill={YELLOW} stroke={INK} stroke-width="0.9" />
<g stroke={INK} stroke-width="0.6">
	<path d="M96 186l-2 14M110 187l-1 13M150 187l1 13M164 186l2 14" />
</g>
<!-- quiver strap -->
<path d="M100 100c22 24 48 50 72 72" fill="none" stroke={INK} stroke-width="7" />
<path d="M100 100c22 24 48 50 72 72" fill="none" stroke={BROWN} stroke-width="5" />
<!-- collar -->
<path
	d="M112 92c10-5 26-5 36 0l-2 8c-10-3-22-3-32 0Z"
	fill={WHITE}
	stroke={INK}
	stroke-width="0.9"
/>
<!-- arm akimbo (viewer's left) -->
<path
	d="M92 104c-14 2-22 12-24 26-2 10 0 18 4 24 8 8 18 14 28 20l6-12c-8-4-16-10-20-18 0-12 4-24 6-40Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M68 130c-2 10 0 18 4 24 8 8 18 14 28 20l2-4c-12-6-22-14-28-24-3-5-4-10-6-16Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<g stroke={RED} stroke-width="2.6" stroke-linecap="round">
	<path d="M80 112l-2 14M74 128l-1 12M86 146l-6 8" />
</g>
<g fill="none" stroke={INK} stroke-width="0.55">
	<path d="M84 108l-3 18M76 132l1 12M92 150l-6 8" />
</g>
<Hand x={106} y={172} pose="rest" rotate={-70} scale={1.05} />
<!-- bow (viewer's right) -->
<path d="M190 16q22 92 6 188" fill="none" stroke={INK} stroke-width="6.4" stroke-linecap="round" />
<path
	d="M190 16q22 92 6 188"
	fill="none"
	stroke={BROWN}
	stroke-width="4.4"
	stroke-linecap="round"
/>
<path d="M192 22q18 88 5 176" fill="none" stroke={BROWN_DEEP} stroke-width="0.9" />
<path d="M189 18l-5 186" stroke={INK} stroke-width="0.7" />
<!-- arm holding the bow (viewer's right) -->
<path
	d="M168 104c14-2 28 6 36 18 6 8 8 16 6 22-6 4-14 2-20-2-4-8-10-16-22-20Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M204 122c6 8 8 16 6 22-3 2-7 2-10 1 4-6 5-14 4-23Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<g stroke={RED} stroke-width="2.6" stroke-linecap="round">
	<path d="M180 108l4 12M192 114l2 12" />
</g>
<path
	d="M212 140c0 8-6 12-14 10l-8-4 2-12 12 0c4 1 8 3 8 6Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<Hand x={198} y={134} pose="grip" rotate={-4} scale={1.06} />
<Head x={132} y={58} scale={1.25} hair="short" hairColor={HAIR_BLOND} beard="moustache">
	{#snippet hat()}
		<path
			d="M-24-14c6-6 20-6 26-6 14 0 26 1 30 6-6 4-24 4-30 4-12 0-22-1-26-4Z"
			fill={GREEN}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M-14-16c-2-12 6-20 17-20 11 0 18 8 16 20-10 3-24 3-33 0Z"
			fill={GREEN}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path d="M10-35c6 3 9 10 9 19-4 1-8 1-12 1 2-6 4-13 3-20Z" fill={GREEN_DEEP} opacity="0.5" />
		<path
			d="M10-35c6 3 9 10 9 19-4 1-8 1-12 1 2-6 4-13 3-20Z"
			fill={art.url('hatch')}
			opacity="0.5"
		/>
		<path
			d="M-14-17c10 3 24 3 33 0l.6 3.4c-10 3-24 3-34 0Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.7"
		/>
		<path
			d="M-12-18c-6-8-6-18 0-24 2 6 4 10 8 14-2-6-2-10 0-14 4 6 6 12 4 20Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path
			d="M-10-22c-2-5-2-10 0-15M-6-21c0-4 0-8 2-11"
			fill="none"
			stroke={INK}
			stroke-width="0.45"
		/>
	{/snippet}
</Head>
