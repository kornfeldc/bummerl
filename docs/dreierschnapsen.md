# Dreierschnapsen: you against Franz and Resi

The three-player game in the practice mode (`/ueben`): you against two computer players, Franz and Resi. Dreierschnapsen is also called Talonschnapsen or Staperlschnapsen. It is the three-player form of Bauernschnapsen.

The design was agreed on 2026-12-19. schnapsen.at has no three-player game, so the rules follow the majority of these sources:

- German and English Wikipedia ("Dreierschnapsen")
- bauernschnapsen.eu
- DonkeyCat's Bauernschnopsn rules
- schnapsen.online
- pagat.com, for the Carinthian notes
- Piatnik's rules booklet, which is the outlier

The research notes with sources were collected in the session; this document is the binding spec. Never copy texts, art or code from any of these sites. The rules sheet in the app explains everything in our own words.

Everything that is shared with the two-player mode (cards, decks, sheets, motion, settings, offline support, mobile-first layout rules) follows `docs/practice-mode.md`.

## Rules

There are no rule options. Where the sources disagree, the decision below is final.

### Seats and deal

- **Seats:** you sit at the bottom (`player`), Franz top left (`franz`), Resi top right (`resi`). Play runs clockwise: `player → franz → resi → player`.
- **Roles:** the dealer is chosen at random for the first game, then the deal passes clockwise.
  - Vorhand: the seat after the dealer.
  - Mittelhand: the seat after Vorhand.
  - Hinterhand: the dealer.
- **Cards:** 20 cards, Ass 11, Zehner 10, König 4, Ober 3, Unter 2. They are dealt in packets:
  1. 3 cards each, starting with Vorhand.
  2. Trump is fixed (see below).
  3. 2 cards face down as the talon.
  4. 3 more cards each, starting with Vorhand.
- **Trump (Atout):** Vorhand sees only the first 3 cards and either:
  - names a suit (any of the four), or
  - turns up ("aufschlagen"). The first card of Vorhand's second packet is shown to everyone, and its suit is trump. The card stays in Vorhand's hand, and everyone knows he holds it.
  - **Redeal:** if Vorhand's first 3 cards are three Unter, he may instead ask for a new deal. The same dealer deals again with a fresh shuffle.

### Contracts

