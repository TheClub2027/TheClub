# The Club Programme Checklist

Audit of the supplied programme against the current local development version.

- [x] means the feature is present in the current implementation; some items cover a basic implementation.
- [ ] means incomplete, unverified, or requiring broader coverage.
- The supplied text ends during section 18. No later sections were available to audit.

## Review Notes

- Recorded match actions support positional analysis and historical filters. Older saves may lack event context.
- Recruitment adds geographic filters, value opportunities, competition benchmarks, scouting recommendations and comparison evidence.
- Media responses schedule follow-up stories and interviews. Fictional portraits and outlet marks are shown in the media desk.
- Hidden potential remains inspectable in the browser simulation and local saves. Server-side simulation and access control remain outstanding.
- Specialist metrics now use recorded actions and spatial classifications. Shot placement and goals prevented are model estimates. Legacy matches may lack evidence.
- Full browser-scale performance validation and hosted deployment have not been performed in this pass.
- Production build passed. A final event-direction correction followed the build.

### 1. Overall development objectives

The Club must become an extremely detailed, realistic and immersive football management simulation. Every page and system should have a meaningful purpose, with professional visuals, accurate data and interconnected gameplay.

- [x] Review existing functionality before implementing changes.
- [x] Improve existing systems rather than creating duplicate systems.
- [x] Maintain the existing visual identity of The Club.
- [ ] Ensure every decision can have realistic short-term and long-term consequences.
- [ ] Make every managerial career unique.
- [ ] Eliminate repetitive, predictable and generic gameplay.
- [ ] Ensure information is consistent across every area of the game.
- [ ] Avoid decorative features that have no actual functionality.
- [ ] Prioritise realism, depth, usability and performance.

---

# PART ONE – TRANSFERS & RECRUITMENT

## 2. Worldwide Player Search

Completely improve the worldwide player search so it operates as a professional football recruitment database.

- [x] Include every eligible player within the game world.
- [x] Include players from all countries, leagues and divisions represented in the database.
- [x] Include first-team, reserve, academy, unattached and loan players where appropriate.
- [x] Include players from inactive or background-simulated leagues.
- [x] Ensure newly generated players automatically enter the database.
- [x] Ensure retired players are removed from active searches.
- [x] Prevent duplicate player records.
- [x] Update player information following transfers, contracts, injuries and other relevant events.
- [x] Display the total number of players matching the search.
- [x] Ensure searches remain fast with large worldwide databases.
- [x] Support efficient pagination or virtualised scrolling.

## 3. Player Search Page Design

Create a professional, compact, data-focused interface consistent with the current game.

- [x] Maximise the space available for the player list.
- [x] Use a fixed main page layout with an independently scrollable player table.
- [x] Introduce adjustable column widths.
- [x] Allow users to rearrange columns.
- [x] Allow columns to be added and removed.
- [x] Allow ascending and descending sorting.
- [x] Support sorting by multiple columns.
- [x] Freeze player names when scrolling horizontally.
- [x] Introduce quick filters across the top.
- [x] Introduce an expandable advanced filter panel.
- [x] Allow users to save custom searches.
- [x] Allow users to save custom table layouts.
- [x] Introduce right-click player actions.
- [x] Allow multiple players to be selected simultaneously.
- [x] Introduce an optional player preview panel.
- [x] Allow users to compare selected players.
- [x] Allow users to request scouting reports directly from the list.
- [x] Allow users to add players to multiple shortlists.
- [x] Allow users to reset filters easily.
- [x] Remember individual user preferences.

## 4. Searchable Player Information

Provide extensive optional columns and filters.

### General information

- Player name
- Age
- Date of birth
- Nationality
- Secondary nationality
- Current club
- Country
- League
- Division
- Primary position
- Secondary positions
- Preferred playing role
- Preferred foot
- Height
- Weight
- International appearances
- International goals
- Reputation

### Financial information

