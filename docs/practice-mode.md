# Practice Mode: Gegen den Computer

A 1:1 Schnapsen game against the computer. Its rules and behaviour follow the practice mode ("Üben") on schnapsen.at. The look, card art, code, sounds and texts are bummal's own. We never copy schnapsen.at's assets, and the screens are meant to look clearly nicer and more modern.

The design was agreed on 2026-12-18. The schnapsen.at research used their public rules and FAQ pages, their App Store listing, and their client build of 2026-12-14.

## Scope

- Public route `/ueben`. No login, and it runs entirely in the browser. It works offline through the service worker.
- Entry points: a button on the start page ("Gegen den Computer üben") and a link in the signed-in area.
- German only. The game is completely separate from the score-sheet games and never appears in "Meine Spiele". There are no Supabase tables.
- Out of scope:
  - the daily endgame puzzle (Tagesrätsel)
  - online play or ranking
  - other languages
  - ads
  - statistics
  - shuffle verification

## Rules

The rules are fixed. There are no rule options.

- **Cards:** 20 cards with 120 points in total. Ass 11, Zehner 10, König 4, Ober/Dame 3, Unter/Bube 2.
- **Deal:** the first dealer is chosen at random, then it alternates. Forehand gets 3 cards, then the dealer 3. The next card is turned face up as trump (Atout). Then forehand gets 2 and the dealer 2. The remaining 9 cards form the talon, with the trump card at its bottom. Forehand leads.
- **Open talon:** any card may be played. The trick winner draws first. The face-up trump card is drawn last.
- **Talon used up or closed:** a player must follow suit and win the trick if possible. If they can't follow suit, they must trump. Otherwise any card may be played.
- **20/40 announcements:**
  - Only when on lead, by leading the König or the Ober of the pair.
  - Allowed before the player's first trick. The points count once the player has won a trick.
  - Also allowed after the talon is closed or used up.
- **Swapping the trump card (Atout tauschen):**
  - Only on lead, with the trump Unter, and optional.
  - Allowed before the player's first trick, and even when only one face-down card is left above the trump card.
  - Not allowed after closing, and not once the trump card has been drawn.
- **Closing (Zudrehen):**
  - On lead, and also before the player's first trick.
  - Needs at least 2 face-down talon cards. The talon shrinks by 2 cards per trick, so closing is no longer possible once only 1 face-down card and the trump card are left.
  - A player may swap, close and lead in the same turn.
- **Tournament closing (always on):**
  - If the closer doesn't reach 66, the opponent gets 2 game points. It's 3 if the opponent had no trick at the moment of closing.
  - The last trick does not save the closer.
  - The opponent's tricks and announcements still count, and the opponent can reach 66 first.
- **Claiming 66 (Abmelden):** happens automatically, after a trick or after an announcement made by a player who already has a trick. A false claim is impossible.
- **Last trick:** if all cards are played and nobody has reached 66, the winner of the last trick wins 1 game point. This doesn't apply after closing.
- **Game points:**
  - 1 if the loser has 33 points or more.
  - 2 if the loser has fewer than 33 (Schneider).
  - 3 if the loser has no trick (Schwarz).
- **Match:** either a single game ("Einzelspiel") or a "Bummal (7 Punkte)", which is the default. The Bummal counts down from 7 for each side, and the first to reach 0 wins.

## Computer

On screen the computer is called **Resi** (since 2026-12-19, see `docs/dreierschnapsen.md`): "Gegen Resi", "Resi spielt aus", "Du 7 : 7 Resi", "1. Stich Resi". Code identifiers keep the `computer` seat.

Three levels: `leicht`, `mittel` (the default) and `schwer`. The computer waits about 0.85 s before each move. At no level does it see the player's hand or the talon order. It only uses what a player could know. Like the player, it may look at the opponent's first trick, and it remembers every card played on the table.

