<script module lang="ts">
	import type { ContractId } from '$lib/dreier';

	export interface ContractTile {
		contract: ContractId;
		name: string;
		value: number;
		/** Only ohne Talon may beat the highest bid: noted under the name. */
		onlyWithoutTalon?: boolean;
	}

	/** Lets long compound names break at their parts: "Kontra-bauern-schnapser". */
	export function breakable(name: string): string {
		return name.replace(/(Kontra|Bauern|bauern|Herren|Farben|Zehner)(?=\S)/g, '$1\u00ad');
	}
</script>

<script lang="ts">
	import { Info } from '@lucide/svelte';

	/**
	 * Contracts as tiles: tap to pick (value on the right), ⓘ opens the rules at that contract. They
	 * come in one after another when the list appears.
	 */
	let {
		tiles,
		picked,
		label,
		onpick,
		oninfo
	}: {
		tiles: ContractTile[];
		picked: ContractId | null;
		label: string;
		onpick: (contract: ContractId) => void;
		oninfo: (contract: ContractId) => void;
	} = $props();
</script>

<ul class="tiles" aria-label={label}>
	{#each tiles as tile, i (tile.contract)}
		{@const active = picked === tile.contract}
		<li class="tile" class:active style:--i={i}>
			<button
				type="button"
				class="pick"
				aria-pressed={active}
				aria-label="{tile.name}, {tile.value} {tile.value === 1
					? 'Punkt'
					: 'Punkte'}{tile.onlyWithoutTalon ? ', nur ohne Talon' : ''}"
				onclick={() => onpick(tile.contract)}
			>
				<span class="name">{breakable(tile.name)}</span>
				{#if tile.onlyWithoutTalon}
					<span class="note" aria-hidden="true"><span class="only">nur</span> ohne Talon</span>
				{/if}
				<span class="value">{tile.value}</span>
			</button>
			<button
				type="button"
				class="info"
				aria-label="Regeln: {tile.name}"
				onclick={() => oninfo(tile.contract)}
			>
				<Info size={17} strokeWidth={2.2} />
			</button>
		</li>
	{/each}
</ul>

<style>
	/* Two columns on phones, three or four where the panel is wider (the panel is the container). */
	.tiles {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	@container (min-width: 520px) {
		.tiles {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@container (min-width: 760px) {
		.tiles {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	.tile {
		container-type: inline-size;
		display: flex;
		min-width: 0;
		min-height: 44px;
		border-radius: 13px;
		background: var(--paper);
		box-shadow:
			0 2px 0 var(--paper-edge),
			0 6px 14px rgb(0 0 0 / 0.18);
		color: var(--ink);
		animation: deal 380ms cubic-bezier(0.2, 0.9, 0.3, 1.2) backwards;
		animation-delay: calc(120ms + var(--i) * 45ms);
	}

	@keyframes deal {
		from {
			opacity: 0;
			transform: translateY(12px) scale(0.94);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile {
			animation: none;
		}
	}

	.tile.active {
		background: var(--selected-bg);
		box-shadow:
			inset 0 0 0 2.5px var(--orange),
			0 6px 14px rgb(0 0 0 / 0.18);
	}

	/* Name (and a note) on the left, the value on the right. */
	.pick {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr) auto;
		align-content: center;
		column-gap: 6px;
		min-width: 0;
		padding: 5px 8px 5px 12px;
		border: 0;
		border-radius: 13px 0 0 13px;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.name {
		grid-column: 1;
		grid-row: 1;
		font-size: 14px;
		font-weight: 700;
		line-height: 1.15;
		-webkit-hyphens: manual;
		hyphens: manual;
		overflow-wrap: break-word;
	}

	.note {
		grid-column: 1;
		grid-row: 2;
		font-size: 11px;
		font-weight: 650;
		line-height: 1.2;
		color: var(--accent-ink);
	}

	.value {
		grid-column: 2;
		grid-row: 1 / 3;
		align-self: center;
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 21px;
		font-weight: 600;
		line-height: 1;
		text-align: right;
	}

	/* Two columns on a phone: smaller type so "schnapser" fits a line. */
	@container (max-width: 174px) {
		.pick {
			padding-left: 10px;
		}

		.name {
			font-size: 12.5px;
		}

		.note {
			font-size: 10.5px;
		}

		.only {
			display: none;
		}

		.value {
			font-size: 18px;
		}
	}

	/* Narrower still (320px phones): the value goes under the name, so the name has the width. */
	@container (max-width: 159px) {
		.pick {
			grid-template-columns: auto minmax(0, 1fr);
			align-items: baseline;
			row-gap: 1px;
			padding-block: 4px;
		}

		.name {
			grid-column: 1 / 3;
			line-height: 1.1;
		}

		.value {
			grid-column: 1;
			grid-row: 2;
			align-self: baseline;
			font-size: 15px;
			text-align: left;
		}

		.note {
			grid-column: 2;
			grid-row: 2;
		}
	}

	.info {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		border: 0;
		border-left: 1px solid var(--line);
		border-radius: 0 13px 13px 0;
		background: transparent;
		color: var(--muted-ink);
		cursor: pointer;
		touch-action: manipulation;
	}

	.pick:focus-visible,
	.info:focus-visible {
		outline: 2px solid var(--focus);
		outline-offset: -2px;
	}

	.pick:active,
	.info:active {
		background: var(--paper-hover);
	}

	@media (hover: hover) and (pointer: fine) {
		.pick:hover,
		.info:hover {
			background: var(--paper-hover);
		}
	}
</style>