- Estimated transfer value
- Estimated asking price
- Current wages
- Estimated wage demands
- Contract expiry
- Release clause, where known
- Transfer status
- Loan availability
- Free-agent status
- Estimated agent fees
- Estimated signing-on fee
- Estimated total contract cost

### Availability information

- Current injury
- Injury history, where known
- Suspension
- Match fitness
- Contract status
- Transfer interest
- Estimated willingness to join
- Work permit eligibility
- Registration eligibility
- Homegrown status

### Performance information

- Appearances
- Starts
- Substitute appearances
- Minutes played
- Average match rating
- Recent form
- Goals
- Assists
- Expected goals
- Expected assists
- Passing accuracy
- Chances created
- Tackles
- Interceptions
- Clean sheets
- Yellow cards
- Red cards
- Player-of-the-match awards

All statistics must originate from the game simulation rather than randomly generated display values.

## 5. Remove Visible Player Potential

Exact potential ability must become hidden information.

Displaying that a player currently has an ability of 55 but will eventually reach 80 provides an unrealistic advantage and removes the challenge of recruitment.

- [x] Remove exact potential ability from player search.
- [x] Remove potential ability sorting.
- [x] Remove potential ability filters.
- [x] Remove exact potential from standard player profiles.
- [ ] Prevent hidden potential from being exposed through normal gameplay data responses.
- [x] Review client-side save architecture for unintended disclosure of hidden information.
- [x] Replace exact potential with uncertain scouting opinions.
- [x] Make development dependent on coaching, facilities, personality, injuries, playing time and other circumstances.
- [x] Ensure promising young players can fail to fulfil expectations.
- [x] Allow unexpected players to develop into excellent professionals.
- [x] Ensure scouts can make incorrect assessments.

Example scouting opinions:

- Could develop into a good first-team player.
- Showing encouraging signs of development.
- Has significant technical ability for his age.
- Development prospects remain uncertain.
- May struggle to progress beyond his current level.
- Requires further observation.
- Could become an excellent player with the right coaching.

The user should discover talented players through intelligent recruitment rather than sorting a hidden database value.

## 6. Position-Specific Player Analysis

Different positions must have different statistical analysis options.

### Goalkeepers

- [x] Clean sheets.
- [x] Goals conceded.
- [x] Goals conceded per 90 minutes.
- [x] Shots faced.
- [x] Saves made.
- [x] Save percentage.
- [x] Penalties faced and saved.
- [x] Expected goals on target faced.
- [x] Goals prevented.
- [x] One-on-one saves.
- [x] Crosses claimed.
- [x] Aerial success.
- [x] Distribution accuracy.
- [x] Long passing accuracy.
- [x] Errors leading to goals.
- [x] Sweeper-keeper actions.

### Central defenders

- [x] Tackles and tackle success.
- [x] Interceptions.
- [x] Clearances.
- [x] Blocks.
- [x] Aerial duels won.
- [x] Defensive duels won.
- [x] Errors leading to chances or goals.
- [x] Progressive passes.
- [x] Ball recoveries.
- [x] Fouls committed.
- [x] Defensive positioning indicators.

### Full-backs and wing-backs

- [x] Crossing accuracy.
- [x] Chances created.
- [x] Successful overlaps.
- [x] Progressive carries.
- [x] Successful dribbles.
- [x] Tackles.
- [x] Defensive recoveries.
- [x] Assists.
- [x] Expected assists.
- [x] Possession lost.
- [x] Defensive duel success.

### Central midfielders

- [x] Passing accuracy.
- [x] Progressive passes.
- [x] Key passes.
- [x] Chances created.
- [x] Through balls.
- [x] Ball recoveries.
- [x] Interceptions.
- [x] Possession retention.
- [x] Successful dribbles.
- [x] Pressing actions.
- [x] Assists.
- [x] Expected assists.

### Wingers and attacking midfielders

