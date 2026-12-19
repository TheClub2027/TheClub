# The Club release checklist

The [issue audit](RELEASE_AUDIT.md) maps all 31 source issues to implementation evidence. The [acceptance checklist](RELEASE_ACCEPTANCE.md) records the critical checks and remaining work. A checked slice does not close an entire issue.

## Verified changes

- [x] Final production build and TypeScript checks passed after the Spanish registration changes.
- [x] Domestic senior registration excludes reserve and academy players until promoted. English and Italian limits and age exemptions have focused tests.
- [x] Continental List A can be saved and validated. Eligible academy and reserve players can qualify for List B.
- [x] German local and club-trained licensing targets are visible in the planner.
- [x] The non-game test run passed 315 checks, and both visual component tests passed.
- [x] Calendar soak checkpoints can pause and resume within a season. A two-event smoke check passed.
- [x] Portable database archives and CSV folders support validated previews and session undo.
- [x] Loose-ball recoveries and won tackles record their preceding touch. Focused tests passed.
- [x] Desktop landing page reviewed in a browser. Mobile layout adjusted after review.
- [x] Existing 10,000-scoreline calibration and six-season career evidence are recorded in the master tracker.
- [x] European registration is scoped to European competitions. Domestic cup selections do not inherit its restrictions.
- [x] Local saves detect conflicting tab revisions and offer a separate copy or the latest saved version.
- [x] Paired tactical checks cover defensive pressure, possession and line height.
- [x] Production HTTP smoke check returned 200 for the home page and access endpoint.
- [x] Competition-name migration is idempotent on repeated save loads. Focused regression checks passed.
- [x] Continental competition lifecycle passed, including legacy save migration and Champions Shield handling.
- [x] Italian senior registration reserves four club-trained and four other Italy-trained places. Focused regression passed against the FIGC 245/A policy.
- [x] Spanish top-two first-team licences count all ages toward the 25-player limit. Focused regression passed.
- [x] Paired tactical passing checks cover direction, distance, pressure, ability and fatigue.
- [x] Independent world-season audit reconciled results, points, goals and promotion assignments across 199 countries and 79,969 matches. England is covered by the active-career checks. Three-season continuity tests passed for Spain, Japan and Brazil. See [world audit](reports/world-season-audit.json).
- [x] The independent three-season world audit passed across 199 countries and 239,907 matches with no recorded failures. See [three-season audit](reports/world-three-season-audit.json).
- [x] The ten-season world audit passed across 199 countries and 799,690 matches with no recorded failures. See [ten-season audit](reports/world-ten-season-audit.json).
- [x] The 25-season world audit passed across 199 countries and 1,999,225 matches with no recorded failures. See [25-season audit](reports/world-25-season-audit.json).
- [x] The independent 100-season world audit passed across 199 countries and 7,996,900 matches. See [100-season audit](reports/world-100-season-audit.json).
- [x] Development response bounds and promotion safeguards passed across 500 simulated player pathways and eight age bands.
- [x] Repeated AI manager spells reconcile results and preserve hiring constraints in focused checks.
- [x] Financial sanctions remain bounded across repeated and increasingly severe breaches in focused checks.
- [x] Repeated legacy save normalization preserves player and fixture identities through three JSON recoveries. Browser recovery remains open.
- [x] Hall of Fame evidence deduplicates repeated trophies and preserves newer aggregate records.
- [x] Continental List B handles one domestic loan within three consecutive seasons. Foreign and extended loans are rejected in focused tests.
- [x] The final production build completed successfully, including TypeScript and static page generation.
- [x] Applying a review recommendation updates the tactical phase instructions as well as the team style. A focused regression passed.
- [x] Deadline-day transfer warnings show the next opening after the closing minute. Registration calendar regressions passed.
- [x] Checkout, signed webhook verification and a purchase ledger are implemented. Service configuration and end-to-end payment testing remain open. See [billing setup](BILLING_RELEASE.md).

## Still open

- [x] Completed 100-career calibration with zero recorded failures. See [distributions](reports/release-candidate-career-summary.json).
- [ ] Finish the 30-season calendar soak, including save/resume and archive checks. Seasons 1 and 2 completed with 159 and 167 calendar events. Resume with `node --max-old-space-size=6144 --import tsx scripts/long-career-soak.ts 30 WPR` with `THE_CLUB_SOAK_CHECKPOINT=reports/release-candidate-soak.json` and `THE_CLUB_SOAK_RESUME=1`. Optional `THE_CLUB_SOAK_EVENT_LIMIT` pauses after that many events.
- [ ] Complete the large `game.test.ts` integration run and non-game suite rerun on the final revision. Seven focused regression checks and the cup lifecycle passed separately. The current reruns have not yet produced final totals. A media test encountered a workspace file-access error and passed on a separate retry.
- [ ] Complete paired tactical and AI decision calibration and multi-season development validation. The independent 25-season world audit and focused tactical and development checks passed.
- [ ] Verify remaining country-specific registration, cup, qualification and transfer rules. Italian registration still uses whole seasons and omits exceptional amendments.
- [ ] Validate long-career save migration and cloud recovery in browsers.
- [ ] Complete responsive and accessibility acceptance across desktop, laptop and mobile, including live match, transfers, stadium and squad workflows.
- [ ] Verify financial distress, ownership, staff, media, stadium and identity acceptance against each source issue.
- [ ] Complete original asset and terminology review and attach release commit and preview evidence.
- [ ] Configure and verify test payments, refunds and access across devices before enabling live sales.

## Evidence

- [Master tracker](DEVELOPMENT_STATUS.md)
- [Earlier career checkpoint](reports/tc002-career-checkpoint-20261217.json)
- [Six-season soak report](reports/tc002-wpr-six-season-20261217.json)
- [Database pack guide](DATABASE_PACKS.md)

The current calibration checkpoint is partial. The release is not certified until the open checks are complete.