| Contract              | Value | Who may bid                                   | Trump                 | Goal of the declarer                                                | Lead                              | 20/40 | Kontra |
| --------------------- | ----- | --------------------------------------------- | --------------------- | ------------------------------------------------------------------- | --------------------------------- | ----- | ------ |
| Normalspiel           | 1–3   | Vorhand only, by default when everyone passes | yes                   | 66 Augen, see below                                                 | Vorhand                           | yes   | yes    |
| Bettler               | 4     | anyone                                        | no                    | take no trick                                                       | declarer                          | no    | yes    |
| Ass-Bettler           | 5     | anyone holding an Ass                         | no                    | take no trick, at least one Ass in the hand played                  | declarer                          | no    | yes    |
| Schnapser             | 6     | Vorhand only                                  | yes                   | see Schnapser below                                                 | Vorhand                           | yes   | yes    |
| Gang                  | 9     | anyone                                        | no                    | win all 6 tricks                                                    | declarer                          | no    | yes    |
| Zehnerloch            | 10    | anyone                                        | no                    | win all 6 tricks, card order Zehner > König > Ober > Unter > Ass    | declarer                          | no    | yes    |
| Bauernschnapser       | 12    | Vorhand only                                  | yes                   | win all 6 tricks                                                    | Vorhand (= declarer)              | no    | yes    |
| Kontraschnapser       | 12    | Mittelhand or Hinterhand                      | yes (Vorhand's trump) | see Schnapser below                                                 | **Vorhand**, against the declarer | yes   | yes    |
| Farbenringerl         | 18    | anyone                                        | no                    | hold all 5 cards of one suit; then instant win, or win all 6 tricks | declarer                          | no    | no     |
| Kontrabauernschnapser | 24    | Mittelhand or Hinterhand                      | yes                   | win all 6 tricks                                                    | **Vorhand**, against the declarer | no    | no     |
| Herrenschnapser       | 24    | Vorhand only                                  | yes                   | hold all 5 trumps; then instant win, or win all 6 tricks            | Vorhand (= declarer)              | no    | no     |

- **Card order:** Ass > Zehner > König > Ober > Unter in every contract except Zehnerloch.
- **No trump:** in contracts without trump, the trump named in the deal has no effect.
- **Full suit and instant win (Farbenringerl, Herrenschnapser):** the declarer's hand after the talon step (after discarding, or the original 6 cards when playing ohne Talon) must hold **all 5 cards of one suit**: any suit for the Farbenringerl, the trump suit for the Herrenschnapser. Before any card is played:
  - **Without that full suit**, the declarer loses immediately. Each defender writes the contract's value. The hand is shown to everyone.
  - **With the full suit and an Ass of another suit** as the sixth card, he wins immediately. The hand is shown to everyone.
  - **With the full suit and any other sixth card**, play goes on and he must win all 6 tricks.

- **Schnapser and Kontraschnapser:** the declarer must win every trick until he has won. He wins as soon as one of these holds:
  - **66 Augen** (tricks plus counted 20/40) within the first 4 tricks;
  - he has **won 3 tricks and announced a 20**;
  - he has **won 2 tricks and announced a 40**.

  He loses as soon as a defender wins a trick, or when 4 tricks are done and none of the conditions holds. His 20/40 count once he has a trick, so an announcement made on the first lead counts after trick 1.

### Bidding

- **Order:** open auction, starting with Vorhand and going clockwise. A player on turn either passes ("Weiter") or announces a contract that **beats** the current highest bid.
  - A player who passed is out for this game.
  - The auction ends when every player except the highest bidder has passed.
  - If all three pass without a bid, Vorhand is the declarer of the **Normalspiel**.
- **Ohne Talon:** any announced contract can be announced "ohne Talon". The declarer then never takes the talon, and the contract is worth +1.
  - Farbenringerl and Herrenschnapser may only be announced ohne Talon when the bidder's 6 cards already hold all 5 cards of one suit (Herrenschnapser: all 5 trumps). Announced mit Talon they are allowed with any hand, as a gamble on the talon.
- **Ranking bids,** key `(base value, ohne Talon, seat priority)`:
  - A higher base value always beats a lower one.
  - With equal base values, "ohne Talon" beats "mit Talon".
  - Then seat priority decides: Vorhand beats Mittelhand, which beats Hinterhand.
  - So a player with higher priority may announce the same contract (or one of the same value) and take the bid over, for example Vorhand after Mittelhand's Gang. Equal-value pairs are Bauernschnapser/Kontraschnapser (12) and Kontrabauernschnapser/Herrenschnapser (24).
- **Who may bid what:**
  - Vorhand-only contracts are unavailable once Vorhand has passed.
  - Ass-Bettler may only be announced while holding an Ass.
  - Farbenringerl and Herrenschnapser ohne Talon need the full suit in hand (see above); mit Talon they are always allowed.
  - The Normalspiel is never announced. It only arises when everyone passes.

### Talon, discarding, raising

- **When everyone passed:** Vorhand chooses "Talon aufnehmen" or "Ohne Talon spielen". "Ohne Talon" means Normalspiel +1, and the contract can no longer be raised.
- **Taking the talon:** a declarer whose bid was "mit Talon" (or who chose to take it) takes both talon cards. Nobody else sees them. He then **discards ("legt weg") any 2 cards face down**.
  - The discards count for nobody.
  - In Ass-Bettler, at least one Ass must stay in the hand.
  - The talon may be used in **every** contract, Bettler and Normalspiel included.
- **Raising:** after discarding, the declarer may raise to any contract with a **higher base value** that his seat may bid, or keep his contract. The raised contract is "mit Talon".
  - Raising to Ass-Bettler needs an Ass in the hand.
  - Raising to Farbenringerl needs all 5 cards of one suit in the hand after discarding; raising to Herrenschnapser needs all 5 trumps.
- **Ohne Talon:** the talon stays face down and counts for nobody.

### Kontra and Re

- **When:** after the talon step and before the first card. A short round asks each defender in turn, clockwise from the declarer: "Kontra" or "Weiter".
  - The first Kontra doubles the value (×2) for the whole contract and both defenders; nobody else is asked.
  - The declarer may then answer "Re" (×4) or "Weiter".
- **Not allowed** for Farbenringerl, Kontrabauernschnapser and Herrenschnapser. The round is skipped for them.

### Trick play

- **Lead:** the seat given in the contract table leads the first trick. The trick winner leads the next.
- **Follow rules, from the first trick and towards everyone,** including the other defender:
  1. **Can follow suit:** you must play a card of the led suit.
     - If the trick is currently won by a card of the led suit, you must beat it if you can.
     - If it is already won by a trump (the led suit is not trump), any card of the led suit is allowed.
  2. **Cannot follow, contract has trump, you hold trumps:** you must trump. If the trick is already trumped, you must overtrump if you can, otherwise play any trump.
  3. **Otherwise:** any card.
- **Trick winner:** the highest trump in the trick, or else the highest card of the led suit, in the contract's card order.
- **20/40:** only in Normalspiel, Schnapser and Kontraschnapser.
  - Announced by the player on lead, by leading König or Ober of a pair he holds. It is 40 in trump, else 20.
  - Defenders may announce too; theirs count for the defending side.
  - A side's announcements count once that side has won a trick.
- **First tricks:** the first trick of each side (the declarer's first trick, and the defenders' first trick, whoever of the two won it) stays visible to everyone for the rest of the game.

### Auflegen

- **What:** the declarer lays his cards down ("aufgelegt") and wins the contract at once, with its full value (ohne Talon and Kontra/Re included). His hand is shown to everyone.
- **When:** in the play phase of any announced contract (not the Normalspiel, whose value depends on the rest of the play), whenever the declarer is on turn, also in the middle of a trick.
- **Only when certain:** the declarer must have a way to play that wins against every layout of the cards he has not seen and every legal play of the defenders, choosing each card only from what he has seen so far. No guessing.
  - He knows his hand, his discards and every card played. The follow rules tell him more: a defender who does not follow suit has none of it (in a trump contract also no trump unless he trumps), one who follows without beating has no higher card of the suit, one who trumps without overtrumping has no higher trump. The turned-up card stays in Vorhand's hand until played, and a defender who announced 20/40 holds the other half of the pair.
  - A face-down talon (ohne Talon) is unseen too: it may hold any two of the unseen cards.
- **In the app:** the button "Auflegen" appears only when the contract is certain; there is no "falsch aufgelegt". Franz and Resi lay down as soon as their contract is certain.
- **The check** (`src/lib/dreier/claim.ts`) is an exact search over the public play with a node limit; a search that hits the limit counts as not certain. It runs in the computer players' worker, and the engine checks it again when a claim is applied. `legalActions` does not list `claim`.

### Normalspiel

- The declarer plays against the two defenders, who add their Augen and 20/40 together.
- **66:** as soon as a side has 66 Augen (trick points plus counted 20/40), the game ends automatically and that side wins. This happens after a trick, or after an announcement by a side that already has a trick.
- **Value:**
  - 1 if the losing side has 33 Augen or more;
  - 2 if it has fewer than 33;
  - 3 if it has no trick.

  Plus 1 for ohne Talon.

- **Last trick:** if all 6 tricks are played and no side reached 66 (possible because the discards count for nobody), the side that won the last trick wins 1 point (+1 ohne Talon).

### Scoring and the Partie

- **Game value:** `(base value or Normalspiel 1/2/3) + (ohne Talon ? 1 : 0)`, times the Kontra multiplier (1, 2 or 4).
  - If the declarer wins, **only he** writes the value.
  - If he loses, **each defender** writes the full value.
- **Partie:** either a single game ("Einzelspiel") or a **Bummal (24)**, which is the default.
  - Every player starts at 24 and counts down; written points are subtracted.
  - The Partie ends after the game in which any player reaches 0 or less. Every player at 0 or below wins, so two winners are possible.
- **Bummal for each non-winner:**
  - 1 normally;
  - **2 (Schneider)** if he is still at 24 and has written nothing in the Partie;
  - **4 (Retourschneider)** if the winner was still at 24 before the final game while both other players stood at 1.
- **Aufgeben:** ends the Partie. You count as a non-winner, and the computer(s) with the fewest remaining points win.

## Computer players

Franz and Resi play at the same level, chosen in the setup:

- `leicht`
- `mittel` (default)
- `schwer`

Every level lays down ("Auflegen") as soon as its contract is certain.

Each waits about 0.9 s before every action. A computer decides only from its own seat's view: its hand, public information, its side's tricks, the first tricks, and the talon only if it took the talon itself. It never sees other hands, the talon or the discards of others. It remembers every card played.

- **leicht:**
  - Names its longest suit as trump (turns up when it has no two cards of one suit).
  - Only bids when its hand is obviously strong for Gang, Bauernschnapser or Bettler; otherwise passes.
  - Never says Kontra or Re.
  - Discards its lowest non-trump cards, keeping pairs.
  - Plays a random legal card but always announces a 20/40 it holds when leading.
- **mittel:** card play by Perfect Information Monte Carlo (PIMC).
  - It samples about 24 hidden-card layouts consistent with everything it has seen:
    - voids shown by not following suit or not trumping;
    - "could not beat" shown by not taking a trick;
    - known cards: a turned-up card and its own discards.
  - It solves each layout exactly with a double-dummy search for the contract's goal and plays the card with the best average result.
  - Bidding, discarding and raising: heuristics plus sampled evaluation. It bids a contract when the estimated win chance is at least 70%.
  - Kontra when the defenders' estimated win chance is at least 70%; Re when its own is at least 70%.
- **schwer:**
  - Like mittel with about 120–200 samples per decision.
  - It scores by expected game points, including the Normalspiel's 1/2/3 and Kontra.
  - It weighs sampled layouts by the bids it has seen.
  - It enumerates every layout once few cards are hidden.
  - It bids at a 55% win chance when the stake pays, and doubles "auf Stand": Kontra when the declarer would win the Partie anyway.
- **Speed:** mittel and schwer run in a Web Worker and must decide within about 1 s on a phone. Use a time budget: stop sampling when the budget is used up. Without Worker support everything runs inline, with the same result for the same seed.
- **Defenders cooperate:** a computer defender plays for its side, for example by "schmieren" (putting Ass or Zehner on a trick its partner wins). That includes playing for the human when the human is its partner. The search optimises the side's result, not its own Augen.

## Screens

The layout rules of `docs/practice-mode.md` apply: one card size for every table card, compact layouts on short screens, 44 px touch targets, and checks at 320, 375 and 390 px plus the Duo sizes.

- **Setup (`/ueben`):** a new first choice, "Spiel": "Schnapsen" (zu zweit) or "Dreierschnapsen" (zu dritt).
  - Then Stärke (for both computers), Partie ("Bummal (24)" or "Einzelspiel"; the two-player game keeps "Bummal (7)"), and Karten.
  - A "Regeln" link opens the rules sheet.
  - The setup remembers the last game choice.
- **Saved games:** one saved Partie per game type. "Spiel fortsetzen" lists each saved Partie with its type.
- **Table, portrait:**
  - Top bar: close, title "Gegen Franz und Resi", Aufgeben, settings. On short screens the score chip ("Du 24 · Franz 24 · Resi 24") takes the title's place.
  - Franz top left, Resi top right. Each has a name row (bot icon, name, trick count, role badge "Alleinspieler" or "Gegenspieler", their 20/40) and a cut-off fan of face-down cards.
  - **Contract banner** under the opponents, once known: who plays what, trump icon and name, "ohne Talon", "Kontra"/"Re". For example: "Resi spielt Gang · Kontra". It glows briefly when a callout lands in it (see Callouts).
  - Middle: the talon (2 face-down cards) on the left. On the right the trick as a triangle: Franz's card top left, Resi's top right, yours bottom.
  - Your points row: during play, "34 Augen · 3 Stiche" for your side (combined when you defend), and the "Stiche" button.
  - The action area (see below) and your hand.
- **Table, landscape and desktop:** as in the two-player mode.
  - Landscape up to 759 px high: right-hand column with score chip, points and actions.
  - Large screens: side panel with the paper score sheet (Du / Franz / Resi, counting down from 24, with Bummal marks).
- **Action area by phase:**
  - **Trump (you are Vorhand):** your 3 cards are shown. In the middle of the table, a framed box with a softly glowing rim asks "Wähle Atout" and shows four large suit buttons (with suit icons). "Aufschlagen", and "Neu geben" when you hold three Unter, sit in the action row.
  - **Callouts:** every announcement is shown large in the middle of the table, on a paper card that grows out of the speaker's cards: the trump ("Resi wählt Atout: Schelle"), "Neu geben", bids ("Franz sagt an: Bettler", with "ohne Talon"), "Ohne Talon", raises ("erhöht auf"), and Kontra/Re (orange).
    - It stays about 1.5 s (your own calls about 0.85 s), and a tap or Enter lets it go at once. Passes ("Weiter") only get a speech bubble at the seat; every call also leaves its bubble there.
    - When the auction ends, the contract ("Franz spielt Bettler", trump or "kein Atout", "ohne Talon") stays about 2 s and then shrinks into the contract banner.
    - When play starts, the final contract with Kontra/Re and who leads ("Resi spielt aus") stays about 2.3 s and also shrinks into the banner.
  - **Bidding:** the computers' bids appear as callouts and as speech bubbles at their seats ("Bettler", "Weiter").
    - On your turn, a framed box with a softly glowing rim, like the trump choice, asks "Was sagst du an?" (with your role, the trump and the highest bid) and lists every contract you may still announce, ordered by value, each with its value and an ⓘ that opens the rules sheet at that contract. The contracts come in one after another.
    - On small phones and short landscape screens the box is compact (the note only). If it has to scroll, its foot fades out while there is more below.
    - It also has a switch "ohne Talon (+1)" and a large "Weiter" button.
  - **Talon (you are declarer):** the 2 talon cards fly into your hand, marked as new.
    - Tap 2 cards to lift them, then "Weglegen (2)".
    - Then "Spielen: <contract>" or "Erhöhen …", which lists the higher contracts in the same kind of box ("Erhöhen auf").
    - When everyone passed: first "Talon aufnehmen" or "Ohne Talon spielen".
  - **Kontra:** as a defender on turn: "Kontra" or "Weiter". As declarer after a Kontra: "Re" or "Weiter". The computers' answers appear as callouts (Kontra, Re) and bubbles.
  - **Play:** "20/40 ansagen" buttons as in the two-player game (two taps). No Zudrehen and no Atout tauschen.
- **Stiche sheet:** your side's tricks (yours, plus your partner's when you defend), and the other side's first trick.
- **Result sheet after each game:**
  - Who played what; won or lost and why (e.g. "Resi hat einen Stich gemacht"); the value with its parts (contract, ohne Talon, Kontra).
  - Who writes how many points, and the remaining points of all three.
  - At the end of the Partie: winner(s) and Bummal per player; "Nochmal" or "Andere Einstellungen".
