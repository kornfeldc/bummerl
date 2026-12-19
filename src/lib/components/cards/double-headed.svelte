<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useCardArt } from './context';
	import { CARD_WIDTH, CENTER_Y } from './geometry';

	let { clip, children }: { clip: 'dd-half' | 'fr-half'; children: Snippet } = $props();
	const art = useCardArt();
</script>

<!-- One half is drawn, the other is the same art turned by 180° -->
<g clip-path={art.url(clip)}>{@render children()}</g>
<g transform="rotate(180 {CARD_WIDTH / 2} {CENTER_Y})" clip-path={art.url(clip)}>
	{@render children()}
</g>
