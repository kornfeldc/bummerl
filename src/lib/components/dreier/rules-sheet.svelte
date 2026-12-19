<script module lang="ts">
	import type { ContractId } from '$lib/dreier';

	/** The goal of each contract, in a sentence or two. */
	export const CONTRACT_GOALS: Readonly<Record<ContractId, string>> = {
		normal:
			'Entsteht, wenn alle weiter sagen: Vorhand spielt allein. Wer zuerst 66 Augen hat (Stiche plus 20 und 40), gewinnt. Das zählt 1, gegen weniger als 33 Augen 2 und gegen keinen Stich 3 Punkte. Hat nach sechs Stichen niemand 66, gewinnt der letzte Stich 1 Punkt.',
		bettler: 'Du darfst keinen einzigen Stich machen. Es gibt kein Atout.',
		assBettler:
			'Wie der Bettler: kein Stich, kein Atout. Ansagen darfst du ihn nur mit einem Ass, und ein Ass muss in der Hand bleiben, auch beim Weglegen.',
		schnapser:
			'Mit Atout. Du musst jeden Stich machen, bis du gewonnen hast: mit 66 Augen in den ersten vier Stichen, mit drei Stichen und einem Zwanziger oder mit zwei Stichen und einem Vierziger.',
		gang: 'Ohne Atout. Du musst alle sechs Stiche machen.',
		zehnerloch:
			'Ohne Atout, alle sechs Stiche, aber in anderer Reihenfolge: Zehner, König, Ober, Unter, Ass. Das Ass ist hier die kleinste Karte.',
		bauernschnapser: 'Mit Atout. Du musst alle sechs Stiche machen und spielst selbst aus.',
		kontraschnapser:
			'Der Schnapser gegen Vorhand: mit Vorhands Atout, dieselben Ziele wie beim Schnapser, aber Vorhand spielt gegen dich aus.',
		farbenringerl:
			'Ohne Atout. Nach dem Talon musst du alle fünf Karten einer Farbe halten, sonst ist das Spiel sofort verloren. Ist deine sechste Karte ein Ass, gewinnst du sofort; sonst musst du alle sechs Stiche machen. Ohne Talon darfst du es nur mit allen fünf Karten ansagen.',
		kontrabauernschnapser:
			'Mit Atout. Du musst alle sechs Stiche machen, und Vorhand spielt gegen dich aus.',
		herrenschnapser:
			'Mit Atout. Nach dem Talon musst du alle fünf Atout halten, sonst ist das Spiel sofort verloren. Ist deine sechste Karte ein Ass, gewinnst du sofort; sonst musst du alle sechs Stiche machen. Ohne Talon darfst du ihn nur mit allen fünf Atout ansagen.'
	};

	/** The id of a contract's section, for the ⓘ buttons. */
	export const ruleAnchor = (contract: ContractId) => `regel-${contract}`;
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import Sheet from '$lib/components/practice/sheet.svelte';
	import { CONTRACT_IDS, CONTRACTS, type Contract } from '$lib/dreier';

	/** "Regeln": every contract, then deal, bidding, talon, Kontra, following suit and scoring. */
	let {
		open,
		anchor = null,
		onclose
	}: { open: boolean; anchor?: ContractId | null; onclose: () => void } = $props();

	let body: HTMLElement | undefined = $state();

	$effect(() => {
		if (!open || !body) return;
		const target = anchor;
		void tick().then(() => {
			const element = target ? body?.querySelector<HTMLElement>(`#${ruleAnchor(target)}`) : null;
			const dialog = body?.closest('dialog');
			if (element) element.scrollIntoView({ block: 'start' });
			else dialog?.scrollTo({ top: 0 });
		});
	});

	function who(contract: Contract): string {
		switch (contract.bidders) {
			case 'anyone':
				return contract.needsAss ? 'alle mit einem Ass' : 'alle';
			case 'vorhand':
				return 'nur Vorhand';
			case 'others':
				return 'Mittelhand oder Hinterhand';
			case 'nobody':
				return 'niemand, es entsteht von selbst';
		}
	}

	function value(contract: Contract): string {
		return contract.id === 'normal' ? '1–3' : String(contract.value);
	}

	function jump(contract: ContractId) {
		body
			?.querySelector(`#${ruleAnchor(contract)}`)
			?.scrollIntoView({ block: 'start', behavior: 'smooth' });
	}
</script>