- **leicht:** plays a random legal card. It never swaps the trump card or closes. It may announce a pair by chance.
- **mittel:**
  - Always swaps in the trump Unter when it can.
  - On lead it always announces a pair it holds, preferring the 40, and leads the Ober.
  - Never closes.
  - While the talon is open:
    - It wins a trick with the cheapest higher card of the same suit.
    - It trumps only to win an Ass or a Zehner.
    - Otherwise it throws its cheapest card.
  - It takes any trick that gets it to 66.
  - After the talon is closed or used up, it leads its Asses first.
- **schwer:** everything `mittel` does, plus:
  - Tracks which cards it hasn't seen yet. Leads only cards that can't be beaten.
  - Closes when it already has points and its points plus (value of each unbeatable card + 3) reach at least 70.
  - Once the talon is used up, it searches every line of play and picks the one worth the most game points (1/2/3). It does not run that search after closing while cards remain in the talon.
  - Runs in a Web Worker so the screen never freezes.

## Table and screens

- **Style:** the polished bummal look. Green felt, paper-like cards with depth, the orange accent, serif headings, smooth card motion.
- **Mockups:** layout variant A was approved from the mockups made on 2026-12-18.
- **Phones and the folded iPhone Duo:** one column.
  1. Close, title ("Gegen Resi" with level and match type), Aufgeben and settings
  2. Bummal score chip
  3. The computer's face-down cards with its trick count
  4. Talon with the trump card lying crosswise under it and the cards-left count, next to the trick area
  5. The player's points ("34 Augen · 3 Stiche") and a "Stiche" button, spanning exactly the width of the hand
  6. Action buttons
  7. The player's hand at the bottom
- **Short portrait screens** (aspect ratio 1:2 or wider, up to 1000 px high: most phones in the browser, the folded and the upright unfolded Duo): the score chip takes the title's place in the top bar (from 360 px wide; below 440 px without its "Bummal" tag), and the buttons are 44 px high.
- **Very short portrait screens** (aspect ratio 3:5 or wider, or under 360 px wide): the computer's hand shows only the lower part of its cards, fading in under the top bar, with its name row below it; the player's hand runs off the bottom edge with about four fifths of each card visible. This lets all cards grow; on the folded Duo they are about 50% larger.
- **Landscape up to 759 px high** (phones, the unfolded Duo held sideways, short windows): points, score chip and action buttons move into a right-hand column, and both hands run off the edges as on very short portrait screens.
- **Upright unfolded Duo and tablets:** the phone column with more room.
- **Landscape from 860 × 760 px, tablet and desktop (variant A):** table plus a side panel with the paper score sheet (Du/Resi, counting down from 7). The title is centred over the table.
- **Won tricks lie on the winner's side:** the cards of a won trick fly to the player's "Stiche" button at the bottom or to the computer's trick count at the top. Tapping "Stiche" opens a sheet with the player's tricks and the computer's first trick, sized to read easily (close to table size on large screens), followed by the score sheet when no side panel shows it. Once the computer has a trick, tapping its trick count opens its first trick on its own, large, with the note that the opponent's first trick may always be looked at.
- **Card size:** every card on the table has the same size: the player's hand, the computer's hand, the talon, the trump card, the trick and the computer's shown 20/40 pair. It is the largest size at which all three card rows and the controls fit the screen, so on large screens the cards grow instead of leaving the felt empty. On short screens the two hands are cut off at the edges rather than shrunk. The "Stiche" sheet sizes its cards separately.
- **Viewports to check:**
  - 320, 375 and 390 px wide
  - folded Duo, about 466×678
  - unfolded Duo, about 626×890 in both orientations
  - phone landscape 844×390
  - desktop 1440×900

  The Duo sizes are estimates from its pixel resolutions (inner 1878×2670, outer 1398×2034), assuming 3× scaling. Check them on the device.

