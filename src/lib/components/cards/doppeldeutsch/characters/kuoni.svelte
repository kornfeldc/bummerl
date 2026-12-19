<script lang="ts">
	import { useCardArt } from '../../context';
	import Hand from '../../parts/hand.svelte';
	import Head from '../../parts/head.svelte';
	import {
		BLUE,
		BLUE_DEEP,
		BROWN,
		BROWN_DEEP,
		HAIR_BROWN,
		INK,
		RED,
		RED_DEEP,
		SKIN,
		WHITE,
		YELLOW
	} from '../../palette';

	// Herz-Unter: Kuoni the herdsman, both hands on his crook.
	const art = useCardArt();
</script>

<!-- smock -->
<path
	d="M112 94c-14 4-26 8-32 16-4 22-4 48 0 70l-4 20h108l-4-20c4-22 4-48 0-70-6-8-18-12-32-16Z"
	fill={BLUE}
	stroke={INK}
	stroke-width="1.1"
/>
<path
	d="M156 98c12 4 20 8 24 12 4 22 4 48 0 70l4 20h-18c4-34 2-70-10-102Z"
	fill={BLUE_DEEP}
	opacity="0.4"
/>
<path
	d="M156 98c12 4 20 8 24 12 4 22 4 48 0 70l4 20h-18c4-34 2-70-10-102Z"
	fill={art.url('hatch')}
	opacity="0.55"
/>
<path
	d="M114 94l16 26 16-26"
	fill={WHITE}
	stroke={INK}
	stroke-width="0.9"
	stroke-linejoin="round"
/>
<path d="M112 93l18 30 18-30" fill="none" stroke={YELLOW} stroke-width="3" />
<path d="M112 93l18 30 18-30" fill="none" stroke={INK} stroke-width="0.6" />
<g fill="none" stroke={INK} stroke-width="0.6">
	<path d="M98 130c2 14 2 30 0 44M120 134c0 14 0 28-2 42M150 136c2 12 2 26 0 40" />
</g>
<!-- strap and pouch -->
<path d="M162 98c-20 30-44 58-70 80" fill="none" stroke={INK} stroke-width="7.4" />
<path d="M162 98c-20 30-44 58-70 80" fill="none" stroke={BROWN} stroke-width="5.4" />
<path d="M84 172c8-4 20-4 26 2l-2 20c-8 4-18 4-24-2Z" fill={BROWN} stroke={INK} stroke-width="1" />
<path
	d="M84 172c8-4 20-4 26 2l-1 8c-8-4-18-4-25 0Z"
	fill={BROWN_DEEP}
	stroke={INK}
	stroke-width="0.8"
/>
<path d="M86 174l2 8M96 174v8M106 175l-1 8" stroke={YELLOW} stroke-width="1" />
<!-- belt -->
<path d="M80 176c24 5 76 5 100 0v9c-24 5-76 5-100 0Z" fill={RED} stroke={INK} stroke-width="1" />
<path d="M80 181c24 5 76 5 100 0v4c-24 5-76 5-100 0Z" fill={RED_DEEP} opacity="0.6" />
<!-- arm on the viewer's right, holding the crook high -->
<path
	d="M170 106c14 0 26 8 32 22 4 10 6 20 2 28-6 4-14 0-18-6-4-10-8-20-18-28Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M202 128c4 10 6 20 2 28-3 2-6 2-9 0 4-8 6-18 7-28Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path
	d="M176 116c8 4 16 10 20 18M182 112c6 4 12 10 16 18"
	fill="none"
	stroke={INK}
	stroke-width="0.55"
/>
<path
	d="M190 136c6 2 10 6 12 12M184 142c6 2 10 6 12 12"
	fill="none"
	stroke={RED}
	stroke-width="2.4"