- [x] Goals.
- [x] Assists.
- [x] Chances created.
- [x] Successful dribbles.
- [x] Dribble success rate.
- [x] Crossing accuracy.
- [x] Expected goals.
- [x] Expected assists.
- [x] Shots on target.
- [x] Progressive carries.
- [x] Touches in the opposition penalty area.

### Strikers

- [x] Goals scored.
- [x] Goals per 90 minutes.
- [x] Non-penalty goals.
- [x] Expected goals.
- [x] Goals compared with expected goals.
- [x] Shots attempted.
- [x] Shots on target.
- [x] Shot conversion rate.
- [x] Big chances missed.
- [x] Assists.
- [x] Aerial duels won.
- [x] Hold-up play indicators.
- [x] Pressing actions.
- [x] Touches in the opposition penalty area.
- [x] Offside frequency.
- [x] Minutes per goal.

Only display advanced metrics where the match engine can genuinely calculate them. Expand the match engine where necessary rather than inventing statistics.

## 7. Historical Performance and Form

Allow managers to assess whether a player is improving, declining or consistently performing.

- [x] Last five matches.
- [x] Last ten matches.
- [x] Last twenty matches.
- [x] Current season.
- [x] Previous season.
- [x] Previous three seasons.
- [x] Entire career.
- [x] Home and away performances.
- [x] Competition-specific performances.
- [x] Performance against stronger opposition.
- [x] Performance under different managers.
- [x] Performance in different positions.
- [x] Performance trends.
- [x] Injury and availability trends.
- [x] Attribute development history.
- [x] Graphs showing improvement and decline.

Include minimum-minutes filters and competition context to prevent misleading statistical comparisons.

## 8. Advanced Recruitment Filters

Allow managers to create highly specific recruitment searches.

Example search:

- Position: Striker
- Age: 18–25
- Transfer value: Below £3 million
- Goals: At least 10 this season
- Goals per 90: Above 0.40
- Contract remaining: Below two years
- Minimum minutes: 900
- Preferred role: Pressing forward
- Wage demands: Below £15,000 per week

Additional requirements:

- [x] Combine multiple statistical conditions.
- [x] Support minimum and maximum values.
- [x] Allow filtering by continent, region, country and league.
- [x] Allow searches for players with expiring contracts.
- [x] Allow searches for undervalued players.
- [x] Allow searches for loan players.
- [x] Allow searches for players receiving limited playing time.
- [x] Allow searches for players performing above their competition's average.
- [x] Allow users to exclude unrealistic transfer targets.
- [x] Save searches and receive notifications when newly scouted players meet the criteria.

## 9. Scouting Department

Make scouting a meaningful part of recruitment.

- [x] Scout ability affects report accuracy.
- [x] Scout regional knowledge affects player discovery.
- [x] Scouts can specialise in youth, senior or opposition recruitment.
- [x] Scouts can specialise in specific countries and leagues.
- [x] Scouting assignments require time.
- [x] Scouting assignments incur realistic costs.
- [x] Reports become more detailed with repeated observations.
- [x] Multiple scouts can disagree about a player.
- [x] Reports become outdated over time.
- [x] Scouts can identify players not previously considered.
- [x] Scouts can recommend against signing a player.
- [x] Scouts assess professionalism, adaptability and consistency.
- [x] Scouts assess tactical suitability.
- [x] Scouts assess injury concerns where evidence exists.
- [x] Scouts provide confidence levels for their assessments.
- [x] Maintain a persistent scouting history.

Every player may exist within the worldwide database, but the manager's knowledge of that player should vary according to scouting coverage and available information.

## 10. Player Comparison and Tactical Suitability

- [x] Compare two to four players simultaneously.
- [x] Compare individual attributes.
- [x] Compare current and historical performances.
- [x] Compare transfer costs and wages.
- [x] Compare injury records.
- [x] Compare estimated suitability for specific roles.
- [x] Compare performances relative to competition strength.
- [x] Highlight statistical strengths and weaknesses.
- [x] Include scouting confidence.
- [x] Recommend players based on weaknesses within the current squad.
- [x] Recommend replacements for ageing players.
- [x] Recommend players who suit the manager's tactical system.
- [x] Explain why a player may or may not suit the team.

