# Toto Number Studio

A simple local number picker for Power (6/55) and Supreme (6/58). Requires Python 3.10+; no packages, build step, or accounts are needed.

## Version 2 — mobile-first and source-aware

The picker, saved sets and Number Lab share a forest-green and cream theme. The Number Lab includes a dated, separately sourced official Sports Toto Malaysia snapshot for Power 6/55 and Supreme 6/58. Source CSVs and provenance JSON sit in `data/official_*.csv` and `data/official_*_provenance.json`. Each release snapshot is validated and summarized into `stats.json` at build (or `/api/stats` on the local server). Missing or invalid snapshots display an unavailable message; they are never replaced silently with the legacy benchmark. Power's historical picker preset uses the official snapshot where available; if not, a clearly labeled supplied-history fallback is used. Supreme and 4D retain pattern-only styles. To refresh, acquire the official result records and provenance, validate and rebuild. This is a point-in-time snapshot, not a live feed. The supplied June–September benchmark stays separate and is not independently verified.


## GitHub Pages deployment

The workflow in `.github/workflows/pages.yml` tests and builds the site on pushes to `main`. In the repository's **Settings → Pages**, choose **GitHub Actions** as the publishing source, then run the workflow or push to `main`.

Build locally with `uv run python build_site.py`. The generated `dist/` directory contains the picker, lab, and model/report JSON. Only this directory is published. Historical data is generated at build time; Pages does not run the Python server. The site works under a repository URL such as `https://OWNER.github.io/REPOSITORY/`.

## Vercel deployment and visitor analytics

`vercel.json` builds the same `dist/` site on Vercel. When the build runs on Vercel (`VERCEL` is set), `build_site.py` adds the Vercel Web Analytics script to `index.html` and `lab.html`, so unique visitors and page views appear under the project's **Analytics** tab. Enable Web Analytics once in the Vercel project settings. It is cookie-free and does not see saved selections or the WhatsApp number. Local and GitHub Pages builds omit the script.

Saved selections remain browser-local and do not transfer from localhost to the published site's address. Enter your WhatsApp destination in the site’s browser-only setting. No default phone number is published. Use **Forget number** to remove the saved destination.

## Local server

```powershell
python app.py
```

Open http://127.0.0.1:6550. Stop with Ctrl+C. If an older server is already running, stop and restart it, or run `python app.py --port 6558` and open http://127.0.0.1:6558.

## Using the picker

