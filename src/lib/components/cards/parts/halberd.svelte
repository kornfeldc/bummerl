<script lang="ts">
	import { useCardArt } from '../context';
	import { BROWN, BROWN_DEEP, INK, RED, STEEL } from '../palette';

	/** Upright halberd on a vertical shaft at `x`, head starting at `top`, shaft ending at `bottom`. */
	let {
		x,
		top,
		bottom,
		tassel = RED
	}: { x: number; top: number; bottom: number; tassel?: string } = $props();

	const art = useCardArt();
</script>

<g transform="translate({x} {top})" stroke={INK} stroke-linejoin="round">
	<path d="M0 40V{bottom - top}" stroke-width="6" stroke-linecap="round" />
	<path d="M0 40V{bottom - top}" stroke={BROWN} stroke-width="4" stroke-linecap="round" />
	<path d="M1 46V{bottom - top - 4}" stroke={BROWN_DEEP} stroke-width="0.8" />
	<path d="M0 0l3.4 18H-3.4Z" fill={STEEL} stroke-width="0.9" />
	<path d="M-2 17c-12-6-22-2-25 10-1 8 3 15 10 18 5-6 10-8 15-6Z" fill={STEEL} stroke-width="0.9" />
	<path
		d="M-19 22c-4 4-5 10-2 16 2-6 6-10 10-12Z"
		fill={art.url('hatch')}
		stroke="none"
		opacity="0.6"
	/>
	<path d="M-2 20c-7-2-13 0-17 6" fill="none" stroke-width="0.5" />
	<path d="M2 22l13 2 5-5 0 9-18 8Z" fill={STEEL} stroke-width="0.9" />
	<path d="M-3 17h6v30h-6Z" fill={STEEL} stroke-width="0.9" />
	<path d="M-4 47h8v3h-8Z" fill={tassel} stroke-width="0.7" />
	<path
		d="M-3 50l-1 8M-1 50v9M1 50v9M3 50l1 8"
		fill="none"
		stroke={tassel}
		stroke-width="1.4"
		stroke-linecap="round"
	/>
</g>
