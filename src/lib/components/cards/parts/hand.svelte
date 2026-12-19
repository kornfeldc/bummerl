<script lang="ts">
	import { useCardArt } from '../context';
	import { INK, SKIN, WHITE } from '../palette';

	/**
	 * A hand at (x, y), drawn to match a head at scale 1 (fist ~24 units wide).
	 * grip: fist around a shaft running vertically through the origin, wrist towards +x.
	 * open: flat hand, palm down, fingers towards -x, wrist at +x.
	 * rest: hanging hand seen from the back, fingers down, wrist at the top.
	 */
	let {
		x,
		y,
		pose,
		rotate = 0,
		flip = false,
		scale = 1,
		glove = false
	}: {
		x: number;
		y: number;
		pose: 'grip' | 'open' | 'rest';
		rotate?: number;
		flip?: boolean;
		scale?: number;
		glove?: boolean;
	} = $props();

	const art = useCardArt();
	const fill = $derived(glove ? WHITE : SKIN);
</script>

<g
	transform="translate({x} {y}) rotate({rotate}) scale({flip ? -scale : scale} {scale})"
	stroke={INK}
	stroke-linejoin="round"
	stroke-linecap="round"
>
	{#if pose === 'grip'}
		<path
			d="M-8.6-9.6C-11.4-9.6-12.8-7.4-12.6-4.6-13.4-3-13.4-1.4-12.6-.2-13.4 1.4-13.4 3-12.6 4.4-13.2 6-13 8-11.6 9.4-10.4 11-8 11.4-6 11.2L4 11.2C8.6 11.2 11.2 8.6 11.2 4.4L11.6-3C11.6-7.6 8.6-10.6 4-10.6Z"
			{fill}
			stroke-width="0.95"
		/>
		<path d="M3 3c3 1 5 4 8 6v-6Z" fill={art.url('hatch-fine')} stroke="none" opacity="0.7" />
		<path
			d="M-12.6-4.6C-8-5.6-2-5.4 2.4-4.2M-12.6-.2C-8-1-2-.8 2.4.2M-12.6 4.4C-8 3.8-2 4 2.4 5"
			fill="none"
			stroke-width="0.6"
		/>
		<path
			d="M-11.6-8.8C-7.6-12.4 1.6-12.6 7-9.2 3.8-6.8-3.4-6.6-10.4-7.2Z"
			{fill}
			stroke-width="0.85"
		/>
		<path d="M-11-8.2c1-.9 2.4-1 3.4-.4" fill="none" stroke-width="0.55" />
	{:else if pose === 'open'}
		<path
			d="M12-6C4-7-4-7-8-6c-6-.5-12 0-17 1.4-2.5.8-2.6 3-.4 3.4 1.4.2 2.8.6 3.4 1.2-2.4.6-2.6 2.6-.6 3 1.6.2 3.2.4 4 1-2 .8-1.8 2.6.2 2.8 1.4.2 2.8.2 3.8.6-1.4 1-.8 2.6 1.2 2.4C-9 9.4-4 8.4 0 7c4-1 8-1 12-1Z"
			{fill}
			stroke-width="0.95"
		/>
		<path
			d="M-8-5.4-22.4-1.2M-7.4-2.2-19-.2M-6.6.8-15 4.2M-1 6.4c-2-.4-4-1.4-5-3"
			fill="none"
			stroke-width="0.55"
		/>
		<path
			d="M7-5C2-9-4-11.2-10-10.6c-2 .4-2 2-.6 2.4C-6-7.6-2-6.6 0-5Z"
			{fill}
			stroke-width="0.85"
		/>
		<path
			d="M4 2c2 1.4 5 2 8 2v2c-4 0-8 0-12 1Z"
			fill={art.url('hatch-fine')}
			stroke="none"
			opacity="0.7"
		/>
	{:else}
		<path
			d="M-8.4-10C-4-12 4-12 8.4-10 10.4-2 10.4 6 7.4 12 6.4 16 4.4 18.4 2.2 18.2 1.2 19.8-1.2 19.8-2 18.2-3.4 19.2-5.6 18.6-5.8 16.8-7.6 16.8-8.8 15.2-8.2 13-10.2 8-10.2-2-8.4-10Z"
			{fill}
			stroke-width="0.95"
		/>
		<path d="M-2 9.6-2 18M-5.6 9.4-5.8 16.6M2.2 9.6 2.2 18" fill="none" stroke-width="0.55" />
		<path
			d="M5 -6c3 6 3 14 1 20l3-4c2-6 1-12 0-17Z"
			fill={art.url('hatch-fine')}
			stroke="none"
			opacity="0.7"
		/>
	{/if}
</g>