- Switch between Power (6/55) and Supreme (6/58). All 58 numbers remain visible; 56–58 are disabled for Power. Switching to Power removes selections and locks outside its range.
- Choose **4D** to build one four-digit number (0000–9999) or **4D Jackpot** to build a pair of two different 4D numbers. Tap digits on the 0–9 keypad in order; digits can repeat and **Delete last digit** removes one. Tap a digit in your selection to replace it (then tap the new digit on the keypad) or to lock that position. Selection size does not apply to 4D. No 4D history is supplied, so Historical / pattern uses a digit-balance pattern model. Low/high draw unlocked digits from 0–4 or 5–9.
- 4D rules (Sports Toto, as published by third-party result sites because the official site could not be fetched): each draw has 23 winning numbers, 1st, 2nd and 3rd prizes plus 10 Starter (Special) and 10 Consolation. 4D Jackpot is played as a pair for RM2: Jackpot 1 needs both numbers among the top three prizes, Jackpot 2 needs one top-three and one Starter match, and single matches win smaller fixed prizes. Assuming 23 different, uniformly drawn winning numbers, a 4D number has a 1 in 10,000 chance of 1st prize; Jackpot 1 odds are 1 in 16,665,000 and Jackpot 2 odds 1 in 1,666,500. The app does not choose Big/Small, iBox, or other bet types.
- Choose **Standard**, **System 7**, or **System 8** to pick 6, 7, or 8 distinct numbers. Changing size clears the editor and keeps all saved sets. Saved sets restore their size when selected, and their size is included in copied and WhatsApp messages.
- Tap the board to choose up to the selected number count, or generate a set using Feeling lucky, Historical / pattern, Low numbers, High numbers, Balanced, or Creative series.
- Feeling lucky creates one uniformly random set using browser cryptographic randomness. Repeating a random selection offers no advantage, so the previous iterations control is removed.
- Tap a ball in your selection to pick it, then tap a free number on the board to replace it; tapping the ball again or **Cancel** closes the replacement, and Undo reverts it. A replaced number that was locked keeps its lock. The same strip has **Lock**/**Unlock** for the picked ball. Generating preserves locked favorites; unlock at least one number to generate or to get suggested changes.
- **Refine** shows insights for a complete set without changing it. For Power and Supreme: odd/even and low/high balance, how the total compares with random sets of the same size, spacing, number-group spread, shared-prize risk (numbers 31 or lower are popular birthday picks, so a jackpot won with them is more likely to be split), and jackpot odds including System 7/8 coverage. For 4D: the digit pattern (year, date, run, repeats), the number of arrangements a permutation bet would cover, digit balance, how a jackpot pair's two numbers relate, and prize odds. It also suggests up to three one-number (or one-digit) changes, each with a different aim: more balanced, fewer date numbers, wider spacing, fewer repeated digits, more arrangements, or a wildcard. **Use this** applies a suggestion to the editor; Undo reverts it. Locked numbers never change. Insights describe a set; none of them changes its odds.
- Generated and completed sets are not saved automatically. Choose **Save set** to keep the current set; it stays highlighted while that set is already in your list. **View insights** opens the explanation. Select a saved set to load it into the editor, **View insights**, or delete it. **Delete all** removes every saved set after a confirmation; Undo restores them. Switching games and clearing the editor keep your saved list.
- Use **Lock in** on each set you want to share. The message preview includes only those sets; **Unlock set** removes one from the message. This is separate from locking individual favorite numbers. The message groups sets under one heading per game and size, in the order Power, Supreme, 4D, 4D Jackpot, with numbers separated by spaces:

  ```text
  Power - System 6
  03 09 17 24 41 52
  01 02 03 04 05 06

  4D
  0 0 7 9

  4D Jackpot
  1 2 3 4 - 5 6 7 8
  ```
- **Open WhatsApp** prepares the previewed message for the number you save in this browser using [WhatsApp click to chat](https://faq.whatsapp.com/5913398998672934). Press **Send** in WhatsApp to deliver it; the app does not automatically send or confirm delivery. No WhatsApp API credentials are configured.
- **Pick history:** every set you add to the list is recorded with the date (in this browser) and kept even after the saved set is deleted, so you can tell whether you have played a set before. A complete set already in the history shows **In your pick history** under the selection, and Refine lists the dates it was added. Sets saved before this feature appear in the history without a date. Picking a set again does not change its odds.
- **Export file** saves your saved list and pick history to `toto-picks-YYYY-MM-DD.json` on your device; **Import file** merges an export back in (on another browser or device too), skipping sets already in the list and combining history dates. The file stays on your device; nothing is uploaded. Undo reverts an import.
- Undo the last selection, replacement, lock, deletion, or game change; copy a completed set to the clipboard. Saved sets and their lock-in status persist in this browser using local storage. The editor and undo history reset on refresh. If browser storage is unavailable, the list lasts only while the page is open.

Feeling lucky samples uniformly without replacement, conditional on locks. Low/high sample from the lower/upper half; existing locks can be outside that half. Balanced searches candidate sets for parity, range, sum, and spacing. Creative uses evenly spaced sequences, or repeating steps around locked numbers.

The Power model uses the existing rank ensemble on the supplied source history; its date and draw count appear after generation. The input data is not live or independently verified. No Supreme history is supplied, so its model is explicitly a structural pattern model. Every combination has equal odds in a fair independent draw; none of these methods establishes an advantage. The app does not place bets.

The original experimental dashboard remains at http://127.0.0.1:6550/lab.html. Its methodology and historical findings are preserved below.

## Checks

```powershell
python -m unittest discover -s tests -v
node tests/picker.cjs
node tests/ui_smoke.cjs
```

The picker tests exercise bounds, uniqueness, locks, Refine suggestions and insights, manual selection limits, game switching, undo, Add to list, model errors, saved-list actions, storage reload, and WhatsApp message contents and destination. DOM checks use a minimal simulated document and do not replace visual browser testing.

## Application files

- `app.py`: local server, historical model API, and experiment report API/export.
- `web/index.html`, `web/style.css`, `web/app.js`: responsive number picker.
- `web/picker.js`: generation algorithms and Refine suggestions.
- `web/lab.html`: original experiment dashboard.
- `engine.py`: original data validation and model experiments.

## Objective

Success means matching **all six numbers in one ticket to the corresponding target draw**, regardless of order. One through five matches do not meet the goal. Exact-match counts and rates are the primary metrics; partial-match distributions are diagnostics. The current 13 methods have **zero exact 6/6 target matches** in both frozen and walk-forward evaluation. The objective remains unmet.

## Data and evaluation

- `data/Toto655_testdata.txt`: 51 draws, June 3–September 23, 2026.
- `data/Toto655_target.txt`: 11 draws, September 1–23, 2026.
- All 11 target draws also appear in the source. The application excludes them from training, leaving 40 June–August draws. Original files are unchanged.
- The three-month training window begins on the first day of the month three months before the first target, and ends before that target. For these files, this is June 1–August 31.
- Training validation begins with 20 draws and predicts each of the remaining 20 using only preceding draws. Select by exact 6/6 matches first. Ties use total number matches, then draws with at least two matches, then original method order. No method has an exact validation match on these files; the selected method is an experimental candidate chosen by these tie breakers.
- Frozen evaluation predicts every September target from the same June–August history. Walk-forward evaluation incorporates each September draw only after predicting and scoring it. Its history expands; it is not the frozen three-month experiment.
- The separate next-draw suggestion refits the selected method on the latest three calendar months of known draws, deduplicated across files. It is for the draw after the last supplied result, not necessarily the next real-world draw.
- Seed 655 resolves tied scores and controls the balanced-ticket search. It was not searched against target results.
- Draw IDs, dates, six distinct numbers, and 1–55 bounds are validated. Dates order the observations; IDs and jackpot amounts are not prediction features. Input values are used as supplied, without independent verification of draw authenticity.

## Experiments and findings

Methods include hot and cold frequencies, two recent windows, two exponential decays, longest absence, recurrence intervals, momentum, pair co-occurrences, next-draw transitions, a rank ensemble, and a balanced ensemble that searches 800 candidate combinations.

By diagnostic mean number matches, the strongest frozen target result was the hot-number ticket **14, 26, 32, 39, 48, 52**. It matched one or more numbers on **7/11** targets, including exactly two on **3/11**, with **10 total matches (0.91 per draw)**. This is a retrospective observation; it was not used to choose the app's method.

Training-only selection chose **Longest absence** using partial-match tie breakers because all methods had zero exact validation matches, averaging **1.05** matches during training validation. Its frozen ticket **03, 09, 17, 20, 31, 49** had **7/11** targets with one match and none with two, averaging **0.64**. Walk-forward target performance was **0.55**. The stronger training result did not persist out of sample.

Refitting that selected method through September 23 produces **03, 09, 13, 14, 42, 49** for a subsequent draw. Long absence does not make a number due in a fair lottery.

For any fixed six-number ticket in a fair independent draw:

`P(K = k) = C(6,k) × C(49,6−k) / C(55,6)`

Expected matches are **36/55 ≈ 0.65**; at least one match occurs with probability **51.76%**, and at least two with **12.30%**. Exactly one or two occurs with **50.43%** probability. All six has odds of **1 in 28,989,675**.

Eleven targets and many tested methods are insufficient evidence of an edge. These experiments do not derive the target numbers reliably, and a retrospective best method can be lucky. Scores are ranking heuristics, not calibrated probabilities. Only an exact six-number combination meets the objective. Partial matches are diagnostic metrics and do not constitute success. To evaluate further, freeze the method and seed before collecting new unseen draws.

## Files

- `engine.py`: parsing, clean split, formulas, model selection, and evaluation.
- `app.py`: localhost-only web server and report export.
- `web/lab.html`: self-contained experiment dashboard without external assets.
- `results.json`: full experiment output with every predicted ticket and match.
- `tests/`: data, leakage, prediction, scoring, and dashboard rendering checks.

The automated dashboard check exercises rendering and both selection controls in a minimal DOM. It does not replace visual browser testing.