- **Playing cards:**
  - A single tap or click plays a legal card. Illegal cards are dimmed and can't be played.
  - Press and hold, or a mouse drag, reorders the hand.
  - On desktop, keys `1`–`5` play cards, `A` announces, `T` swaps the trump card, `Z` closes and `Enter` means "Weiter".
- **Actions:**
  - One "20/40 ansagen" button per available pair. Playing the König or Ober directly does not announce.
  - "Atout tauschen", "Zudrehen".
  - "Aufgeben" with the confirmation "Wirklich aufgeben? Die Partie ist dann verloren."
- **What the player sees:**
  - Their own points.
  - For the computer, only its trick count and announced pairs. When the computer announces, the pair is shown briefly.
  - The player can open all of their own tricks and the computer's first trick, at any time. The computer may look at the player's first trick in the same way.
  - The cards-left count, or "zu" after closing.
- **Between games:** a result line (e.g. "Du gewinnst dieses Spiel: 2 Punkte (66 erreicht)"). The next game starts when the player taps "Weiter". After the match: "Nochmal" (same settings) or "Andere Einstellungen".
- **Setup:** Stärke (level), Partie (Einzelspiel or Bummal) and Karten (deck), then start.
- **Settings (gear menu, saved per device):**
  - "Töne": our own card-placement click, on by default.
  - "Karten automatisch sortieren": on by default. Order: trump suit first, then alternating colours, Ass down to Unter.
- **Motion:** cards are dealt one by one and move at a fixed speed. With `prefers-reduced-motion`, cards appear without animation.
- **Persistence:** the match is saved locally after every move. Opening `/ueben` again offers "Spiel fortsetzen" or "Neues Spiel".

## Decks and card art

- **Two decks:**
  - Doppeldeutsch: Herz, Schelle, Grün (Laub), Eichel; Ass (Daus), Zehner, König, Ober, Unter.
  - Französisch: Herz, Karo, Pik, Treff; Ass, Zehner, König, Dame, Bube.
  - Suits map Herz↔Herz, Schelle↔Karo, Grün↔Pik, Eichel↔Treff.
- **Choosing the deck:** chosen per game. Setup preselects the last-used deck. The deck can't be changed during a game.
- **Drawing:** all 40 cards are drawn in-house as SVG. No third-party card art is used.
  - Each deck is modelled on the real printed deck.
  - The back is the same for both decks: a red lattice, an orange frame and a "b" monogram.
  - A full card sheet must be approved before the game UI is built on it.
- **Doppeldeutsch is the William Tell pattern (Austrian Type 4).** Conventions to reproduce:
  - Every card is double-headed, mirrored by a 180° rotation, with a thin dividing line in the middle.
  - Ober and Unter differ by where the suit sign sits. The Ober's is high, next to the head. The Unter's is low, at waist height near the dividing line.
  - Obers and Unters carry the character's name printed vertically beside the figure. Kings are on horseback and unnamed.
  - Characters:

    | Suit    | Ober              | Unter               |
    | ------- | ----------------- | ------------------- |
    | Herz    | Gessler           | Kuoni / Stauffacher |
    | Schelle | Stüssi / Melchtal | Itel Reding         |
    | Laub    | Rudenz            | Walter Fürst        |
    | Eichel  | Wilhelm Tell      | Rudolf Harras       |

  - Each Daus shows a season scene with the season's name (Frühling, Sommer, Herbst, Winter) at the top between two suit signs.
  - Pip cards use Roman numerals. The Zehner has "X" at the top centre and ten pips in two columns.
  - No corner indices.
  - Suit colours:
    - Herz: red.
    - Schelle: gold bell with a red band.
    - Laub: leaf ending in three tips, green and yellow.
    - Eichel: acorn with a red and yellow cap on a green cup.
  - Figures: flat red, blue, green and yellow on cream, with black linework.