/>
<!-- crook -->
<path d="M176 200l7-170" stroke={INK} stroke-width="6.2" stroke-linecap="round" />
<path d="M176 200l7-170" stroke={BROWN} stroke-width="4.2" stroke-linecap="round" />
<path
	d="M183 34c-1-14 8-22 17-20 8 2 10 10 6 16-2 4-7 4-8 1"
	fill="none"
	stroke={INK}
	stroke-width="6.2"
	stroke-linecap="round"
/>
<path
	d="M183 34c-1-14 8-22 17-20 8 2 10 10 6 16-2 4-7 4-8 1"
	fill="none"
	stroke={BROWN}
	stroke-width="4.2"
	stroke-linecap="round"
/>
<path d="M178.6 190l6-150" stroke={BROWN_DEEP} stroke-width="0.9" />
<path
	d="M206 148c-2 8-10 10-16 6l-10-6 6-12 14 2c4 2 6 6 6 10Z"
	fill={SKIN}
	stroke={INK}
	stroke-width="1"
/>
<path d="M206 148c-2 8-10 10-16 6l-4-2c8 0 14-2 20-6Z" fill={art.url('hatch-fine')} opacity="0.7" />
<Hand x={180} y={140} pose="grip" rotate={182} scale={1.08} />
<!-- arm on the viewer's left, reaching across to the crook -->
<path
	d="M90 106c-14 4-20 16-20 32 0 14 4 26 12 34 8 4 18 2 22-6l-6-24c-2-10 0-24-8-36Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path
	d="M70 138c0 14 4 26 12 34 4 2 9 2 13 0-10-8-16-20-18-34Z"
	fill={art.url('hatch')}
	opacity="0.6"
/>
<path d="M74 128c6 2 12 2 18-1M72 146c6 2 12 1 18-3" fill="none" stroke={INK} stroke-width="0.55" />
<path
	d="M80 158c6-6 18-8 26-2l2 20c-8 6-20 6-26 0-4-6-4-12-2-18Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="1"
/>
<path d="M80 172c6 6 18 6 26 0l1 4c-8 6-20 6-26 0Z" fill={art.url('hatch')} opacity="0.6" />
<path d="M84 160c6 2 14 2 22-2M82 168c8 3 16 3 24-1" fill="none" stroke={RED} stroke-width="2.4" />
<path
	d="M104 160c20 0 44 2 66 4l1 12c-22 2-46 2-66 0-4-4-4-12-1-16Z"
	fill={SKIN}
	stroke={INK}
	stroke-width="1"
/>
<path d="M106 172c22 2 44 2 64 0v4c-22 2-46 2-66 0Z" fill={art.url('hatch-fine')} opacity="0.7" />
<path d="M120 163c10 1 22 1 32 2" fill="none" stroke={INK} stroke-width="0.5" />
<Hand x={176} y={169} pose="grip" rotate={182} scale={1.08} />
<Head x={128} y={60} scale={1.22} hair="short" hairColor={HAIR_BROWN} beard="short">
	{#snippet hat()}
		<path
			d="M-15-14c-1-10 4-18 14-20 12-2 24 0 30 8 4 6 4 14 1 20-1 2-4 2-5 0 0-6-3-11-8-13-8 4-22 6-32 5Z"
			fill={RED}
			stroke={INK}
			stroke-width="0.85"
		/>
		<path
			d="M14-32c8 2 14 6 16 12 2 4 1 10-1 14-1-6-5-12-11-14Z"
			fill={art.url('hatch')}
			opacity="0.55"
		/>
		<path d="M-6-31c4 4 6 10 6 16M6-33c4 4 8 10 8 16" fill="none" stroke={INK} stroke-width="0.5" />
		<path
			d="M-16-15c10 4 26 4 36-1l1 4.4c-10 5-27 5-37 1Z"
			fill={RED_DEEP}
			stroke={INK}
			stroke-width="0.75"
		/>
		<path d="M28-4l-1 5 3 1 1-5Z" fill={YELLOW} stroke={INK} stroke-width="0.6" />
	{/snippet}
</Head>