- **Rules sheet ("Regeln"):** all contracts with value, goal, who may bid them and whether the talon and 20/40 apply; then deal, bidding, talon, Kontra, follow rules and scoring. Short German texts in our own words. It opens from the setup and the settings sheet, and at a contract from its ⓘ.

## Two-player mode: the computer is now Resi

In the two-player game the computer is called **Resi** everywhere: the opponent name row, the title ("Gegen Resi"), the hints and narration (e.g. "Resi spielt aus"), the score chip ("Du 7 : 7 Resi"), the score sheet column and the Stiche sheet ("1. Stich Resi"). Code identifiers (`computer` seat) stay unchanged.

## Code structure

- `src/lib/dreier/`: rules engine, browser-only and deterministic per seed. The structure follows `src/lib/schnapsen/`:
  - `cards`, shared from `$lib/schnapsen/cards`;
  - `rules.ts`: seats, roles, contracts, card order, trick winner, legal follow cards;
  - `game.ts`: state, phases, actions, events, results;
  - `claim.ts`: the "Auflegen" check (from the game or the declarer's view);
  - `match.ts`: Partie, scoring, Bummal, serialisation;
  - `view.ts`: per-seat view and event filtering;
  - tests next to each file.
- `src/lib/dreier/ai/`: computer players. leicht, mittel and schwer, a double-dummy solver, sampling, a worker and a client, mirroring `src/lib/schnapsen/ai/`.
- `src/lib/practice/dreier-game.svelte.ts`: controller for the three-player table, mirroring `practice-game.svelte.ts`.
- `src/lib/components/dreier/`: three-player table components. They reuse the practice components (cards, hand, sheets, top bar, buttons, motion) wherever possible.
