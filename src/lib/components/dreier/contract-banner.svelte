<script lang="ts">
	import SuitIcon from '$lib/components/practice/suit-icon.svelte';
	import { CONTRACTS, SEAT_NAMES, type SeatView } from '$lib/dreier';
	import { suitName, type DeckStyle } from '$lib/schnapsen/cards';

	/**
	 * What is being played, once known: "Resi spielt Gang · kein Atout · Kontra". Before that, the
	 * trump as soon as it is named or turned up.
	 */
	let { view, deck }: { view: SeatView; deck: DeckStyle } = $props();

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