Tactical suitability must be an assessment, not a guarantee of success.

---

# PART TWO – NEWSROOM & MEDIA

## 11. Complete Newsroom Redesign

The current newsroom is too repetitive and visually bland. Redesign it to resemble a professional, dynamic football media environment.

Introduce the following sections:

- [x] Newsroom overview.
- [x] Breaking news.
- [x] My club.
- [x] Domestic football.
- [x] International football.
- [x] Transfer news.
- [x] Transfer rumours.
- [x] Managerial appointments and dismissals.
- [x] Media centre.
- [x] Press conferences.
- [x] Exclusive interviews.
- [x] Social media.
- [x] Pundits and analysis.
- [x] Journalist relationships.
- [x] Media history.
- [x] Saved articles.

### Visual improvements

- [x] Large featured headline stories.
- [x] Smaller secondary stories.
- [x] Different article layouts.
- [x] Journalist photographs.
- [x] Fictional publication logos.
- [x] Football-related imagery.
- [x] Breaking-news indicators.
- [x] Professional newspaper-style articles.
- [x] Distinct television and digital media identities.
- [x] Article timestamps.
- [x] Related articles.
- [x] Search and category filters.
- [x] Clear visual hierarchy.
- [x] Avoid identical repetitive article cards.

## 12. Dynamic News Generation

Articles must originate from actual events and circumstances within the game.

Include stories covering:

- Match results and performances.
- Winning and losing streaks.
- Managerial pressure.
- Transfer speculation.
- Completed and failed transfers.
- Player disagreements.
- Dressing-room unrest.
- Financial problems.
- Ownership changes.
- Stadium developments.
- Academy prospects.
- Contract disputes.
- Injuries.
- Tactical criticism.
- Controversial decisions.
- Promotion and relegation.
- Managerial sackings.
- Supporter protests.
- Club records.
- Unexpected cup runs.
- Historic achievements.
- Manager and journalist disputes.

### Additional requirements

- [x] Articles must reference accurate game information.
- [x] Journalists must remember previous events.
- [x] Stories should develop over several days or weeks.
- [x] Different publications should cover the same event differently.
- [x] Articles should vary in length, structure and tone.
- [x] Avoid repeating the same headlines.
- [x] Distinguish verified events from speculation.
- [x] Allow rumours to be inaccurate.
- [x] Allow journalists to publish corrections.
- [x] Link articles to relevant players, clubs and managers.
- [x] Maintain an accessible historical archive.

## 13. Responding to News Articles

Managers must be able to interact with relevant news stories.

- [x] Issue a public response.
- [x] Deny a rumour.
- [x] Confirm information.
- [x] Refuse to comment.
- [x] Criticise an article.
- [x] Defend a player.
- [x] Criticise a player.
- [x] Defend the club.
- [x] Request a correction.
- [x] Arrange an exclusive interview.
- [x] Issue an apology.
- [x] Discuss the article privately with a player.
- [x] Discuss the article with the board.
- [x] Ignore the article.

Responses should create realistic consequences and potentially generate further articles, interviews and social media reactions.

---

# PART THREE – PRESS CONFERENCES & INTERVIEWS

## 14. Completely Redesign the Interview Interface

The existing journalist question pop-up requires a substantial visual and functional improvement.

Replace it with a dedicated professional interview experience.

- [x] Full-page press conference interface.
- [x] Journalist photographs.
- [x] Journalist names and publications.
- [x] Publication logos.
- [x] Interview context.
- [x] Previous questions and answers.
- [x] Clearly displayed current question.
- [x] Multiple meaningful response options.
- [x] Response tone indicators.
- [x] Follow-up questions.
- [x] Option to refuse to answer.
- [x] Option to terminate the interview.
- [x] Option to delegate appropriate media duties.
- [x] Post-interview summary.
- [x] Subsequent media coverage.

