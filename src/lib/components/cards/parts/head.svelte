<script module lang="ts">
	export type Beard = 'none' | 'moustache' | 'short' | 'full' | 'pointed' | 'long';
	export type Hair = 'none' | 'short' | 'curly' | 'long' | 'bun';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useCardArt } from '../context';
	import { HAIR_BROWN, INK, LIPS, SKIN, SKIN_SHADE } from '../palette';

	/**
	 * A head in three-quarter view, turned towards the viewer's left (or right with `flip`).
	 * Local origin is the centre of the face; the face is ~38 units from hairline to chin.
	 * `hat` and `behind` render in the same local coordinates, in front of and behind the head.
	 */
	let {
		x,
		y,
		scale = 1,
		flip = false,
		tilt = 0,
		hair = 'short',
		hairColor = HAIR_BROWN,
		beard = 'none',
		beardColor = hairColor,
		female = false,
		old = false,
		neck = true,
		hat,
		behind
	}: {
		x: number;
		y: number;
		scale?: number;
		flip?: boolean;
		tilt?: number;
		hair?: Hair;
		hairColor?: string;
		beard?: Beard;
		beardColor?: string;
		female?: boolean;
		old?: boolean;
		neck?: boolean;
		hat?: Snippet;
		behind?: Snippet;
	} = $props();

	const art = useCardArt();

	const male =
		'M-8.4-17C-10-14-10.9-10.6-10.6-7.8-10.4-6-9.6-5-9.7-3.4L-12.9 3.2C-13.4 4.5-12.5 5.7-10.7 5.9-10.6 7.1-11 8-10.7 8.8-10.4 9.6-10.2 9.9-10 10.2-10.6 10.9-10.7 11.9-10.2 12.6-9.5 13.3-9.2 13.9-9.4 14.7-9.8 16.2-9.5 18-7.4 19.6-3.6 21.8 3.2 21 7.2 16.4 10.2 12.8 11.9 7.6 12 1.8 12.1-4.4 11.4-11.2 8-17Z';
	const woman =
		'M-8.2-17C-9.8-14-10.6-10.6-10.3-7.8-10.1-6-9.4-5-9.4-3.4L-11.9 2.8C-12.3 4-11.6 5.2-10.1 5.5-10.1 6.7-10.3 7.7-10.1 8.5-9.8 9.3-9.7 9.7-9.5 10.1-10 10.8-10 11.7-9.5 12.5-9 13.3-8.8 14.2-8.6 15.4-8 17.4-6 19-3.4 19.4.4 19.9 5.2 18.4 8.2 14.6 10.6 11.4 11.8 7 11.8 1.8 11.9-4.4 11.2-11.2 7.8-17Z';
	const outline = $derived(female ? woman : male);
	const beardTips: Record<string, string> = {
		short: 'C10 15 6 21 1 23 -1 22.4-2.6 22.6-4 23.6-6.4 22-8.6 20-9.8 17',
		full: 'C10 17 7 24 2 28-.4 26.6-2.4 26.8-3.6 28.4-6 26.4-8.4 23.6-9.8 19.4',
		pointed: 'C10 18 5 25 0 31-2 29-3.6 28-5 27.6-7.2 25-9 21.6-9.8 18',
		long: 'C11 22 8 34 3 42 1 40-1 40.4-2.6 42-4.6 39-6.6 38-7.6 38.4-9 33-10.2 26-10.2 18'
	};
</script>

