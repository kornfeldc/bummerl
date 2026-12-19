<script lang="ts">
	import { useCardArt } from './context';
	import { DD_FRAME, FR_FRAME } from './geometry';
	import { INK } from './palette';

	const art = useCardArt();
</script>

<defs>
	<!-- Engraving hatches, laid over flat colours for shading -->
	<pattern
		id={art.id('hatch')}
		width="2.6"
		height="2.6"
		patternUnits="userSpaceOnUse"
		patternTransform="rotate(45)"
	>
		<line x1="0" y1="0" x2="0" y2="2.6" stroke={INK} stroke-width="0.55" />
	</pattern>
	<pattern
		id={art.id('hatch-back')}
		width="2.6"
		height="2.6"
		patternUnits="userSpaceOnUse"
		patternTransform="rotate(-45)"
	>
		<line x1="0" y1="0" x2="0" y2="2.6" stroke={INK} stroke-width="0.55" />
	</pattern>
	<pattern
		id={art.id('hatch-fine')}
		width="1.8"
		height="1.8"
		patternUnits="userSpaceOnUse"
		patternTransform="rotate(60)"
	>
		<line x1="0" y1="0" x2="0" y2="1.8" stroke={INK} stroke-width="0.4" />
	</pattern>
	<pattern id={art.id('lines')} width="3" height="2.2" patternUnits="userSpaceOnUse">
		<line x1="0" y1="1.1" x2="3" y2="1.1" stroke={INK} stroke-width="0.4" />
	</pattern>
	<pattern
		id={art.id('cross')}
		width="2.6"
		height="2.6"
		patternUnits="userSpaceOnUse"
		patternTransform="rotate(45)"
	>
		<path d="M0 0V2.6M0 0H2.6" stroke={INK} stroke-width="0.5" fill="none" />
	</pattern>
	<pattern id={art.id('scales')} width="9" height="7" patternUnits="userSpaceOnUse">
		<path
			d="M0 7C0 3.5 2 1.5 4.5 1.5S9 3.5 9 7M-4.5 3.5C-4.5 0 -2.5-2 0-2S4.5 0 4.5 3.5M4.5 3.5C4.5 0 6.5-2 9-2S13.5 0 13.5 3.5"
			stroke={INK}
			stroke-width="0.7"
			fill="none"
		/>
	</pattern>
	<pattern id={art.id('ermine')} width="11" height="12" patternUnits="userSpaceOnUse">
		<path
			d="M3 2.4v2.8M3 2.4l-.9 2.2M3 2.4l.9 2.2M8.5 8.4v2.8M8.5 8.4l-.9 2.2M8.5 8.4l.9 2.2"
			stroke={INK}
			stroke-width="0.7"
			stroke-linecap="round"
		/>
		<circle cx="3" cy="2.2" r="0.8" fill={INK} />
		<circle cx="8.5" cy="8.2" r="0.8" fill={INK} />
	</pattern>
	<clipPath id={art.id('dd-half')}>
		<rect x={DD_FRAME.x} y={DD_FRAME.y} width={DD_FRAME.width} height={200 - DD_FRAME.y} />
	</clipPath>
	<clipPath id={art.id('fr-half')}>
		<rect x={FR_FRAME.x} y={FR_FRAME.y} width={FR_FRAME.width} height={200 - FR_FRAME.y} />
	</clipPath>
</defs>
