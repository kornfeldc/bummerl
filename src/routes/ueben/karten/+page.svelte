<script lang="ts">
	import PlayingCard from '$lib/components/cards/playing-card.svelte';
	import {
		DECK_STYLES,
		RANKS,
		SUITS,
		suitName,
		type Card,
		type DeckStyle
	} from '$lib/schnapsen/cards';

	const deckTitles: Record<DeckStyle, string> = {
		doppeldeutsch: 'Doppeldeutsch',
		franzoesisch: 'Französisch'
	};
	const hands: Card[][] = [
		[
			{ suit: 'herz', rank: 'O' },
			{ suit: 'herz', rank: 'U' },
			{ suit: 'schelle', rank: 'A' },
			{ suit: 'gruen', rank: '10' },
			{ suit: 'eichel', rank: 'K' }
		],
		[
			{ suit: 'eichel', rank: 'O' },
			{ suit: 'eichel', rank: 'U' },
			{ suit: 'gruen', rank: 'O' },
			{ suit: 'schelle', rank: 'U' },
			{ suit: 'herz', rank: 'A' }
		]
	];
	const handSizes = [67, 96];
	const tilt = [-7, -3.5, 0, 3.5, 7];
	const lift = [8, 2, 0, 2, 8];
</script>

<svelte:head><title>Kartenübersicht</title></svelte:head>

<main class="felt min-h-screen px-4 pt-6 pb-16 text-[#fffaf2]">
	<header class="mx-auto max-w-[860px]">
		<h1 class="font-serif text-3xl font-semibold">Kartenübersicht</h1>
		<p class="mt-1 text-sm text-[#cfe0d6]">Alle 40 Karten und die Rückseite, zur Freigabe.</p>
	</header>

	{#each DECK_STYLES as deck (deck)}
		<section class="mx-auto mt-10 max-w-[860px]" data-deck={deck}>
			<h2 class="font-serif text-2xl font-semibold">{deckTitles[deck]}</h2>
			{#each SUITS as suit (suit)}
				<h3 class="mt-5 mb-2 text-xs font-bold tracking-[0.14em] text-[#cfe0d6] uppercase">
					{suitName(deck, suit)}
				</h3>
				<div class="flex flex-wrap gap-3">
					{#each RANKS as rank (rank)}
						<div class="sheet-card w-[140px]" data-card="{deck}-{suit}-{rank}">
							<PlayingCard {deck} card={{ suit, rank }} />
						</div>
					{/each}
				</div>
			{/each}
		</section>
	{/each}

	<section class="mx-auto mt-10 max-w-[860px]">
		<h2 class="font-serif text-2xl font-semibold">Rückseite</h2>
		<div class="mt-3 flex items-start gap-3">
			<div class="sheet-card w-[140px]" data-card="back">
				<PlayingCard deck="doppeldeutsch" faceDown />
			</div>
			<div class="sheet-card w-[96px]"><PlayingCard deck="doppeldeutsch" faceDown /></div>
			<div class="sheet-card w-[67px]"><PlayingCard deck="doppeldeutsch" faceDown /></div>
		</div>
	</section>

	<section class="mx-auto mt-10 max-w-[860px]" data-hands>
		<h2 class="font-serif text-2xl font-semibold">Handkarten am Handy</h2>
		{#each DECK_STYLES as deck (deck)}
			{#each handSizes as width (width)}
				<h3 class="mt-5 mb-1 text-xs font-bold tracking-[0.14em] text-[#cfe0d6] uppercase">
					{deckTitles[deck]} · {width} px
				</h3>
				<div class="flex flex-wrap gap-x-8 overflow-x-auto" data-hand="{deck}-{width}">
					{#each hands as hand, h (h)}
						<div class="flex items-end justify-center px-3 py-3">
							{#each hand as card, i (i)}
								<div
									class="sheet-card -mx-[7px]"
									style:width="{width}px"
									style:transform="rotate({tilt[i]}deg) translateY({lift[i]}px)"
								>
									<PlayingCard {deck} {card} />
								</div>
							{/each}
						</div>
					{/each}
				</div>
			{/each}
		{/each}
	</section>
</main>

<style>
	.felt {
		background: radial-gradient(ellipse 95% 62% at 50% 30%, #22765d 0%, #155343 55%, #0d3129 100%);
	}

	.sheet-card {
		flex: none;
		border-radius: 6% / 3.75%;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.25),
			0 8px 18px rgb(0 0 0 / 0.3);
	}
</style>
