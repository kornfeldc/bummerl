<script lang="ts">
	import { House } from '@lucide/svelte';
	import { resolve } from '$app/paths';

	/** "Zur Startseite" under the buttons of a finished Partie: leaves the practice mode. */
</script>

<a class="home" href={resolve('/')}>
	<House size={16} strokeWidth={2.2} /> Zur Startseite
</a>

<style>
	.home {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		min-height: 44px;
		margin-top: 6px;
		border-radius: 12px;
		color: var(--accent-ink);
		font-size: 14.5px;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		touch-action: manipulation;
	}

	.home:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.home:active {
		background: var(--paper-hover);
	}
</style>
