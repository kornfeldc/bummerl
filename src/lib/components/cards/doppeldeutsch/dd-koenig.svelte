<script lang="ts">
	import type { Suit } from '$lib/schnapsen/cards';
	import { useCardArt } from '../context';
	import DoubleHeaded from '../double-headed.svelte';
	import {
		BLUE,
		BROWN,
		FUR,
		GREEN,
		HAIR_BLOND,
		HAIR_BROWN,
		HAIR_DARK,
		HAIR_GREY,
		INK,
		RED,
		WHITE,
		YELLOW
	} from '../palette';
	import Crown from '../parts/crown.svelte';
	import Hand from '../parts/hand.svelte';
	import Head from '../parts/head.svelte';
	import Horse from '../parts/horse.svelte';
	import SuitSign from '../suit-sign.svelte';

	/** König: a crowned rider with sceptre, unnamed, with the suit sign in the upper corner. */
	let { suit }: { suit: Suit } = $props();

	const art = useCardArt();
	const looks = {
		herz: { robe: GREEN, cape: RED, coat: WHITE, mane: '#d9d2c2', hair: HAIR_BROWN, cloth: BLUE },
		schelle: {
			robe: RED,
			cape: BLUE,
			coat: '#6b4226',
			mane: HAIR_DARK,
			hair: HAIR_DARK,
			cloth: GREEN
		},
		gruen: {
			robe: YELLOW,
			cape: RED,
			coat: '#e4e0d6',
			mane: '#8f8a80',
			hair: HAIR_GREY,
			cloth: BLUE
		},
		eichel: {
			robe: BLUE,
			cape: RED,
			coat: '#a8642e',
			mane: '#4a2c16',
			hair: HAIR_BLOND,
			cloth: YELLOW
		}
	};
	const look = $derived(looks[suit]);
</script>

<DoubleHeaded clip="dd-half">
	<!-- cape flowing behind -->
	<path
		d="M186 100c22 6 36 30 42 62 2 14 2 28 2 40h-56Z"
		fill={look.cape}
		stroke={INK}
		stroke-width="1.1"
	/>
	<path
		d="M214 130c8 14 12 30 14 50v22h-14c2-24 2-48 0-72Z"
		fill={art.url('hatch')}
		opacity="0.6"
	/>
	<!-- saddle cloth -->
	<path d="M150 184c28-4 56-6 88-4v24h-88Z" fill={look.cloth} stroke={INK} stroke-width="1" />
	<path d="M152 190c28-4 56-6 86-4" fill="none" stroke={YELLOW} stroke-width="3" />
	<path
		d="M152 190c28-4 56-6 86-4"
		fill="none"
		stroke={INK}
		stroke-width="0.5"
		stroke-dasharray="2 3"
	/>
	<g transform="translate(0 8)">
		<!-- robe -->
		<path
			d="M136 92c-14 4-24 12-30 20l-2 88h104c4-40 0-74-12-92-10-10-22-14-32-16Z"
			fill={look.robe}
			stroke={INK}
			stroke-width="1.1"
		/>
		<path
			d="M180 100c10 4 14 6 16 8 12 18 16 52 12 92h-16c4-34 0-70-12-100Z"
			fill={art.url('hatch')}
			opacity="0.55"
		/>
		<path d="M150 110v80M140 120c0 20 2 40 0 70" fill="none" stroke={INK} stroke-width="0.6" />
		<g fill={YELLOW} stroke={INK} stroke-width="0.6">
			{#each [124, 140, 156, 172] as by (by)}
				<circle cx="152" cy={by} r="2" />
			{/each}
		</g>
		<!-- ermine collar -->
		<path
			d="M118 104c10-10 24-14 38-14s28 4 38 14c-2 8-6 12-12 14-8-8-18-12-26-12s-20 4-28 12c-6-2-9-6-10-14Z"
			fill={FUR}
			stroke={INK}
			stroke-width="0.95"
		/>
		<path
			d="M118 104c10-10 24-14 38-14s28 4 38 14c-2 8-6 12-12 14-8-8-18-12-26-12s-20 4-28 12c-6-2-9-6-10-14Z"
			fill={art.url('ermine')}
		/>
		<!-- sceptre arm (viewer's right) -->
		<path
			d="M184 106c16 0 28 10 34 24 4 10 4 18-2 22-8 2-16-2-20-8-4-8-6-16-12-22Z"
			fill={look.robe}
			stroke={INK}
			stroke-width="1"
		/>
		<path
			d="M216 128c4 10 4 18-2 22-4 1-8 0-10-2 6-6 10-12 12-20Z"
			fill={art.url('hatch')}
			opacity="0.6"
		/>
		<path
			d="M190 104c-2-2 10-8 20 0 6 6 6 14 4 18-4-8-12-12-24-18Z"
			fill={look.cape}
			stroke={INK}
			stroke-width="0.9"
		/>
		<path d="M190 30v152" stroke={INK} stroke-width="5" stroke-linecap="round" />
		<path d="M190 30v152" stroke={YELLOW} stroke-width="3" stroke-linecap="round" />
		<path d="M191 40v136" stroke={BROWN} stroke-width="0.6" />
		<circle cx="190" cy="30" r="6" fill={YELLOW} stroke={INK} stroke-width="0.9" />
		<path d="M190 24v-10M185 18h10" stroke={INK} stroke-width="3.2" stroke-linecap="round" />
		<path d="M190 24v-10M185 18h10" stroke={YELLOW} stroke-width="1.6" stroke-linecap="round" />
		<path d="M184 66h12l-2 6h-8Z" fill={YELLOW} stroke={INK} stroke-width="0.8" />
		<path
			d="M210 148c-2 6-8 8-14 6l-6-4 4-10 10-2c4 2 6 6 6 10Z"
			fill={FUR}
			stroke={INK}
			stroke-width="0.9"
		/>
		<path d="M210 148c-2 6-8 8-14 6l-6-4 4-10 10-2c4 2 6 6 6 10Z" fill={art.url('ermine')} />
		<Hand x={190} y={142} pose="grip" rotate={2} scale={1} />
	</g>
	<!-- horse -->
	<Horse
		coat={look.coat}
		mane={look.mane}
		shade={suit === 'herz' || suit === 'gruen' ? 0.35 : 0.5}
	/>
	<g transform="translate(0 8)">
		<!-- rein hand over the neck -->
		<path
			d="M154 120c-8 8-14 16-20 22l8 12c8-6 16-12 22-20Z"
			fill={look.robe}
			stroke={INK}
			stroke-width="1"
		/>
		<path d="M138 140c4-2 8 0 10 4l-6 8c-4 0-6-4-6-6Z" fill={FUR} stroke={INK} stroke-width="0.9" />
		<Hand x={132} y={150} pose="grip" rotate={-40} scale={1} />
		<Head
			x={154}
			y={58}
			scale={1.16}
			hair="long"
			hairColor={look.hair}
			beard="full"
			old={suit === 'gruen'}
		>
			{#snippet hat()}
				<Crown />
			{/snippet}
		</Head>
	</g>
	<SuitSign {suit} x={42} y={44} size={50} />
</DoubleHeaded>
