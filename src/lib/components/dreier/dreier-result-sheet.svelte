<script lang="ts">
	import { ArrowRight, RotateCcw, SlidersHorizontal } from '@lucide/svelte';
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import HomeLink from '$lib/components/practice/home-link.svelte';
	import KeyHint from '$lib/components/practice/key-hint.svelte';
	import Sheet from '$lib/components/practice/sheet.svelte';
	import TableButton from '$lib/components/practice/table-button.svelte';
	import {
		describeMatchResult,
		describeResult,
		SEATS,
		SEAT_NAMES,
		type MatchState,
		type Seat
	} from '$lib/dreier';
	import { bummalMark } from '$lib/practice/dreier-ledger';
	import { tricksLabel } from '$lib/practice/ledger';
	import { cardKey } from '$lib/schnapsen/cards';

	/**
	 * After each game: who played what, won or lost and why, the value with its parts, who writes,
	 * and everybody's remaining points. After the Partie: the winners, Bummal per player, and
	 * "Nochmal", "Andere Einstellungen" or "Zur Startseite".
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

	const over = $derived(match.winners !== null);
	const result = $derived(match.resigned ? null : match.current.result);
	const text = $derived(result ? describeResult(result) : null);
	const wonGame = $derived(result?.winners.includes('player') ?? false);
	const wonMatch = $derived(match.winners?.includes('player') ?? false);
	const names = (seats: readonly Seat[]) => seats.map((seat) => SEAT_NAMES[seat]).join(' und ');

	const title = $derived.by(() => {
		if (!over) return wonGame ? 'Spiel gewonnen' : 'Spiel verloren';
		if (match.resigned) return 'Aufgegeben';
		if (wonMatch) return match.mode === 'bummerl' ? 'Bummal gewonnen!' : 'Gewonnen!';
		const winners = match.winners ?? [];
		const verb = winners.length > 1 ? 'gewinnen' : 'gewinnt';
		return match.mode === 'bummerl' ? `${names(winners)} ${verb} das Bummal` : 'Verloren';
	});
	const eyebrow = $derived.by(() => {
		if (over) return match.mode === 'bummerl' ? 'Partie beendet' : 'Einzelspiel beendet';
		return `Spiel ${match.games.length}`;
	});
	/** Points each seat wrote in the last game, for "−9" next to the remaining points. */
	const lastWritten = $derived(result?.written ?? null);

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
	{#if over && wonMatch}
		<div class="confetti" aria-hidden="true">
			{#each confetti as piece (piece)}
				<span style:--i={piece}></span>
			{/each}
		</div>
	{/if}

	{#if result && text}
		<p class="headline" class:won={wonGame}>{text.headline}</p>
		<p class="reason">{text.reason}.</p>

		{#if result.instantHand}
			<div class="shown" aria-label="Gezeigte Karten">
				{#each result.instantHand as card (cardKey(card))}
					<span class="card"><PlayingCard deck={match.deck} {card} /></span>
				{/each}
			</div>
		{/if}

		<dl class="facts">
			<div>
				<dt>Alleinspieler</dt>
				<dd>
					<span class="who">{SEAT_NAMES[result.declarer]}</span>
					<b>{result.augen.declarer}</b> Augen
					<span class="sub">{tricksLabel(result.tricks.declarer)}</span>
				</dd>
			</div>
			<div>
				<dt>Gegenspieler</dt>
				<dd>
					<span class="who">{names(result.defenders)}</span>
					<b>{result.augen.defenders}</b> Augen
					<span class="sub">{tricksLabel(result.tricks.defenders)}</span>
				</dd>
			</div>
		</dl>

		<div class="value">
			<p class="parts">{text.value}</p>
			<p class="written">{text.written}.</p>
		</div>
	{/if}

	{#if over}
		<p class="line">{describeMatchResult(match)}</p>
	{/if}

	{#if match.mode === 'bummerl'}
		<div class="standing" role="table" aria-label="Bummal-Stand">
			<div role="row" class="row">
				{#each SEATS as seat (seat)}
					{@const written = lastWritten?.[seat] ?? 0}
					{@const mark = bummalMark(match, seat)}
					<div role="cell" class="seat" class:winner={match.winners?.includes(seat)}>
						<span class="name">{SEAT_NAMES[seat]}</span>
						<span class="left">
							<b>{match.remaining[seat]}</b>
							{#if written > 0}<span class="minus">−{written}</span>{/if}
						</span>
						{#if mark}
							<span class="mark"><span aria-hidden="true">{mark.dots}</span> {mark.name}</span>
						{/if}
					</div>
				{/each}
			</div>
		</div>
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
	.headline {
		margin: -4px 0 2px;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.35;
		color: var(--muted-ink);
	}

	.headline.won {
		color: var(--ink);
	}

	.reason,
	.line {
		margin: 0 0 14px;
		font-size: 15px;
		line-height: 1.45;
		color: var(--muted-ink);
	}

	.line {
		margin-top: 4px;
		color: var(--ink);
		font-weight: 650;
	}

	.shown {
		display: flex;
		justify-content: center;
		margin: 0 0 14px;
		padding-left: 18px;
	}

	.card {
		display: block;
		width: min(64px, 15vw);
		margin-left: -18px;
		border-radius: 6% / 3.75%;
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.22);
	}

	.facts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 0 0 12px;
		border: 1px solid var(--line);
		border-radius: 16px;
		overflow: hidden;
	}

	.facts div {
		min-width: 0;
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

	.who {
		display: block;
		font-weight: 700;
		color: var(--ink);
	}

	dd b {
		font-family: var(--font-serif);
		font-size: 24px;
		font-weight: 600;
		color: var(--ink);
	}

	.sub {
		display: block;
		font-size: 12.5px;
	}

	.value {
		margin: 0 0 14px;
		padding: 10px 14px;
		border-radius: 14px;
		background: var(--paper-sunk);
	}

	.parts {
		margin: 0;
		font-size: 14px;
		font-weight: 650;
		line-height: 1.4;
		color: var(--ink);
	}

	.written {
		margin: 3px 0 0;
		font-size: 13.5px;
		line-height: 1.4;
		color: var(--muted-ink);
	}

	.row {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		border: 1px solid var(--line);
		border-radius: 16px;
		overflow: hidden;
	}

	.seat {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		min-width: 0;
		padding: 8px 6px;
		text-align: center;
	}

	.seat + .seat {
		border-left: 1px solid var(--line);
	}

	.seat.winner {
		background: var(--selected-bg);
	}

	.name {
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--muted-ink);
	}

	.left {
		display: inline-flex;
		align-items: baseline;
		gap: 5px;
	}

	.left b {
		font-family: var(--font-serif);
		font-variant-numeric: lining-nums tabular-nums;
		font-size: 26px;
		font-weight: 600;
		color: var(--ink);
	}

	.minus {
		font-size: 13px;
		font-weight: 750;
		color: var(--accent-ink);
	}

	.mark {
		font-size: 12px;
		font-weight: 750;
		color: var(--accent-ink);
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
