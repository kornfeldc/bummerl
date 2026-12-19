<script lang="ts">
	import { useCardArt } from '../context';
	import { GREEN, GREEN_DEEP, INK, RED, RED_DEEP, YELLOW, YELLOW_DEEP } from '../palette';

	const art = useCardArt();
	const shadow = 'M50 10A40 40 0 0 1 50 90 41 46 0 0 0 50 10Z';
	// Beads along the red band, smaller towards the rim of the sphere.
	const beads = [-0.8, -0.56, -0.29, 0, 0.29, 0.56, 0.8].map((t) => ({
		x: 50 + t * 40,
		y: 50.6 + 7 * (1 - t * t),
		rx: 3.9 * Math.sqrt(1 - t * t * 0.85)
	}));
</script>

<!-- Sleigh bell: gold sphere with a beaded red band and a green slit ornament -->
<circle cx="50" cy="50" r="40" fill={YELLOW} />
<path d={shadow} fill={YELLOW_DEEP} opacity="0.55" />
<path d={shadow} fill={art.url('hatch')} opacity="0.45" />
<ellipse
	cx="33"
	cy="28"
	rx="10"
	ry="6"
	transform="rotate(-35 33 28)"
	fill="#fff"
	fill-opacity="0.5"
/>
<path
	d="M10.3 45C30 54.5 70 54.5 89.7 45l.3 11.5C70 66 30 66 10 56.5Z"
	fill={RED}
	stroke={INK}
	stroke-width="1.2"
	stroke-linejoin="round"
/>
<path d="M10 56.5C30 66 70 66 90 56.5l-.3 3C70 68.5 30 68.5 10.3 59.5Z" fill={RED_DEEP} />
{#each beads as bead (bead.x)}
	<ellipse
		cx={bead.x}
		cy={bead.y}
		rx={bead.rx}
		ry="3.6"
		fill={RED_DEEP}
		stroke={INK}
		stroke-width="0.8"
	/>
{/each}
<path d="M50 14.5v11" stroke={INK} stroke-width="3" stroke-linecap="round" />
<circle cx="50" cy="15" r="3.8" fill={INK} />
<path
	d="M27 75c4-9 15-8 23-3 8-5 19-6 23 3-4 9-14 9-23 6-9 3-19 3-23-6Z"
	fill={GREEN}
	stroke={INK}
	stroke-width="1.1"
	stroke-linejoin="round"
/>
<path d="M50 72c8-5 19-6 23 3-4 9-14 9-23 6Z" fill={GREEN_DEEP} opacity="0.55" />
<circle cx="27.5" cy="75" r="2.6" fill={GREEN} stroke={INK} stroke-width="1" />
<circle cx="72.5" cy="75" r="2.6" fill={GREEN} stroke={INK} stroke-width="1" />
<path d="M35 75.5q15 3.5 30 0" fill="none" stroke={INK} stroke-width="2.6" stroke-linecap="round" />
<circle cx="50" cy="50" r="40" fill="none" stroke={INK} stroke-width="1.8" />
