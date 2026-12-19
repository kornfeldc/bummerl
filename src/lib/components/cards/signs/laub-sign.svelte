<script lang="ts">
	import { useCardArt } from '../context';
	import { BROWN, GREEN, GREEN_DEEP, INK, YELLOW } from '../palette';

	const art = useCardArt();
	const left = 'M50 84C32 80 12 64 12 44c0-14 4-24 10-34 5 6 10 7 14 6 6-4 10-8 14-14Z';
	const right = 'M50 84c18-4 38-20 38-40 0-14-4-24-10-34-5 6-10 7-14 6-6-4-10-8-14-14Z';
	const outline =
		'M50 84C32 80 12 64 12 44c0-14 4-24 10-34 5 6 10 7 14 6 6-4 10-8 14-14 4 6 8 10 14 14 4 1 9 0 14-6 6 10 10 20 10 34 0 20-20 36-38 40Z';
	const veins = [
		'M50 26c-6-2-12-5-19-9',
		'M50 40c-8-2-18-6-28-12',
		'M50 54c-8-1-20-4-30-10',
		'M50 68c-7 0-16-2-24-8',
		'M40.5 37.5l-2-6M36 49.5l-3-6M37 64.5l-4-5'
	];
</script>

<!-- Linden leaf with three tips, split green and yellow along the midrib -->
<path d="M50 83c0 6 2 10 8 14" fill="none" stroke={INK} stroke-width="6.4" stroke-linecap="round" />
<path
	d="M50 83c0 6 2 10 8 14"
	fill="none"
	stroke={BROWN}
	stroke-width="3.6"
	stroke-linecap="round"
/>
<path
	d="M54 91c-5 3-11 3-13-1-1.5-3 2-5 4-3.5 1.5 1.4.4 3.4-1.4 2.8"
	fill="none"
	stroke={INK}
	stroke-width="1"
	stroke-linecap="round"
/>
<path d={left} fill={GREEN} />
<path d={right} fill={YELLOW} />
<path
	d="M50 84C32 80 12 64 12 44c0-14 4-24 10-34 2 12 0 22 2 32 3 16 12 30 26 42Z"
	fill={GREEN_DEEP}
	opacity="0.45"
/>
<path
	d="M50 84C32 80 12 64 12 44c0-14 4-24 10-34 2 12 0 22 2 32 3 16 12 30 26 42Z"
	fill={art.url('hatch')}
	opacity="0.5"
/>
<g fill="none" stroke={INK} stroke-width="1" stroke-linecap="round">
	{#each veins as vein (vein)}
		<path d={vein} />
		<path d={vein} transform="matrix(-1 0 0 1 100 0)" />
	{/each}
</g>
<path d="M50 84V5" stroke={INK} stroke-width="1.5" />
<path d={outline} fill="none" stroke={INK} stroke-width="1.8" stroke-linejoin="round" />
