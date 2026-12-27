/** Registration dates are local calendar dates. Published dates take precedence
 * over the recurring game calendar when a season has not yet been announced. */
export type RegistrationPeriod = { opens: string; closes: string; window: "Summer" | "Winter"; confirmed: boolean };

const published: Record<string, Record<number, [string, string][]>> = {
  England: { 2026: [["06-15", "09-01"]], 2027: [["01-01", "02-01"]] },
  Germany: { 2026: [["07-01", "09-01"]], 2027: [["01-01", "02-01"]] },
  Spain: { 2026: [["07-01", "09-01"]], 2027: [["01-02", "02-01"]] },
  Italy: { 2026: [["06-29", "09-01"]], 2027: [["01-02", "02-01"]] },
  // FIFA men's professional registration snapshots for 2026/27.
  // Liga Portugal's general registration periods. The September extension for
  // qualifying club-trained loans is a separate exception.
  Portugal: { 2026: [["07-01", "09-04"]], 2027: [["01-04", "02-01"]] },
  Turkey: { 2026: [["06-22", "09-04"]], 2027: [["01-01", "02-05"]] },
  Poland: { 2026: [["07-01", "09-09"]], 2027: [["01-18", "02-27"]] },
  Czechia: { 2026: [["06-21", "09-08"]], 2027: [["01-16", "02-12"]] },
  "United Arab Emirates": { 2026: [["07-13", "09-28"]], 2027: [["01-06", "02-08"]] },
  Mexico: { 2027: [["01-01", "02-09"]] },
  "Saudi Arabia": { 2027: [["01-03", "01-31"]] },
  France: { 2026: [["06-15", "09-01"]], 2027: [["01-01", "02-01"]] },
  Japan: { 2026: [["06-29", "09-16"]], 2027: [["02-01", "03-03"]] },
  Brazil: { 2026: [["01-05", "03-03"], ["07-06", "09-11"]] },
};

// KNVB international men's registration dates and the Belgian Pro League's
// split summer window. Closing dates are inclusive through 23:59 local time.
const specialPeriods: Record<string, Record<number, [string, string][]>> = {
  Netherlands: { 2026: [["06-22", "09-02"]], 2027: [["01-04", "02-02"]] },
  Belgium: { 2026: [["07-07", "08-31"], ["09-08", "10-05"]] },
};

// Published local deadline times, expressed as the first closed minute.
// Sources: Premier League and EFL 2026/27 window announcements, LaLiga transfer
// page, FIGC amended registration notice 24, LFP announcement and DFL regulations.
// Unannounced periods use the provisional game calendar.
const closingMinutes: Record<string, number> = {
  England: 23 * 60, France: 20 * 60, Spain: 24 * 60, Italy: 20 * 60,
  Germany: 20 * 60, Portugal: 24 * 60, Turkey: 24 * 60, Netherlands: 24 * 60, Belgium: 24 * 60,
  Mexico: 19 * 60, "Saudi Arabia": 24 * 60, Japan: 24 * 60,
};

export function registrationClosingMinute(country: string) {
  return Object.entries(closingMinutes).find(([name]) => name.toLowerCase() === country.toLowerCase())?.[1] ?? 23 * 60;
}

function weekdayClose(date: string) {
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  if (day !== 0 && day !== 6) return date;
  const result = new Date(date + "T12:00:00Z");
  result.setUTCDate(result.getUTCDate() + (day === 6 ? 2 : 1));
  return result.toISOString().slice(0, 10);
}

