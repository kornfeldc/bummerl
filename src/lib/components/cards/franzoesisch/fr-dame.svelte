<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { useCardArt } from '../context';
	import {
		BLUE,
		GREEN,
		GREEN_DEEP,
		HAIR_BLOND,
		HAIR_BROWN,
		HAIR_DARK,
		INK,
		RED,
		RED_DEEP,
		WHITE,
		YELLOW
	} from '../palette';
	import Hand from '../parts/hand.svelte';
	import Head from '../parts/head.svelte';

	/** French Dame: small crown and veil, holding a rose, fan, lily or tulip. */
	let { suit }: { suit: Suit } = $props();

	const art = useCardArt();
	const looks = {
		herz: { gown: BLUE, panel: RED, sleeve: YELLOW, hair: HAIR_BLOND, item: 'rose' },
		schelle: { gown: RED, panel: YELLOW, sleeve: BLUE, hair: HAIR_BROWN, item: 'fan' },
		gruen: { gown: GREEN, panel: RED, sleeve: YELLOW, hair: HAIR_DARK, item: 'lily' },
		eichel: { gown: YELLOW, panel: BLUE, sleeve: RED, hair: HAIR_BROWN, item: 'tulip' }
	} as const;
	const look = $derived(looks[suit]);
</script>

