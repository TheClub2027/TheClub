# Release acceptance

## Club Ambitions And Match Desk

- [x] New and legacy careers assign club ambitions relative to division strength and promotion/relegation places. Explicit owner mandates are preserved. Focused tests passed.
- [x] The match desk places the ground above the score, shows both clubs' ratings and offers seven tactical approaches. Desktop, laptop and mobile browser checks passed.
- [x] The completed 30-season checkpoint contains 268 league archives and 142,776 results. The independent archive audit passed. See [audit](reports/release-candidate-soak-audit.json).
- [x] Production build and TypeScript checks passed for the current local revision.
- [ ] Publish the reviewed source and verify production access. Private-source upload needs explicit approval and Stripe production configuration remains outstanding.

## Staff, Board And Live Match Review

- [x] Focused tests cover staffing allocations, board approval checks, duplicate requests and live substitution windows.
- [x] Live substitutions permit outfield role changes and prevent player re-entry. Concussion replacement checks pass.
- [x] Staff contract lifecycle tests cover renewal, expiry, ageing, legacy migration and directory history.
- [x] AI staff retention and replacement respect club resources. Board and staff focused tests pass.
- [ ] Verify the staff directory, board forms and live substitution controls interactively on desktop and mobile.
- [ ] Publish and verify the review deployment after approval to upload the private source to the linked repository.

