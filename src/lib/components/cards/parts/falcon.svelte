<script lang="ts">
	import { useCardArt } from '../context';
	import { INK, WHITE, YELLOW } from '../palette';

	/** Hunting falcon in profile, facing the viewer's left; (x, y) is where its feet grip. */
	let { x, y, scale = 1 }: { x: number; y: number; scale?: number } = $props();

	const art = useCardArt();
	const SLATE = '#5f7f9c';
</script>

<g
	transform="translate({x} {y}) scale({scale})"
	stroke={INK}
	stroke-linejoin="round"
	stroke-linecap="round"
>
	<path d="M3-8l9 22-6 3-6-20Z" fill={SLATE} stroke-width="0.85" />
	<path d="M4.6-2l5 13M2.6-1l4 13" fill="none" stroke-width="0.45" />
	<path
		d="M-9-5c-4-8-4-20 2-28 4-5 10-6 13-2 4 6 4 18 0 28-3 5-11 6-15 2Z"
		fill={WHITE}
		stroke-width="0.9"
	/>
	<g fill="none" stroke-width="0.6">
		<path d="M-9-24l3 .6M-10-19l4 .4M-10-14l4 .4M-9-9l3 .4M-5-21l3 .3M-5-16l3 .3M-5-11l3 .3" />
	</g>
	<path
		d="M2-34c7 3 10 14 8 26l-4 8c-4-6-6-14-6-22 0-5 0-9 2-12Z"
		fill={SLATE}
		stroke-width="0.9"
	/>
	<path d="M4-26c2 5 3 11 2 18M7-22c1 4 1 9 0 13" fill="none" stroke-width="0.5" />
	<path
		d="M3-30c5 4 7 12 6 20l-3 6c0-10-1-18-3-26Z"
		fill={art.url('hatch')}
		stroke="none"
		opacity="0.6"
	/>
	<path
		d="M-8-36c0-6 6-9 11-6 3 2 4 6 2 9l-4 3-9 1c-2-2-1-5 0-7Z"
		fill={SLATE}
		stroke-width="0.9"
	/>
	<path d="M-8.2-37.6c-3 0-4.4 2.6-3 5 .4-1 1-1.6 2.2-1.6Z" fill={YELLOW} stroke-width="0.7" />
	<path d="M-9.8-36.4c-1.2.2-2.2 1.4-1.6 3.6" fill="none" stroke-width="0.7" />
	<circle cx="-4.6" cy="-37" r="1.7" fill={YELLOW} stroke-width="0.5" />
	<circle cx="-4.6" cy="-37" r="0.8" fill={INK} stroke="none" />
	<path d="M-5.4-35c-.4 2-.2 4 .6 6" fill="none" stroke-width="1.2" />
	<path d="M-4-4l-1 4M1-4l.4 4" stroke={YELLOW} stroke-width="2" />
	<path d="M-7 1h4M-1 1h4" stroke-width="1" />
</g>
