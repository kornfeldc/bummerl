<script lang="ts">
	import { Flag, Settings, X } from '@lucide/svelte';

	/** Close, title with level and match type, Aufgeben and the settings gear. */
	let {
		title = 'Gegen Resi',
		subtitle,
		canResign,
		onclose,
		onresign,
		onsettings
	}: {
		title?: string;
		subtitle: string;
		canResign: boolean;
		onclose: () => void;
		onresign: () => void;
		onsettings: () => void;
	} = $props();
</script>

<header class="topbar">
	<button type="button" class="icon-btn" aria-label="Tisch verlassen" onclick={onclose}>
		<X size={21} strokeWidth={2.2} />
	</button>
	<div class="title">
		<h1>{title}</h1>
		<p>{subtitle}</p>
	</div>
	<button
		type="button"
		class="icon-btn"
		aria-label="Aufgeben"
		title="Aufgeben"
		disabled={!canResign}
		onclick={onresign}
	>
		<Flag size={19} strokeWidth={2.1} />
	</button>
	<button
		type="button"
		class="icon-btn"
		aria-label="Einstellungen"
		title="Einstellungen"
		onclick={onsettings}
	>
		<Settings size={20} strokeWidth={2.1} />
	</button>
</header>

<style>
	.topbar {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: max(6px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) 2px
			max(8px, env(safe-area-inset-left));
	}

	.icon-btn {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 0;
		border-radius: 999px;
		background: rgb(255 255 255 / 0.07);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15);
		color: var(--cream);
		cursor: pointer;
		touch-action: manipulation;
	}

	.icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.icon-btn:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: 2px;
	}

	.icon-btn:active:not(:disabled) {
		background: rgb(255 255 255 / 0.16);
	}

	@media (hover: hover) and (pointer: fine) {
		.icon-btn:hover:not(:disabled) {
			background: rgb(255 255 255 / 0.13);
		}
	}

	.title {
		flex: 1;
		min-width: 0;
		text-align: center;
		line-height: 1.15;
	}

	h1 {
		margin: 0;
		overflow: hidden;
		font-family: var(--font-serif);
		font-size: clamp(14px, 4.4vw, 21px);
		font-weight: 600;
		letter-spacing: -0.015em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	p {
		margin: 1px 0 0;
		overflow: hidden;
		font-size: 10px;
		font-weight: 750;
		letter-spacing: 0.16em;
		text-overflow: ellipsis;
		text-transform: uppercase;
		white-space: nowrap;
		color: var(--felt-muted);
	}

	/* The first button sits alone on the left; keep the title centred. */
	.topbar > :first-child {
		margin-right: 44px;
	}

	@media (max-width: 419px) {
		.topbar > :first-child {
			margin-right: 0;
		}
	}
</style>