This checklist records the evidence available for the critical programme in
[issue 1](https://github.com/TheClub2027/TheClub/issues/1). A checked item means
the narrow statement is verified. It does not close the corresponding issue.
The [source issue audit](RELEASE_AUDIT.md) covers the wider workstreams.

| Requirement | Evidence and remaining work |
| --- | --- |
| TC-001 | [x] Managed and quick result accounting tested in `match-resolution-parity.test.ts`. Further paired decisions and broader parity remain. |
| TC-002 | [ ] 10,000 scoreline calibration recorded in the master tracker. Complete 100 careers and 30 calendar seasons, then publish distributions and failures. |
| TC-003 | [x] Fixed-step possession, movement and commentary regression coverage exists. Complete event parity and performance acceptance remain. |
| TC-004 | [x] AI interval decisions are covered in `ai-half-time-phases.test.ts`. Full independent selection, scouting and adaptation acceptance remains. |
| TC-005 | [x] Opposition evidence and instruction tests exist. Verify analyst accuracy and end-to-end application. |
| TC-006 | [x] Conditional tactics and shape evidence have focused tests. Complete paired-seed tactical trade-off measurements. |
| TC-007 | [x] Chemistry, leadership and tactical learning have regression tests. Verify multi-season consequences. |
| TC-008 | [x] Training calendar, availability and youth development tests exist. Long-run development calibration remains. |
| TC-009 | [x] Scouting crew, delivery and uncertainty have focused tests. Verify AI competition and regional discovery across seasons. |
| TC-010 | [x] Background match, roster and transfer tests exist. Complete independent worldwide soak and performance checks. |
| TC-011 | [x] Job market and manager career tests exist. Verify long-run dismissal distributions and interviews. |
| TC-012 | [x] Financial appeals, discipline and takeover diligence have tests. Long-run economic stability and board authority acceptance remain. |
| TC-013 | [x] Competition archives, promotion play-offs and registration dates have tests. Country and cup rules remain incomplete. |
| TC-014 | [x] Local save recovery and cloud revision tests exist. Browser recovery and long-career migration remain open. |
| TC-015 | [ ] Desktop, tablet and mobile browser acceptance is still required. Local browser connection timed out. |
| TC-016 | [x] Youth scouting and development have focused tests. Verify age-band safeguards and long-run discovery. |
| TC-017 | [x] Scouting delivery and estimate tests exist. Verify countdown and inbox delivery in browser. |
| TC-018 | [x] News desk and media replies have focused tests. Verify long-run story continuity. |
| TC-019 | [x] Media personality tests exist. Large database performance and relationship coverage remain open. |
| TC-020 | [x] Media reply and integration tests exist. Verify persistent consequences across seasons. |
| TC-021 | [x] Newsroom presentation and desk logic exist. Responsive visual acceptance remains open. |
| TC-022 | [ ] Original asset and terminology review requires release sign-off. |

## Registration scope

English top-four division lists now distinguish the 25-player and 22-player
limits, under-21 birth cutoffs, Championship incoming loans and lower-division
goalkeeper exemptions. New careers seed training origins for generated senior
players. Match selections, bench options and substitutions share the same
eligibility check. Existing saves use their recorded history.

Sources include [Premier League squad guidance](https://www.premierleague.com/en/news/4706140/)
and [EFL regulation 44.9](https://images.gc.eflservices.co.uk/85c28e90-daa3-11f0-83d9-834d55a9075a.pdf).
English Championship and lower EFL league sheets now check the seven-player
homegrown minimum and reduce the bench by one when no club-developed player
is nominated. The match preview offers automatic balancing and retains the
nominated bench for live substitutions. The same rules inform AI selection.
See EFL regulations 34.4 and 34.8–34.13. Whole-season history approximates
the twelve-month club-development test. Regulation 34.12 qualifying transfers
can restore the full bench using recorded fees and destination tiers. Exact
registration dates and historic scholar status remain approximations. The EFL concussion protocol
provides a permanent replacement and an additional opposition substitution,
with separate allowances in live and AI-managed matches.
Premier Division match-sheet requirements outside the EFL remain a separate check.

The planner also shows a German licensing audit based on [DFL §5b](https://media.dfl.de/sites/2/2026/04/Lizenzordnung-Spieler-LOS-2026-04-21-Stand.pdf)
and suggested continental A/B lists based on [UEFA Article 31](https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27/Article-31-Player-lists-Online).
The continental model uses whole-season service records and suggests eligible
players. Managers can save a validated List A for each club and season. Eligible
academy and reserve players can appear on List B. Two keepers are required on
List A and three across both lists. Domestic league cups do not use this rule.
The game locks the initial list the day before its opening cup fixture, permits
three cumulative additions in the knockout window, and checks recorded European
appearances for cup ties. Temporary medical replacements require a documented
30-day goalkeeper or 60-day outfield absence, with formal reinstatement.
Focused tests cover these paths. The game's knockout schedule uses its own
dates and phase structure. UEFA's exact calendar, qualifying-phase amendments,
summer-league exceptions and independent medical approval remain open.

The Italian top-tier game policy uses the 25-player list, a maximum of 17
non-homegrown players, four reserved club-trained places, four other Italy-trained
places and the under-23
season cutoff from [FIGC notice 245/A](https://files.figc.it/version/c%3AZmQ5Yzc3MGItNDE1Ni00%3AYzdmYmQ0YjItMDY4MS00/245%20-%20Modifica%20disposizioni%20in%20materia%20di%20Tetto%20alle%20Rose.pdf).
The model uses whole seasons rather than exact registration days. It does not
yet enforce all Italian amendment deadlines or exceptional replacements.
Other countries retain the game defaults until their rules are verified.

The Spanish top two divisions now use a maximum of 25 first-team licences
without an automatic age exemption or a domestic-training quota, following
the [RFEF general regulations](https://rfef.es/sites/default/files/2025-05/1262_Reglamento_General__Futbol__CD_24.04.2025__1_.pdf).
The licence limit has a focused regression test. Non-EU registration status,
reserve call-up eligibility and exceptional amendments remain open.

## Latest verification

- The production build completed successfully after the continental loan-history
  changes. All five focused continental registration tests passed.
- The 100-season independent world audit reconciled 7,996,900 matches across
  199 countries with no recorded failures. England is excluded from this audit.
- The integrated calendar soak completed two seasons and reached season 3.
  The career calibration checkpoint reached 66 of 100 when last inspected.
- Headless browser attempts timed out or exited before capture. Responsive
  visual acceptance remains open.

- Production build and TypeScript checks passed. The production home page and
  access endpoint returned HTTP 200 locally. Billing remains unconfigured.
- The non-game run passed 332 of 333 checks. The remaining media test hit a
  workspace file-access error and passed on a separate retry.
- The independent world audit reconciled 79,969 matches across 199 countries.
  Three-season continuity passed for Spain, Japan and Brazil.
- The expanded ten-season world audit reconciled 799,690 matches across 199
  countries with no recorded failures. England is excluded from this background
  audit and covered by active-career checks.
- Paired tactical checks, development safeguards and repeated manager-spell
  checks passed. The full game integration, 100-career calibration and
  30-season soak remain open. See [release checklist](RELEASE_CHECKLIST.md).
- Responsive browser acceptance and external payment verification remain open.
- Deadline-day registration regressions passed, including the next opening after
  the closing minute. Transfer warnings now use the same calculation.
- Deadline market updates now use one outcome for the status, headline and body,
  preventing contradictory reports about failed negotiations.

### Staff, Board and Live Match Review

- Live commentary rails now stack at full width. Browser checks confirmed the
  match entry, kickoff and controls at 1440, 1024 and 390 pixels.
- Full-match replay history retains every passage, and advantage rollbacks
  remove the intercepted pass together with its recovery. The seeded
  half-time/save/full-time regression passed.

- TypeScript and 16 focused staff, board, substitution, concussion and touchline
  tests passed against the current local worktree.
- Browser checks passed at 1440, 1024 and 390 pixels for staff positions,
  opening the Director of Football candidate search and submitting a board
  request. No page or checked control overflow was detected.
- Browser save, exit and backup restoration passed at all three widths.
- These checks used the local production build. Hosted deployment and external
  payment verification remain separate release steps.
