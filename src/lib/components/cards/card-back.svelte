<script lang="ts">
	import { useCardArt } from './context';
	import { SERIF } from './palette';

	const art = useCardArt();
	const ORANGE = '#e58b58';
	const CREAM = '#fffaf2';
	const MONOGRAM = '#123d35';
	const corners = [
		[24, 24, 0],
		[226, 24, 90],
		[226, 376, 180],
		[24, 376, 270]
	];
</script>

<!-- Shared back for both decks: red lattice, orange frame, "b" monogram -->
<defs>
	<pattern
		id={art.id('back-lattice')}
		width="15"
		height="15"
		patternUnits="userSpaceOnUse"
		patternTransform="translate(125 200) rotate(45)"
	>
		<rect width="15" height="15" fill="#8a2c22" />
		<path d="M0 0H15M0 0V15" stroke="#b9473a" stroke-width="2.4" />
		<path d="M7.5 0V15M0 7.5H15" stroke="#9d3529" stroke-width="0.7" />
		<rect x="5.6" y="5.6" width="3.8" height="3.8" fill="#c7584a" transform="rotate(45 7.5 7.5)" />
		<circle cx="0" cy="0" r="1.6" fill="#f0b48d" />
		<circle cx="15" cy="0" r="1.6" fill="#f0b48d" />
		<circle cx="0" cy="15" r="1.6" fill="#f0b48d" />
		<circle cx="15" cy="15" r="1.6" fill="#f0b48d" />
	</pattern>
	<radialGradient id={art.id('back-glow')} cx="50%" cy="50%" r="60%">
		<stop offset="0" stop-color="#000" stop-opacity="0" />
		<stop offset="1" stop-color="#2a0705" stop-opacity="0.35" />
	</radialGradient>
</defs>
<rect x="13" y="13" width="224" height="374" rx="8" fill={art.url('back-lattice')} />
<rect x="13" y="13" width="224" height="374" rx="8" fill={art.url('back-glow')} />
<rect x="13" y="13" width="224" height="374" rx="8" fill="none" stroke={ORANGE} stroke-width="4" />
<rect
	x="19.5"
	y="19.5"
	width="211"
	height="361"
	rx="4"
	fill="none"
	stroke={ORANGE}
	stroke-width="1.2"
/>
{#each corners as [cx, cy, angle] (angle)}
	<g transform="translate({cx} {cy}) rotate({angle})">
		<path d="M-4.5 0H9M0-4.5V9" stroke={ORANGE} stroke-width="1.2" />
		<path d="M0 0l5 5" stroke={ORANGE} stroke-width="1.2" />
		<circle cx="0" cy="0" r="2.6" fill={ORANGE} />
	</g>
{/each}
<g transform="translate(125 200)">
	<circle r="43" fill="#8a2c22" />
	<circle r="40" fill="none" stroke={ORANGE} stroke-width="1" stroke-dasharray="1.6 3" />
	<circle r="34" fill={CREAM} stroke={ORANGE} stroke-width="3.5" />
	<circle r="29.5" fill="none" stroke={ORANGE} stroke-width="0.9" />
	<text
		y="15.5"
		text-anchor="middle"
		font-family={SERIF}
		font-style="italic"
		font-weight="700"
		font-size="48"
		fill={MONOGRAM}>b</text
	>
</g>
