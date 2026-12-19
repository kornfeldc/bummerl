<script lang="ts">
	import { INK } from './palette';

	/** Roman numeral X in a high-contrast book face, centred on (x, y), 24 units tall. */
	let { x, y, fill = INK }: { x: number; y: number; fill?: string } = $props();
</script>

<path
	transform="translate({x - 12.75} {y - 12})"
	{fill}
	d="M4 1.7h6l11.5 20.6h-6ZM18.6 1.7h2L5.4 22.3h-2ZM1.5 0h11v1.7h-11ZM16.6 0h6.4v1.7h-6.4ZM.8 22.3h7.4V24H.8ZM12.6 22.3h12V24h-12Z"
/>