Avoid basic generic pop-up boxes.

## 15. Dynamic Questioning System

Press conferences must behave like realistic conversations rather than predetermined questionnaires.

- [x] Questions adapt to previous answers.
- [x] Journalists challenge contradictions.
- [x] Journalists reference previous promises.
- [x] Journalists reference historical results.
- [x] Journalists reference transfer spending.
- [x] Journalists reference previous interviews.
- [x] Journalists ask about controversial selections.
- [x] Journalists question tactical decisions.
- [x] Journalists investigate rumours.
- [x] Journalists challenge poor performances.
- [x] Journalists ask difficult follow-up questions.
- [x] Different journalists ask different types of questions.
- [x] Interviews vary in length and intensity.
- [x] Questions reflect club stature and current circumstances.
- [x] Avoid identical repeated questions.

## 16. Manager Response Variety

Provide a wide variety of contextual responses rather than a small collection of generic answers.

Response styles should include:

- Calm.
- Professional.
- Honest.
- Diplomatic.
- Confident.
- Optimistic.
- Defensive.
- Frustrated.
- Disappointed.
- Angry.
- Aggressive.
- Abusive.
- Sarcastic.
- Humorous.
- Dismissive.
- Apologetic.
- Confrontational.
- No comment.

Each response must have different potential consequences depending on context.

There should not always be an obvious correct answer.

For example, defending an underperforming player could improve their morale but frustrate supporters. Publicly criticising the same player could satisfy some supporters but damage dressing-room relationships.

## 17. Types of Media Events

- [x] Pre-match press conferences.
- [x] Post-match press conferences.
- [x] New manager appointments.
- [x] New player signings.
- [x] Transfer deadline day.
- [x] Cup finals.
- [x] Promotion celebrations.
- [x] Relegation interviews.
- [x] Managerial crisis interviews.
- [x] Exclusive newspaper interviews.
- [x] Television interviews.
- [x] Local radio interviews.
- [x] Financial controversy interviews.
- [x] Club ownership announcements.
- [x] Emergency press conferences.
- [x] Retirement announcements.
- [x] Interviews following disciplinary incidents.

---

# PART FOUR – MEDIA PRESSURE & RELATIONSHIPS

## 18. Realistic Media Pressure System

Media pressure must vary significantly depending on the club and managerial position.

### Small clubs

- Occasional local newspaper coverage.
- Limited numbers of journalists.
- Interviews surrounding important matches and signings.
- Relatively low national media interest.
- Increased attention during exceptional cup runs or major achievements.

### Medium-sized clubs

- Regular regional coverage.
- Increased supporter expectations.
- More frequent transfer speculation.
- Greater scrutiny during poor results.
- Occasional national coverage

## Programme Totals

279 of 286 programme items ticked. Unticked items remain incomplete or unverified.

## Verification

- 40 focused tests passed, including recruitment, interviews, media and match analysis.
- TypeScript and the production build passed.
- Named search over the full world database took approximately 1.2 seconds cold and 36 ms cached on this machine.
- Remaining items include six programme-wide quality guarantees and server-side protection of hidden potential. These require broader validation and an authoritative server simulation architecture.

## Final Programme Review

- Decision Journal records scouting allocations, ticket prices and training culture. Reviews run after calendar processing and retain baseline evidence. Other decisions still require individual coverage.
- Public player API responses use an explicit allowlist and omit exact potential. The local simulation and cloud save payload still contain underlying potential, so this is not a server-authoritative privacy boundary.
- Existing contextual team talks, match simulation, recruitment filters and stakeholder systems provide variation and linked data. Focused tests cover selected paths; they cannot establish universal uniqueness, consistency or functionality across every screen.
- Production build completed with the new public player route. See programme-verified-tests.log for the final focused test result.