{#snippet hairMass()}
	{#if hair === 'curly'}
		<path
			d="M-9-15c-4-9 3-16 11-17 9-1 16 3 18 10 3 3 4 8 2 12 3 4 2 9-1 12 1 4-1 8-5 9-2 3-6 3-8 1l-4-10Z"
			fill={hairColor}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path d="M10-22c6 1 10 6 10 12l-2 20c-3 6-7 6-9 4Z" fill={art.url('hatch')} opacity="0.55" />
		<g fill="none" stroke={INK} stroke-width="0.55" stroke-linecap="round">
			<path
				d="M13-17c2.6 1 3.4 4 1.6 5.6-1.4 1-3 .2-2.6-1.2M17-6c2.4 1.4 2.6 4.4.6 5.6-1.6.8-3-.4-2.4-1.8M15 6c2 1.6 1.6 4.4-.6 5.2-1.6.4-2.6-1-1.8-2.2M3-27c3-.6 6 .6 6.6 3-.4 1.8-2.4 2.2-3.2.8M-5-26c3-1.4 6-.8 7 1.6"
			/>
		</g>
	{:else if hair === 'long'}
		<path
			d="M-9-15c-3-9 3-16 12-16 10 0 16 6 17 14 3 5 2 10 4 15 3 4 2 8 4 12 3 3 3 7 1 10-3 2-6 1-8-1-3 2-7 1-8-2-3 0-5-3-5-6l-4-8Z"
			fill={hairColor}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path
			d="M14-10c3 6 4 12 6 18 3 5 4 10 4 14-3 1-6 0-8-2-2-8-2-18-2-30Z"
			fill={art.url('hatch')}
			opacity="0.55"
		/>
		<g fill="none" stroke={INK} stroke-width="0.5" stroke-linecap="round">
			<path
				d="M14-14c2 6 2 12 5 17 2 4 3 8 2 12M11-4c1 6 2 12 5 16 1 3 1 6 0 9M6-27c5 1 9 4 11 9M17 13c1 2 1 4 0 6"
			/>
		</g>
	{:else if hair === 'bun'}
		<path
			d="M-9-15c-2-9 4-15 12-15 9 0 15 6 15 14 1 6 0 11-3 14l-6-2Z"
			fill={hairColor}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path d="M-4-25c5-2 11-1 15 3M0-21c4-1 8 0 11 3" fill="none" stroke={INK} stroke-width="0.5" />
	{:else if hair === 'short'}
		<path
			d="M-9-15c-2-8 4-14 12-14 8 0 14 5 15 12 1 5 0 10-2 14l-5-2Z"
			fill={hairColor}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path d="M4-26c5 1 9 4 11 9M10-14c2 3 3 7 2 10" fill="none" stroke={INK} stroke-width="0.5" />
	{/if}
{/snippet}

<g transform="translate({x} {y}) rotate({tilt}) scale({flip ? -scale : scale} {scale})">
	{@render behind?.()}
	{@render hairMass()}
	{#if neck}
		<path
			d="M-5 14c0 6-1 11-2.4 15h17c-2-5-3-10-2.2-16Z"
			fill={SKIN}
			stroke={INK}
			stroke-width="0.8"
		/>
		<path d="M-4.6 17c4 3 9 3 12 1v6c-4 2-9 1-12.6-2Z" fill={art.url('hatch-fine')} opacity="0.6" />
	{/if}
	<!-- ear -->
	<path
		d="M10.6-3.4c3-2.2 5.2-.8 4.6 2.8-.4 3.2-1.8 5.6-4.2 5.6"
		fill={SKIN}
		stroke={INK}
		stroke-width="0.8"
	/>
	<path
		d="M12-1.6c1.4-.6 2.2.4 1.6 1.8-.4.8-1 1.2-1.6 1.2"
		fill="none"
		stroke={INK}
		stroke-width="0.5"
	/>
	<!-- face and modelling -->
	<path d={outline} fill={SKIN} />
	<path
		d="M12-4c.4 8-1.6 14-4.8 18.4-3 3.8-6.8 5.4-10.4 5.6 4.6-3 8-7 10-12 1.6-4 3-8 5.2-12Z"
		fill={SKIN_SHADE}
		opacity="0.6"
	/>
	<path
		d="M11.6-9c.8 4 1 8 .6 12l-2.2 1.6c.6-4.4.4-9-.6-13Z"
		fill={art.url('hatch-fine')}
		opacity="0.7"
	/>
	<path
		d="M-3.4-3.4c.2 3-.4 5.4-1.8 7.2l1.6.6c1.4-2 1.8-5 1.4-7.6Z"
		fill={art.url('hatch-fine')}
		opacity="0.8"
	/>
	<path
		d="M-1-5.6c2.4-1 5.6-1.1 7.8.4-.8-.1-3.2-.5-7.8-.4Z"
		fill={art.url('hatch-fine')}
		opacity="0.7"
	/>
	<ellipse cx="4.6" cy="4.4" rx="4.2" ry="2.6" fill="#e99a84" opacity="0.38" />
	<path d={outline} fill="none" stroke={INK} stroke-width="0.85" stroke-linejoin="round" />
	<!-- brows -->
	{#if female}
		<path
			d="M-10-6.8c1.4-1 3.2-1.2 4.8-.6M-1.6-7.4c2.4-1.6 6-1.8 8.6-.2"
			fill="none"
			stroke={INK}
			stroke-width="0.7"
			stroke-linecap="round"
		/>
	{:else}
		<path
			d="M-10.2-6.6c1.4-1.3 3.6-1.6 5.4-.8-1.8-.1-3.6.2-5.4.8Z"
			fill={INK}
			stroke={INK}
			stroke-width="0.7"
		/>
		<path
			d="M-1.8-7c2.6-2.2 6.6-2.4 9.4-.2-3-1-6.2-1-9.4.2Z"
			fill={INK}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
	{/if}
	{#if old}
		<g fill="none" stroke={INK} stroke-width="0.45" stroke-linecap="round">
			<path
				d="M-7-12.4c3-.8 7-.9 10-.2M-5-10.4c2.6-.6 5.6-.6 8 0M6.2-1.6l2 .8M6.4-3.6l2.2-.2M.6-.4c1.6.8 3.4.8 5 0M-5.4 6.4c1.4 1.4 3 2.4 5 2.8"
			/>
		</g>
	{/if}
	<!-- eyes -->
	<path d="M-8.4-3.1c.9-1 2.6-1.2 3.6-.2-1 .7-2.6.8-3.6.2Z" fill="#fffdf6" />
	<circle cx="-6.5" cy="-3.2" r="0.95" fill={INK} />
	<path
		d="M-8.6-2.9c.9-1.2 2.8-1.5 4-.3"
		fill="none"
		stroke={INK}
		stroke-width="0.8"
		stroke-linecap="round"
	/>
	<path d="M-.3-3c1.4-1.6 4.4-1.9 6-.2-1.5 1-4.4 1.2-6 .2Z" fill="#fffdf6" />
	<circle cx="2.4" cy="-3.1" r="1.25" fill={INK} />
	<path
		d="M-.6-2.9c1.6-2 4.8-2.2 6.8-.2"
		fill="none"
		stroke={INK}
		stroke-width="1"
		stroke-linecap="round"
	/>
	<path
		d="M.6-1.8c1.4.8 3.4.7 4.6-.3"
		fill="none"
		stroke={INK}
		stroke-width="0.45"
		stroke-linecap="round"
	/>
	{#if female}
		<path
			d="M5.4-3.6l1.4-.9M4.6-4.2l1-1.1M-8.4-3.2l-.9-.6"
			fill="none"
			stroke={INK}
			stroke-width="0.55"
			stroke-linecap="round"
		/>
	{/if}
	<!-- nose and mouth -->
	<g fill="none" stroke={INK} stroke-linecap="round">
		<path d="M-3.6-4.8c.4 3.6-.4 6.4-1.8 8.4" stroke-width="0.7" />
		<path d="M-9.4 5.4c.8 1 2.8 1.2 4 0 1-.8.6-1.8-.2-2" stroke-width="0.7" />
	</g>
	{#if female}
		<path d="M-9.3 10c1.6-.9 3-.7 3.8 0 1-.7 2.3-.6 3.2.3-1.2 1.6-5 1.8-7-.3Z" fill={LIPS} />
		<path d="M-9.4 11c1.6 1.4 4.6 1.6 6.6-.6" fill="none" stroke={LIPS} stroke-width="0.8" />
	{/if}
	<path
		d="M-9.8 10.2c2.2.6 5.2.4 7.4-.4"
		fill="none"
		stroke={INK}
		stroke-width="0.8"
		stroke-linecap="round"
	/>
	{#if beard !== 'none'}
		{#if beard !== 'moustache'}
			<path
				d="M11.8 1.6C12.6 7 12.2 12 10.4 16 {beardTips[
					beard
				]} -10.4 15.2-10.4 13.4-10.2 12.4-8 12.9-5.6 12.5-3.6 11.5-1.6 12.5 1.4 12.7 3.8 11.3 6.4 9.5 9.2 6 11.8 1.6Z"
				fill={beardColor}
				stroke={INK}
				stroke-width="0.8"
				stroke-linejoin="round"
			/>
			<path
				d="M11.8 1.6C12.6 7 12.2 12 10.4 16 {beardTips[beard]} 0 18 6 12 11.8 1.6Z"
				fill={art.url('hatch')}
				opacity="0.5"
			/>
			<g fill="none" stroke={INK} stroke-width="0.5" stroke-linecap="round">
				<path
					d="M9.6 4c.6 4 0 8-1.6 11M6 10c.2 4-.6 8-2.4 11M1.6 13.6c0 4-.8 8-2.4 11M-3 14c-.4 3-.6 6-2 9M-7 13.6c-.6 2-.6 4-.2 6"
				/>
			</g>
		{/if}
		<path
			d="M-11.2 8.3C-9 6.4-5.6 6.6-3.6 8.2c2.2-1.4 5.4-1.8 8.4-.2 1.4.8 2.4 2.2 3.8 2.6-2.4 1.2-5.6.8-8-.6-1.8 1.4-4.8 1.6-7 .8-1.8.4-3.6.4-4.8-.2Z"
			fill={beardColor}
			stroke={INK}
			stroke-width="0.8"
			stroke-linejoin="round"
		/>
		<path
			d="M-8 8.6c1.4-.6 2.8-.6 4 0M-1 8.6c1.6-.8 3.8-.8 5.6 0"
			fill="none"
			stroke={INK}
			stroke-width="0.4"
		/>
	{/if}
	{@render hat?.()}
</g>
