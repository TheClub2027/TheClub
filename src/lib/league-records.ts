export type LeagueRecordTableRow = {
  clubId?: string;
  club: string;
  position?: number;
  points: number;
  goalsFor?: number;
  pointsDeducted?: number;
  wins?: number;
  draws?: number;
};

/** Round, home/away table indexes, score, and optional recorded home attendance. */
export type LeagueRecordResult = [number, number, number, number, number, number?];

export type LeagueAttendanceRecord = {
  homeClubId: string;
  homeClubName: string;
  awayClubId: string;
  awayClubName: string;
  attendance: number;
  round: number;
};

export type LeagueSeasonRecordBook = {
  champion: { clubId: string; clubName: string; points: number } | null;
  runnerUp: { clubId: string; clubName: string; points: number } | null;
  highestPoints: { clubId: string; clubName: string; points: number } | null;
  lowestPoints: { clubId: string; clubName: string; points: number } | null;
  mostGoals: { clubId: string; clubName: string; goals: number } | null;
  longestWinRun: { clubId: string; clubName: string; matches: number } | null;
  longestUnbeatenRun: { clubId: string; clubName: string; matches: number } | null;
  longestLosingRun: { clubId: string; clubName: string; matches: number } | null;
  pointsDeductions: { clubId: string; clubName: string; points: number }[];
  biggestVictory: { homeClubId: string; homeClubName: string; awayClubId: string; awayClubName: string; homeGoals: number; awayGoals: number; round: number } | null;
  averageAttendance?: number;
  highestAttendance?: LeagueAttendanceRecord;
  lowestAttendance?: LeagueAttendanceRecord;
};

function clubRecord(row: LeagueRecordTableRow | undefined) {
  return row?.clubId ? { clubId: row.clubId, clubName: row.club, points: Math.floor(row.points) } : null;
}