export function registrationPeriods(country: string, year: number): RegistrationPeriod[] {
  const specialCountry = Object.keys(specialPeriods).find(key => key.toLowerCase() === country.toLowerCase());
  const special = specialCountry ? specialPeriods[specialCountry][year] : undefined;
  if (special) {
    const known = special.map(([opens, closes]): RegistrationPeriod => ({ opens: `${year}-${opens}`, closes: `${year}-${closes}`,
      window: opens < "05-01" ? "Winter" : "Summer", confirmed: true }));
    // Supply the other season's provisional window when it has not been published.
    if (!known.some(period => period.window === "Winter")) known.unshift({ opens: `${year}-01-01`, closes: weekdayClose(`${year}-01-31`), window: "Winter", confirmed: false });
    if (!known.some(period => period.window === "Summer")) known.push({ opens: `${year}-06-15`, closes: weekdayClose(`${year}-08-31`), window: "Summer", confirmed: false });
    return known;
  }
  const canonical = Object.keys(published).find(key => key.toLowerCase() === country.toLowerCase());
  // FIGC's amended 2026/27 dates open the winter window on 28 December.
  if (canonical === "Italy" && (year === 2026 || year === 2027)) {
    const winter: RegistrationPeriod = { opens: "2026-12-28", closes: "2027-02-01", window: "Winter", confirmed: true };
    return year === 2026 ? [
      { opens: "2026-06-29", closes: "2026-09-01", window: "Summer", confirmed: true }, winter,
    ] : [winter, { opens: "2027-06-29", closes: weekdayClose("2027-08-31"), window: "Summer", confirmed: false }];
  }
  const known = canonical ? published[canonical][year] ?? [] : [];
  let ranges: [string, string][];
  if (canonical === "Brazil") ranges = known.length ? known : [["01-05", "03-03"], ["07-06", "09-11"]];
  else if (canonical === "Japan") ranges = year === 2026 ? [["02-01", "03-03"], ...known] : [known[0] ?? ["02-01", "03-03"], ["06-29", "09-16"]];
  else if (known.length) {
    const winter = known.find(([start]) => start < "05-01");
    const summer = known.find(([start]) => start >= "05-01");
    ranges = [winter ?? ["01-01", weekdayClose(year + "-01-31").slice(5)], summer ?? ["06-15", weekdayClose(year + "-08-31").slice(5)]];
  } else ranges = [
    [known.find(([start]) => start === "01-01")?.[0] ?? "01-01", known.find(([start]) => start === "01-01")?.[1] ?? weekdayClose(year + "-01-31").slice(5)],
    [known.find(([start]) => start !== "01-01")?.[0] ?? (country.toLowerCase() === "australia" ? "07-01" : "06-15"),
      known.find(([start]) => start !== "01-01")?.[1] ?? (country.toLowerCase() === "australia" ? "10-15" : weekdayClose(year + "-08-31").slice(5))],
  ];
  const periods: RegistrationPeriod[] = ranges.map(([opens, closes]) => ({
    opens: year + "-" + opens, closes: year + "-" + closes,
    confirmed: known.some(([a, b]) => a === opens && b === closes),
    window: canonical === "Brazil" ? (opens.startsWith("01") ? "Winter" : "Summer") : (opens >= "05" ? "Summer" : "Winter"),
  }));
  return periods;
}

export function isRegistrationOpen(country: string, date: string, minute?: number) {
  const year = Number(date.slice(0, 4));
  return [year - 1, year].flatMap(candidate => registrationPeriods(country, candidate)).some(period => date >= period.opens && date <= period.closes
    && (date !== period.closes || minute === undefined || minute < registrationClosingMinute(country)));
}

/** The Liga Portugal extension applies only to loans of players trained by
 * their lending club. It does not reopen permanent transfers. */
export function isClubTrainedLoanWindowOpen(country: string, date: string, clubTrained: boolean, minute?: number) {
  return country.toLowerCase() === "portugal" && clubTrained && date >= "2026-09-05" && date <= "2026-09-08"
    && (date !== "2026-09-08" || minute === undefined || minute < registrationClosingMinute(country));
}


export function nextRegistrationOpening(country: string, date: string, minute?: number): string {
  if (isRegistrationOpen(country, date, minute)) return date;
  const year = Number(date.slice(0, 4));
  return [year, year + 1].flatMap(candidate => registrationPeriods(country, candidate))
    .map(period => period.opens).filter(open => open > date).sort()[0] ?? `${year + 1}-01-01`;
}

/** Show the provenance of a game's registration window before a deadline decision. */
export function registrationWindowEvidence(country: string, date: string) {
  const year = Number(date.slice(0, 4));
  const periods = [year - 1, year, year + 1].flatMap(y => registrationPeriods(country, y));
  const current = periods.find(p => date >= p.opens && date <= p.closes);
  const next = periods.filter(p => p.opens > date).sort((a,b) => a.opens.localeCompare(b.opens))[0];
  return { current: current ?? null, next: next ?? null };
}