<g transform="matrix(1.14 0 0 0.94 -17.5 12)">
	<!-- gown -->
	<path
		d="M106 98c-12 4-22 10-28 18-4 26-6 56-6 88h106c0-32-2-62-6-88-6-8-16-14-28-18Z"
		fill={look.gown}
		stroke={INK}
		stroke-width="1.1"
	/>
	<path
		d="M160 104c6 4 10 8 12 12 4 26 6 56 6 88h-14c0-34-2-66-4-100Z"
		fill={art.url('hatch')}
		opacity="0.55"
	/>
	<!-- square neckline and stomacher -->
	<path d="M104 104h42l-2 14h-38Z" fill="#fbe7d6" stroke={INK} stroke-width="0.9" />
	<path d="M106 118h38l-10 86h-18Z" fill={look.panel} stroke={INK} stroke-width="1" />
	<g fill={YELLOW} stroke={INK} stroke-width="0.45">
		{#each [128, 146, 164, 182] as sy (sy)}
			<circle cx="125" cy={sy} r="2.4" />
			<path d="M118 {sy + 6}h14" stroke={YELLOW} stroke-width="1.4" />
		{/each}
	</g>
	<path d="M106 118h38" stroke={YELLOW} stroke-width="3" />
	<path d="M106 118h38" stroke={INK} stroke-width="0.5" stroke-dasharray="1.6 2" />
	<g fill={WHITE} stroke={INK} stroke-width="0.45">
		{#each [-14, -9, -4, 1, 6, 11, 16] as dx (dx)}
			<circle cx={125 + dx} cy={106 + Math.abs(dx) * -0.12 + 4} r="1.6" />
		{/each}
	</g>
	<circle cx="125" cy="114" r="2.8" fill={RED} stroke={INK} stroke-width="0.6" />
	<!-- puffed sleeves -->
	<path
		d="M86 106c-14 2-22 14-22 28 0 10 4 18 10 22l14-2c-2-6-2-14 0-20 2-10 2-20-2-28Z"
		fill={look.sleeve}
		stroke={INK}
		stroke-width="1"
	/>
	<path d="M64 134c0 10 4 18 10 22l6-1c-6-6-10-12-12-20Z" fill={art.url('hatch')} opacity="0.6" />
	<g stroke={look.gown} stroke-width="2.6" stroke-linecap="round">
		<path d="M76 112l-2 14M70 128v12M82 140l2 10" />
	</g>
	<path
		d="M74 152c6 4 14 4 20 0l2 8c-8 4-16 4-22 0Z"
		fill={WHITE}
		stroke={INK}
		stroke-width="0.8"
	/>
	<path
		d="M164 106c14 2 22 14 22 28 0 10-4 18-10 22l-14-2c2-6 2-14 0-20-2-10-2-20 2-28Z"
		fill={look.sleeve}
		stroke={INK}
		stroke-width="1"
	/>
	<path d="M186 134c0 10-4 18-10 22l-6-1c6-6 10-12 12-20Z" fill={art.url('hatch')} opacity="0.6" />
	<g stroke={look.gown} stroke-width="2.6" stroke-linecap="round">
		<path d="M174 112l2 14M180 128v12M168 140l-2 10" />
	</g>
	<path
		d="M156 152c6 4 14 4 20 0l2 8c-8 4-16 4-22 0Z"
		fill={WHITE}
		stroke={INK}
		stroke-width="0.8"
	/>
	<!-- the attribute, raised in the hand on the viewer's left -->
	{#if look.item === 'rose'}
		<path d="M90 140c-4-14-6-26-4-38" fill="none" stroke={GREEN_DEEP} stroke-width="1.6" />
		<path d="M88 122c-6-2-10 0-12 4 6 2 10 0 12-4Z" fill={GREEN} stroke={INK} stroke-width="0.6" />
		<circle cx="86" cy="98" r="7" fill={RED} stroke={INK} stroke-width="0.8" />
		<path
			d="M83 96c2-3 6-3 7 1-1 3-5 4-7 1ZM80 100c2 3 8 4 12 0"
			fill="none"
			stroke={RED_DEEP}
			stroke-width="0.9"
		/>
	{:else if look.item === 'fan'}
		<path d="M90 138l-22-34c10-8 26-8 36 0Z" fill={WHITE} stroke={INK} stroke-width="0.8" />
		<path
			d="M90 138l-18-32M90 138l-9-35M90 138l1-35M90 138l9-33"
			fill="none"
			stroke={INK}
			stroke-width="0.5"
		/>
		<path d="M70 106c10-6 24-6 32 0" fill="none" stroke={RED} stroke-width="3" />
	{:else if look.item === 'lily'}
		<path d="M90 140c-2-14-2-28 0-42" fill="none" stroke={GREEN_DEEP} stroke-width="1.6" />
		<path d="M90 118c-6-4-10-2-12 2 6 2 10 2 12-2Z" fill={GREEN} stroke={INK} stroke-width="0.6" />
		<path
			d="M90 100c-6-4-10-10-8-16 4 2 6 6 8 10 2-6 4-10 6-12 2 6 0 12-2 16 4-4 8-6 12-6-2 6-8 10-16 8Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path d="M90 98l-2-8M91 98l3-7" stroke={YELLOW} stroke-width="1" />
	{:else}
		<path d="M90 140c-4-14-4-26-2-38" fill="none" stroke={GREEN_DEEP} stroke-width="1.6" />
		<path d="M89 124c-8-6-12-2-14 2 6 2 10 2 14-2Z" fill={GREEN} stroke={INK} stroke-width="0.6" />
		<path
			d="M80 100c-2-8 2-12 4-14 2 2 3 4 4 6 1-2 2-4 4-6 2 2 6 6 4 14-2 4-14 4-16 0Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path d="M88 92v10" stroke={RED} stroke-width="1" />
	{/if}
	<Hand x={90} y={142} pose="grip" rotate={-90} scale={0.9} />
	<Hand x={164} y={170} pose="rest" rotate={30} scale={0.9} flip />
</g>
<Head x={125} y={70} scale={1.22} female hair="long" hairColor={look.hair}>
	{#snippet behind()}
		<path
			d="M10-30c14 4 22 20 22 40 0 20-4 34-6 44h-12c4-14 6-30 4-44-2-14-6-28-8-40Z"
			fill={WHITE}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path d="M22-6c4 12 4 30 0 48" fill="none" stroke={INK} stroke-width="0.5" />
	{/snippet}
	{#snippet hat()}
		<path
			d="M-12-16l-1-12 5 6 3-10 5 8 4-10 4 10 5-8 3 10 5-6-1 12c-10 3-22 3-32 0Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path
			d="M-13-19c10 3 22 3 33 0v4c-11 3-23 3-33 0Z"
			fill={YELLOW}
			stroke={INK}
			stroke-width="0.7"
		/>
		<circle cx="3" cy="-17" r="1.8" fill={RED} stroke={INK} stroke-width="0.5" />
		<g fill={WHITE} stroke={INK} stroke-width="0.5">
			<circle cx="-12" cy="-29" r="1.4" />
			<circle cx="-5" cy="-33" r="1.4" />
			<circle cx="3" cy="-34" r="1.4" />
			<circle cx="11" cy="-33" r="1.4" />
			<circle cx="18" cy="-29" r="1.4" />
		</g>
	{/snippet}
</Head>