/** Derives season records from its actual ordered table and retained match scorelines. */
export function deriveLeagueSeasonRecordBook(table: LeagueRecordTableRow[], results: LeagueRecordResult[]): LeagueSeasonRecordBook {
  const ordered = [...table].sort((first, second) => (first.position ?? Number.MAX_SAFE_INTEGER) - (second.position ?? Number.MAX_SAFE_INTEGER));
  const withIds = ordered.filter((row): row is LeagueRecordTableRow & { clubId: string } => typeof row.clubId === "string" && row.clubId.length > 0);
  const highestPointsRow = [...withIds].sort((first, second) => second.points - first.points || first.club.localeCompare(second.club))[0];
  const lowestPointsRow = [...withIds].sort((first, second) => first.points - second.points || first.club.localeCompare(second.club))[0];
  const mostGoalsRow = [...withIds].sort((first, second) => (second.goalsFor ?? 0) - (first.goalsFor ?? 0) || first.club.localeCompare(second.club))[0];
  const streaks = new Map(withIds.map((row) => [row.clubId, { currentWins: 0, bestWins: 0, bestUnbeaten: 0, currentUnbeaten: 0, currentLosses: 0, bestLosses: 0, clubName: row.club }]));
  let biggestVictory: LeagueSeasonRecordBook["biggestVictory"] = null;
  const chronological = [...results].sort((first, second) => first[0] - second[0] || first[1] - second[1] || first[2] - second[2]);
  const attendanceRecords: LeagueAttendanceRecord[] = [];
  for (const [round, homeIndex, awayIndex, homeGoals, awayGoals, attendance] of chronological) {
    // Result indexes refer to the stored table order, even when rows carry explicit positions.
    const home = table[homeIndex];
    const away = table[awayIndex];
    if (!home?.clubId || !away?.clubId) continue;
    const homeStreak = streaks.get(home.clubId);
    const awayStreak = streaks.get(away.clubId);
    if (Number.isInteger(attendance) && attendance! >= 0) attendanceRecords.push({
      homeClubId: home.clubId,
      homeClubName: home.club,
      awayClubId: away.clubId,
      awayClubName: away.club,
      attendance: attendance!,
      round,
    });
    if (homeStreak && awayStreak) {
      if (homeGoals !== awayGoals) {
        const loser = homeGoals < awayGoals ? homeStreak : awayStreak;
        const winner = homeGoals < awayGoals ? awayStreak : homeStreak;
        loser.currentLosses++;
        loser.bestLosses = Math.max(loser.bestLosses, loser.currentLosses);
        winner.currentLosses = 0;
      } else {
        homeStreak.currentLosses = 0;
        awayStreak.currentLosses = 0;
      }
      if (homeGoals > awayGoals) {
        homeStreak.currentWins += 1;
        homeStreak.bestWins = Math.max(homeStreak.bestWins, homeStreak.currentWins);
        homeStreak.currentUnbeaten += 1;
        homeStreak.bestUnbeaten = Math.max(homeStreak.bestUnbeaten, homeStreak.currentUnbeaten);
        awayStreak.currentWins = 0;
        awayStreak.currentUnbeaten = 0;
      } else if (homeGoals < awayGoals) {
        awayStreak.currentWins += 1;
        awayStreak.bestWins = Math.max(awayStreak.bestWins, awayStreak.currentWins);
        awayStreak.currentUnbeaten += 1;
        awayStreak.bestUnbeaten = Math.max(awayStreak.bestUnbeaten, awayStreak.currentUnbeaten);
        homeStreak.currentWins = 0;
        homeStreak.currentUnbeaten = 0;
      } else {
        homeStreak.currentWins = 0;
        awayStreak.currentWins = 0;
        homeStreak.currentUnbeaten += 1;
        awayStreak.currentUnbeaten += 1;
        homeStreak.bestUnbeaten = Math.max(homeStreak.bestUnbeaten, homeStreak.currentUnbeaten);
        awayStreak.bestUnbeaten = Math.max(awayStreak.bestUnbeaten, awayStreak.currentUnbeaten);
      }
    }
    const margin = Math.abs(homeGoals - awayGoals);
    const existingMargin = biggestVictory ? Math.abs(biggestVictory.homeGoals - biggestVictory.awayGoals) : -1;
    const total = homeGoals + awayGoals;
    const existingTotal = biggestVictory ? biggestVictory.homeGoals + biggestVictory.awayGoals : -1;
    if (margin > 0 && (margin > existingMargin || (margin === existingMargin && total > existingTotal))) {
      biggestVictory = { homeClubId: home.clubId, homeClubName: home.club, awayClubId: away.clubId, awayClubName: away.club, homeGoals, awayGoals, round };
    }
  }
  const streakLeader = (key: "bestWins" | "bestUnbeaten" | "bestLosses") => [...streaks.entries()]
    .filter(([, streak]) => streak[key] > 0)
    .sort((first, second) => second[1][key] - first[1][key] || first[1].clubName.localeCompare(second[1].clubName))[0];
  const winLeader = streakLeader("bestWins");
  const unbeatenLeader = streakLeader("bestUnbeaten");
  const longestWinRun = winLeader ? { clubId: winLeader[0], clubName: winLeader[1].clubName, matches: winLeader[1].bestWins } : null;
  const longestUnbeatenRun = unbeatenLeader ? { clubId: unbeatenLeader[0], clubName: unbeatenLeader[1].clubName, matches: unbeatenLeader[1].bestUnbeaten } : null;
  const lossLeader = streakLeader("bestLosses");
  const longestLosingRun = lossLeader ? { clubId: lossLeader[0], clubName: lossLeader[1].clubName, matches: lossLeader[1].bestLosses } : null;
  const pointsDeductions = withIds.flatMap(row => {
    const inferred = typeof row.wins === "number" && typeof row.draws === "number" ? row.wins * 3 + row.draws - row.points : 0;
    const points = Math.max(0, Math.floor(row.pointsDeducted ?? inferred));
    return points ? [{ clubId: row.clubId, clubName: row.club, points }] : [];
  });
  const attendanceSorted = [...attendanceRecords].sort((first, second) => first.attendance - second.attendance || first.round - second.round || first.homeClubId.localeCompare(second.homeClubId));
  return {
    champion: clubRecord(withIds[0]),
    runnerUp: clubRecord(withIds[1]),
    highestPoints: clubRecord(highestPointsRow),
    lowestPoints: clubRecord(lowestPointsRow),
    mostGoals: mostGoalsRow?.clubId ? { clubId: mostGoalsRow.clubId, clubName: mostGoalsRow.club, goals: Math.max(0, Math.floor(mostGoalsRow.goalsFor ?? 0)) } : null,
    longestWinRun,
    longestUnbeatenRun,
    longestLosingRun,
    pointsDeductions,
    biggestVictory,
    ...(attendanceRecords.length ? {
      averageAttendance: Math.round(attendanceRecords.reduce((sum, record) => sum + record.attendance, 0) / attendanceRecords.length),
      lowestAttendance: attendanceSorted[0],
      highestAttendance: attendanceSorted[attendanceSorted.length - 1],
    } : {}),
  };
}