- **Französisch is modelled on the Austrian French-suited deck:** double-headed court figures and corner indices A, 10, K, D, B.
- **Legal:** no Piatnik trademarks, maker panels or tax stamps.
- **Sources for the art conventions:**
  - [de.wikipedia: Doppeldeutsche Karten](https://de.wikipedia.org/wiki/Doppeldeutsche_Karten)
  - [pagat: German-suited cards](https://pagat.com/class/german.html)
  - [IPCS: Tell pattern Type 4](http://i-p-c-s.org/pattern/tell-4.html)

## Engineering

- `src/lib/schnapsen/` holds the rules engine. It is UI-free and deterministic, and uses a seeded shuffle so a deal can be replayed exactly.
- Unit tests cover every rule: legal plays, announcements, swapping the trump card, closing, the last trick, game points and the Bummal.
- Each computer player is a separate module that gets only the information visible to its seat.
- Card art lives in `src/lib/components/cards/`.
- Before finishing, run `pnpm check`, `pnpm lint`, `pnpm test` and `pnpm build`, and check the viewports listed above in light and dark mode.

## Build order

1. Card sheet with both decks and the back, for approval.
2. Rules engine and tests.
3. Computer levels.
4. `/ueben` setup, table and result screens.
5. Offline support, sound, motion polish and the full viewport check.

## Rule decisions

Edge cases the rules above leave open, settled on 2026-12-18 against schnapsen.at's rules page and the behaviour of their client build (read for behaviour only). Each one has a test in `src/lib/schnapsen/game.spec.ts`.

1. **The opponent reaches 66 first after a close:** the opponent gets the closing penalty, 2 or 3 if they had no trick when the talon was closed. Normal 1/2/3 scoring by the closer's Augen doesn't apply. "The higher of both" gives the same result: normal scoring could only give 3 if the closer had no trick. A closer without a trick can only have closed at the very first lead, and then the opponent had no trick either, so the penalty is 3 too. Source: [Spielregeln, Zudrehen](https://schnapsen.at/spielregeln) ("Erreicht er zuerst 66, hat der Zudreher verloren, und der Gegner bekommt ebenfalls 2 oder 3 Punkte").
2. **Schneider and Schwarz:** the loser's Augen are trick points plus announcements, and announcements only count once that player has a trick. A loser without a trick is Schwarz (3 points), and their announcements count for nothing. A successful closer is scored by the opponent's Augen at the end of the game. Source: [Spielregeln, Zwanziger und Vierziger](https://schnapsen.at/spielregeln) ("Wer im ganzen Spiel keinen Stich macht, hat auch mit seinen Ansagen nichts") and the Zudrehen section ("Die Punkte richten sich nach den Augen des Gegners am Ende des Spiels").
3. **Talon size:** after the deal 9 face-down cards lie on the trump card, and each trick removes 2 (9, 7, 5, 3, 1).
   - Swapping the trump card needs the trump card still under an open talon. That includes 1 face-down card left.
   - Closing needs at least 2 face-down cards, so it works at 9, 7, 5 and 3 but not at 1.
   - Both work on lead before the player's first trick.
   - The schnapsen.at client uses the same thresholds.

   Source: [Spielregeln, Atout austauschen and Zudrehen](https://schnapsen.at/spielregeln).

4. **All cards played after the talon ran out normally, nobody at 66:** the winner of the last trick gets 1 game point, whatever the loser's Augen. Source: [Spielregeln, Ende des Spiels](https://schnapsen.at/spielregeln) ("gewinnt der letzte Stich das Spiel, mit 1 Punkt. Nach dem Zudrehen gilt das nicht").
5. **An announcement that reaches 66:** if the announcing player already has a trick, the game ends at the announcement and the König or Ober is not played. This matches the schnapsen.at client. Source: [Spielregeln, Ende des Spiels](https://schnapsen.at/spielregeln) ("Das kann nach einem Stich sein, oder beim Ansagen, wenn man schon einen Stich hat").
6. **After closing, the trump card stays visible.** It stays under the closed talon and is never drawn. Both seats know it, so it never counts as an unseen card. This matches the schnapsen.at client.