<Sheet {open} title="Regeln" eyebrow="Dreierschnapsen" wide {onclose}>
	<div class="rules" bind:this={body}>
		<p class="lead">
			Du spielst gegen Franz und Resi. In jedem Spiel spielt einer allein, der Alleinspieler, gegen
			die beiden anderen, die Gegenspieler. Alleinspieler wird, wer das höchste Spiel ansagt.
		</p>

		<nav class="index" aria-label="Spiele">
			{#each CONTRACT_IDS as id (id)}
				<button type="button" onclick={() => jump(id)}>{CONTRACTS[id].name}</button>
			{/each}
		</nav>

		<h3>Die Spiele</h3>
		{#each CONTRACT_IDS as id (id)}
			{@const contract = CONTRACTS[id]}
			<section class="contract" id={ruleAnchor(id)}>
				<h4><span>{contract.name}</span><span class="value">{value(contract)}</span></h4>
				<p>{CONTRACT_GOALS[id]}</p>
				<dl>
					<div>
						<dt>Ansagen</dt>
						<dd>{who(contract)}</dd>
					</div>
					<div>
						<dt>Atout</dt>
						<dd>{contract.trump ? 'ja' : 'nein'}</dd>
					</div>
					<div>
						<dt>Talon</dt>
						<dd>ja</dd>
					</div>
					<div>
						<dt>20 und 40</dt>
						<dd>{contract.announcements ? 'ja' : 'nein'}</dd>
					</div>
					<div>
						<dt>Ausspiel</dt>
						<dd>{contract.lead === 'vorhand' ? 'Vorhand' : 'Alleinspieler'}</dd>
					</div>
					<div>
						<dt>Kontra</dt>
						<dd>{contract.kontra ? 'ja' : 'nein'}</dd>
					</div>
				</dl>
			</section>
		{/each}

		<h3>Geben und Atout</h3>
		<p>
			Gespielt wird mit 20 Karten: Ass 11, Zehner 10, König 4, Ober 3 und Unter 2 Augen. Der Geber
			wechselt im Uhrzeigersinn. Nach ihm kommt Vorhand, dann Mittelhand; der Geber selbst ist
			Hinterhand.
		</p>
		<p>
			Zuerst bekommt jeder drei Karten. Vorhand sieht nur diese drei und bestimmt Atout: Entweder
			nennt er eine Farbe, oder er schlägt auf. Dann zählt die Farbe der ersten Karte seiner
			nächsten drei; alle sehen sie, und sie bleibt in seiner Hand. Mit drei Untern darf Vorhand neu
			geben lassen.
		</p>
		<p>Dann liegen zwei Karten verdeckt als Talon in der Mitte, und jeder bekommt drei weitere.</p>

		<h3>Ansagen</h3>
		<p>
			Reihum, mit Vorhand beginnend, sagt jeder ein höheres Spiel an oder „Weiter“. Wer weiter sagt,
			ist für dieses Spiel draußen. Das Ansagen endet, wenn alle außer dem Höchsten weiter gesagt
			haben.
		</p>
		<p>
			Ein höherer Wert schlägt immer. Bei gleichem Wert schlägt „ohne Talon“ ein Spiel mit Talon,
			sonst Vorhand die Mittelhand und Mittelhand die Hinterhand. Sagen alle weiter, spielt Vorhand
			das Normalspiel.
		</p>

		<h3>Talon und Weglegen</h3>
		<p>
			Wer mit Talon spielt, nimmt die zwei Karten auf, ohne sie zu zeigen, und legt danach zwei
			beliebige Karten verdeckt weg. Weggelegte Karten zählen für niemanden. Danach darf er auf ein
			höheres Spiel erhöhen, das er ansagen dürfte.
		</p>
		<p>
			Ohne Talon bleibt der Talon liegen, zählt für niemanden, und das Spiel ist einen Punkt mehr
			wert. Haben alle weiter gesagt, wählt Vorhand: Talon aufnehmen oder ohne Talon spielen; ohne
			Talon kann er nicht mehr erhöhen.
		</p>

		<h3>Kontra und Re</h3>
		<p>
			Vor der ersten Karte dürfen die Gegenspieler der Reihe nach Kontra geben: Das Spiel zählt dann
			doppelt, für beide. Der Alleinspieler kann mit Re antworten: vierfach. Farbenringerl,
			Kontrabauernschnapser und Herrenschnapser kennen kein Kontra.
		</p>

		<h3>Farbe bekennen und stechen</h3>
		<p>Vom ersten Stich an und gegenüber allen, auch dem Mitspieler, gilt:</p>
		<ol>
			<li>
				Farbe bekennen. Liegt die höchste Karte des Stichs in der ausgespielten Farbe, musst du sie
				übertreffen, wenn du kannst.
			</li>
			<li>
				Kannst du nicht bedienen und gibt es Atout, musst du stechen; liegt schon ein Atout im
				Stich, mit einem höheren, wenn du kannst.
			</li>
			<li>Sonst darfst du jede Karte spielen.</li>
		</ol>
		<p>
			Den Stich bekommt der höchste Atout, sonst die höchste Karte der ausgespielten Farbe. Wer ihn
			bekommt, spielt als Nächstes aus. Den ersten Stich jeder Seite dürfen alle jederzeit ansehen.
		</p>
		<p>
			20 und 40 gibt es nur im Normalspiel, Schnapser und Kontraschnapser: Wer ausspielt, zeigt
			König und Ober einer Farbe und spielt eine der beiden aus. In Atout sind das 40, sonst 20
			Augen. Sie zählen, sobald die eigene Seite einen Stich hat; die Gegenspieler zählen ihre
			zusammen.
		</p>

		<h3>Auflegen</h3>
		<p>
			Ist dem Alleinspieler sein angesagtes Spiel sicher, darf er auflegen: Er legt die Karten hin
			und gewinnt sofort. Sicher heißt, dass er gewinnt, wie immer die übrigen Karten verteilt sind
			und wie immer die Gegenspieler spielen. Er darf dabei nur wissen, was er gesehen hat: seine
			Karten, was er weggelegt hat und was im Spiel schon gefallen ist. Raten zählt nicht.
		</p>
		<p>
			Der Knopf „Auflegen“ erscheint, wenn du am Zug bist und dein Spiel sicher ist. Franz und Resi
			legen ebenso auf. Das Normalspiel kann man nicht auflegen: Sein Wert hängt davon ab, wie der
			Rest gespielt wird.
		</p>

		<h3>Zählen und Bummal</h3>
		<p>
			Ein Spiel ist so viel wert wie angesagt (das Normalspiel 1 bis 3), plus 1 ohne Talon, mal 2
			bei Kontra und mal 4 bei Re. Gewinnt der Alleinspieler, schreibt nur er den Wert. Verliert er,
			schreibt jeder Gegenspieler den vollen Wert.
		</p>
		<p>
			Im Bummal beginnt jeder bei 24 und zieht ab, was er schreibt. Wer nach einem Spiel bei 0 ist,
			gewinnt; das können auch zwei sein. Die anderen bekommen ein Bummal, zwei (Schneider), wer
			noch gar nichts geschrieben hat, und vier (Retourschneider), wenn der Sieger vor dem letzten
			Spiel noch bei 24 stand und beide anderen bei 1.
		</p>
	</div>
</Sheet>

<style>
	.rules {
		font-size: 15px;
		line-height: 1.5;
		color: var(--ink);
	}

	.rules p,
	.rules ol {
		margin: 0 0 10px;
	}

	.rules ol {
		padding-left: 22px;
	}

	.rules li + li {
		margin-top: 4px;
	}

	.lead {
		color: var(--muted-ink);
	}

	.index {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 14px 0 6px;
	}

	.index button {
		min-height: 36px;
		padding: 0 11px;
		border: 0;
		border-radius: 999px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--ink);
		font: inherit;
		font-size: 13px;
		font-weight: 650;
		cursor: pointer;
	}

	.index button:focus-visible {
		outline: 2px solid var(--orange);
		outline-offset: 2px;
	}

	@media (hover: hover) and (pointer: fine) {
		.index button:hover {
			background: var(--paper-hover);
		}
	}

	h3 {
		margin: 22px 0 8px;
		font-size: 11px;
		font-weight: 800;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}

	.contract {
		margin: 0 0 10px;
		padding: 12px 14px;
		border-radius: 16px;
		background: var(--paper-sunk);
		box-shadow: inset 0 0 0 1px var(--line);
		scroll-margin-top: 12px;
	}

	.contract p {
		margin: 4px 0 8px;
		font-size: 14px;
	}

	h4 {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
		margin: 0;
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 600;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.value {
		flex: none;
		font-variant-numeric: lining-nums tabular-nums;
		color: var(--accent-ink);
	}

	dl {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 128px), 1fr));
		gap: 4px 10px;
		margin: 0;
	}

	dl div {
		display: flex;
		gap: 5px;
		min-width: 0;
		font-size: 12.5px;
		line-height: 1.35;
	}

	dt {
		flex: none;
		font-weight: 750;
		color: var(--muted-ink);
	}

	dt::after {
		content: ':';
	}

	dd {
		margin: 0;
		min-width: 0;
	}
</style>
