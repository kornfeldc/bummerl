<script lang="ts">
	import { useCardArt } from '../context';
	import { INK, RED, WHITE, YELLOW, YELLOW_DEEP } from '../palette';

	/** Open royal crown, drawn in head-local coordinates (see Head) sitting on the brow. */
	let { cap = RED }: { cap?: string } = $props();

	const art = useCardArt();
	const pearls = [
		[-18, -33.4],
		[-9, -37.6],
		[1, -40.6],
		[11, -37.6],
		[20, -33.4]
	];
</script>

<path d="M-14-17c2-14 10-20 18-20s16 6 18 20Z" fill={cap} stroke={INK} stroke-width="0.8" />
<path d="M10-35c6 4 10 10 12 18h-8c0-6-2-12-4-18Z" fill={art.url('hatch')} opacity="0.5" />
<path
	d="M-17-13l-1-19 6 9 3-13 6 11 4-14 4 14 6-11 3 13 6-9-1 19c-12 3-24 3-36 0Z"
	fill={YELLOW}
	stroke={INK}
	stroke-width="0.85"
	stroke-linejoin="round"
/>
<path d="M14-23l6-9-1 19c-1.6.4-3.2.6-5 .6Z" fill={YELLOW_DEEP} opacity="0.55" />
{#each pearls as [px, py] (px)}
	<circle cx={px} cy={py} r="2" fill={WHITE} stroke={INK} stroke-width="0.6" />
{/each}
<path d="M-18-20c12 3 24 3 37 0v6c-13 3-25 3-37 0Z" fill={YELLOW} stroke={INK} stroke-width="0.8" />
<g stroke={INK} stroke-width="0.5">
	<rect x="-11" y="-19.6" width="4" height="4.4" rx="1" fill={RED} />
	<ellipse cx="1" cy="-17" rx="2.4" ry="2.6" fill="#3a7fc4" />
	<rect x="9" y="-19.6" width="4" height="4.4" rx="1" fill={RED} />
</g>
