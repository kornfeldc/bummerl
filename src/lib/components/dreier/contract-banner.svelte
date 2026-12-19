<script lang="ts">
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { CONTRACTS, SEAT_NAMES, type SeatView } from '$lib/dreier';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * What is being played, once known: "Resi spielt Gang · kein Atout · Kontra". Before that, the
	 * trump as soon as it is named or turned up. It glows briefly whenever `pulse` goes up (a
	 * callout landed in it).
	 */
	let { view, deck, pulse = 0 }: { view: SeatView; deck: DeckStyle; pulse?: number } = $props();

	const contract = $derived(view.contract ? CONTRACTS[view.contract] : null);
	const who = $derived(
		view.declarer === null
			? ''
			: `${SEAT_NAMES[view.declarer]} ${view.declarer === 'player' ? 'spielst' : 'spielt'}`
	);
	const double = $derived(view.reBy ? 'Re' : view.kontraBy ? 'Kontra' : null);
	const label = $derived.by(() => {
		if (!contract) return view.trump ? `Atout ${suitName(deck, view.trump)}` : '';
		const parts = [`${who} ${contract.name}`];
		parts.push(view.contractTrump ? `Atout ${suitName(deck, view.contractTrump)}` : 'kein Atout');
		if (view.withoutTalon) parts.push('ohne Talon');
		if (double) parts.push(double);
		return parts.join(' · ');
	});
</script>

<div class="banner" class:empty={!view.trump} role="status" aria-label={label || undefined}>
	{#if pulse > 0}
		{#key pulse}<span class="glow" aria-hidden="true"></span>{/key}
	{/if}
	{#if contract && view.declarer}
		<span class="main">
			<span class="who">{who}</span>
			<b>{contract.name}</b>
		</span>
		<span class="chips" aria-hidden="true">
			{#if view.contractTrump}
				<span class="chip"><SuitIcon suit={view.contractTrump} {deck} size={14} />Atout</span>
			{:else}
				<span class="chip muted">kein Atout</span>
			{/if}
			{#if view.withoutTalon}<span class="chip">ohne Talon</span>{/if}
			{#if double}<span class="chip hot">{double}</span>{/if}
		</span>
	{:else if view.trump}
		<span class="main" aria-hidden="true">
			<SuitIcon suit={view.trump} {deck} size={15} />
			<span>Atout <b>{suitName(deck, view.trump)}</b></span>
			{#if view.turnedUp}<span class="note">aufgeschlagen</span>{/if}
		</span>
	{/if}
</div>

<style>
	.banner {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px 8px;
		width: fit-content;
		max-width: 100%;
		min-height: 30px;
		margin: 0 auto;
		padding: 3px 5px 3px 12px;
		border-radius: 999px;
		background: rgb(0 0 0 / 0.22);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.12);
		color: var(--cream);
		font-size: 13px;
		font-weight: 650;
		line-height: 1.2;
	}

	.banner.empty {
		visibility: hidden;
	}

	.glow {
		position: absolute;
		inset: -2px;
		border-radius: inherit;
		box-shadow:
			0 0 0 2px var(--orange-soft),
			0 0 22px 6px rgb(238 154 105 / 0.55);
		pointer-events: none;
		animation: glow 1400ms ease-out forwards;
	}

	@keyframes glow {
		from {
			opacity: 1;
			transform: scale(1.06);
		}
		25% {
			opacity: 1;
			transform: scale(1);
		}
		to {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.glow {
			display: none;
		}
	}

	.main {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
		text-wrap: balance;
	}

	.main:only-child {
		padding-right: 7px;
	}

	.who {
		color: var(--felt-text);
		white-space: nowrap;
	}

	b {
		font-family: var(--font-serif);
		font-size: 15px;
		font-weight: 600;
		letter-spacing: -0.005em;
		overflow-wrap: anywhere;
	}

	.note {
		font-size: 11px;
		font-weight: 750;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--felt-muted);
	}

	.chips {
		display: inline-flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 4px;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px 2px 6px;
		border-radius: 999px;
		background: var(--paper);
		color: var(--ink);
		font-size: 11.5px;
		font-weight: 750;
		white-space: nowrap;
	}

	.chip.muted {
		padding-left: 8px;
		background: rgb(255 255 255 / 0.12);
		color: var(--felt-text);
	}

	.chip.hot {
		padding-left: 8px;
		background: var(--orange);
		color: var(--on-orange);
	}
</style>
