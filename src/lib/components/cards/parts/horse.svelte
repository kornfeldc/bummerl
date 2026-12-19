<script lang="ts">
	import { useCardArt } from '../context';
	import { INK, RED, YELLOW } from '../palette';

	/**
	 * Head and neck of a horse facing the viewer's left, as seen in front of a rider.
	 * Drawn in card coordinates for the upper half (muzzle near x 50, neck down to y 200).
	 */
	let {
		coat,
		mane,
		shade = 0.45,
		bridle = RED
	}: { coat: string; mane: string; shade?: number; bridle?: string } = $props();

	const art = useCardArt();
	const neck =
		'M182 204C172 152 142 106 110 90c-5-3-11-3-15 0-9 9-19 23-28 37-6 8-12 15-16 21-4 6-3 12 3 14 4 2 9 2 13-1 6-4 12-8 18-12 6-2 11-3 15-6 4-2 7-5 9-9 5 12 4 30 0 48-2 10-2 20-1 32Z';
</script>

<g stroke={INK} stroke-linejoin="round" stroke-linecap="round">
	<!-- mane along the crest -->
	<path
		d="M106 88c10-2 20 4 26 12 7 1 12 7 14 13 7 3 11 9 12 16 6 4 9 11 9 18 6 6 8 13 8 21 5 7 7 16 7 26l8 12c-6-32-24-76-56-104-8-8-18-12-28-14Z"
		fill={mane}
		stroke-width="0.9"
	/>
	<path
		d="M120 96c4 4 6 9 6 13M136 108c4 4 6 10 6 14M150 124c4 4 6 10 6 16M162 146c3 4 4 10 4 16M170 168c2 4 3 9 2 14"
		fill="none"
		stroke-width="0.55"
	/>
	<path d={neck} fill={coat} stroke-width="1.1" />
	<path
		d="M111 136c5 12 6 32 2 50-2 8-2 14-1 18h20c-4-26-8-52-12-66-3-4-6-4-9-2Z"
		fill={art.url('hatch')}
		stroke="none"
		opacity={shade}
	/>
	<path
		d="M70 160c8-1 18-3 26-6 8-3 14-8 16-16l-4-2c-4 8-12 12-22 14-6 2-12 5-16 10Z"
		fill={art.url('hatch')}
		stroke="none"
		opacity={shade}
	/>
	<!-- cheek, eye, nostril, mouth -->
	<path d="M86 116c4 12 12 20 24 22" fill="none" stroke-width="0.7" />
	<path d="M80 106c3-2.4 7-2.4 9.4.2-2.6 2.2-6.8 2.2-9.4-.2Z" fill={INK} stroke-width="0.5" />
	<path d="M78 103c4-3 9-3 13 1" fill="none" stroke-width="0.7" />
	<path d="M58 146c-3 1-4 4-2 6" fill="none" stroke-width="1" />
	<path d="M55 157c4 2 9 2 12-1" fill="none" stroke-width="0.8" />
	<path d="M66 128c-3 6-6 10-10 14" fill="none" stroke-width="0.55" />
	<!-- ears and forelock -->
	<path d="M102 92l4-17 6 15Z" fill={coat} stroke-width="0.9" />
	<path d="M96 92l-1-16 8 12Z" fill={coat} stroke-width="0.9" />
	<path
		d="M95 92c-5 4-8 11-6 16 2-4 5-6 9-8-1 4 0 8 2 10 1-6 3-11 3-16Z"
		fill={mane}
		stroke-width="0.8"
	/>
	<!-- bridle -->
	<g fill="none" stroke-linecap="butt">
		<path
			d="M60 134c5 6 10 12 12 20M104 94c-8 14-18 30-30 46M92 96c5-2 10-3 14-2M60 134c6-4 14-6 22-4"
			stroke-width="4.4"
		/>
		<path
			d="M60 134c5 6 10 12 12 20M104 94c-8 14-18 30-30 46M92 96c5-2 10-3 14-2M60 134c6-4 14-6 22-4"
			stroke={bridle}
			stroke-width="2.6"
		/>
	</g>
	<g fill={YELLOW} stroke-width="0.6">
		<circle cx="72" cy="154" r="2.8" />
		<circle cx="74" cy="140" r="2" />
		<circle cx="86" cy="122" r="1.8" />
		<circle cx="96" cy="108" r="1.8" />
		<circle cx="68" cy="132" r="1.6" />
	</g>
	<path d="M72 154c20 2 38 4 56 8" fill="none" stroke-width="1.4" />
</g>
