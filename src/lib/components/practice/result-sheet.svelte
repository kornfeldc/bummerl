<script lang="ts">
	import { ArrowRight, RotateCcw, SlidersHorizontal } from '@lucide/svelte';
	import { pointsLabel, tricksLabel } from '$lib/practice/ledger';
	import type { MatchState } from '$lib/schnapsen/match';
	import { describeResult } from '$lib/schnapsen/result';
	import HomeLink from './home-link.svelte';
	import KeyHint from './key-hint.svelte';
	import Sheet from './sheet.svelte';
	import TableButton from './table-button.svelte';

	/**
	 * Between games: the result line and "Weiter". After the match: "Nochmal", other settings or
	 * back to the home page.
	 */
	let {
		match,
		open,
		onnext,
		onagain,
		onsettings
	}: {
		match: MatchState;
		open: boolean;
		onnext: () => void;
		onagain: () => void;
		onsettings: () => void;
	} = $props();

	const over = $derived(match.winner !== null);
	const result = $derived(match.resigned ? null : match.current.result);
	const won = $derived(over ? match.winner === 'player' : result?.winner === 'player');
	const gameNumber = $derived(match.games.length);

	const title = $derived.by(() => {
		if (!over) return won ? 'Spiel gewonnen' : 'Spiel verloren';
		if (match.resigned) return 'Aufgegeben';
		if (match.mode === 'bummerl') {
			return won ? 'Bummal gewonnen!' : 'Resi gewinnt das Bummal';
		}
		return won ? 'Gewonnen!' : 'Verloren';
	});

	const eyebrow = $derived.by(() => {
		if (over) return match.mode === 'bummerl' ? 'Partie beendet' : 'Einzelspiel beendet';
		return `Spiel ${gameNumber}`;
	});

	const confetti = Array.from({ length: 14 }, (_, i) => i);
</script>

<Sheet
	{open}
	{title}
	{eyebrow}
	dismissible={false}
	wide
	initialFocus={over ? '[data-again]' : '[data-next]'}
>
	{#if over && won}
		<div class="confetti" aria-hidden="true">
			{#each confetti as piece (piece)}
				<span style:--i={piece}></span>
			{/each}
		</div>
	{/if}

	{#if result}
		<p class="line" class:won={result.winner === 'player'}>{describeResult(result)}</p>
		<dl class="facts">
			<div>
				<dt>Du</dt>
				<dd>
					<b>{result.points.player}</b> Augen
					<span>{tricksLabel(result.tricks.player)}</span>
				</dd>
			</div>
			<div>
				<dt>Resi</dt>
				<dd>
					<b>{result.points.computer}</b> Augen
					<span>{tricksLabel(result.tricks.computer)}</span>
				</dd>
			</div>
		</dl>
	{:else if match.resigned}
		<p class="line">Du hast aufgegeben. Resi gewinnt die Partie.</p>
	{/if}

	{#if match.mode === 'bummerl'}
		<div class="score" aria-label="Bummal-Stand">
			<span class="tag">Bummal</span>
			<span class="side">Du <b>{match.remaining.player}</b></span>
			<span class="colon">:</span>
			<span class="side"><b>{match.remaining.computer}</b> Resi</span>
		</div>
		{#if over && !match.resigned}
			<p class="games">
				Nach {match.games.length === 1 ? 'einem Spiel' : `${match.games.length} Spielen`} ·
				{won ? 'du hast' : 'Resi hat'}
				{pointsLabel(7)} geholt
			</p>
		{/if}
	{/if}

	<div class="buttons" class:two={over}>
		{#if over}
			<TableButton variant="outline" onclick={onsettings}>
				<SlidersHorizontal size={17} /> Andere Einstellungen
			</TableButton>
			<TableButton variant="primary" data-again onclick={onagain}>
				<RotateCcw size={17} /> Nochmal
			</TableButton>
		{:else}
			<TableButton variant="primary" data-next onclick={onnext}>
				Weiter <ArrowRight size={18} />
				<KeyHint key="Enter" />
			</TableButton>
		{/if}
	</div>
	{#if over}
		<HomeLink />
	{/if}
</Sheet>

<style>
	.line {
		margin: -4px 0 16px;
		font-size: 16px;
		line-height: 1.45;
		color: var(--muted-ink);
	}

	.line.won {
		color: var(--ink);
	}

	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 0 0 14px;
		border: 1px solid var(--line);
		border-radius: 16px;
		overflow: hidden;
	}

	.facts div {
		padding: 10px 14px;
	}

	.facts div + div {
		border-left: 1px solid var(--line);
	}

	dt {
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	dd {
		margin: 4px 0 0;
		font-size: 14px;
		color: var(--muted-ink);
	}

	dd b {
		font-family: var(--font-serif);
		font-size: 26px;
		font-weight: 600;
		color: var(--ink);
	}

	dd span {
		display: block;
		font-size: 12.5px;
	}

	.score {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 12px 8px 8px;
		border-radius: 999px;
		background: var(--paper-sunk);
		font-size: 13px;
		font-weight: 700;
		color: var(--muted-ink);
	}

	.score b {
		font-family: var(--font-serif);
		font-size: 22px;
		font-weight: 600;
		color: var(--ink);
	}

	.tag {
		padding: 6px 9px;
		border-radius: 999px;
		background: var(--orange);
		color: var(--on-orange);
		font-size: 10px;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.side {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
	}

	.games {
		margin: 10px 0 0;
		font-size: 13px;
		color: var(--muted-ink);
	}

	.buttons {
		display: grid;
		gap: 10px;
		margin-top: 20px;
	}

	.buttons.two {
		grid-template-columns: 1fr 1fr;
	}

	.buttons :global(.tbtn) {
		min-height: 52px;
		font-size: 16px;
	}

	.buttons.two :global(.tbtn) {
		font-size: 14.5px;
		padding-inline: 10px;
	}

	.confetti {
		position: absolute;
		top: 30px;
		left: 50%;
		pointer-events: none;
	}

	.confetti span {
		position: absolute;
		width: 7px;
		height: 12px;
		border-radius: 2px;
		background: var(--orange);
		opacity: 0;
		animation: burst 1.2s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
		animation-delay: calc(var(--i) * 25ms);
		--angle: calc(var(--i) * 25.7deg);
	}

	.confetti span:nth-child(3n) {
		background: #e8b33a;
	}

	.confetti span:nth-child(3n + 1) {
		background: #2f8a63;
	}

	@keyframes burst {
		0% {
			opacity: 1;
			transform: rotate(var(--angle)) translateY(0) rotate(0deg);
		}
		100% {
			opacity: 0;
			transform: rotate(var(--angle)) translateY(-120px) rotate(320deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.confetti {
			display: none;
		}
	}
</style>
