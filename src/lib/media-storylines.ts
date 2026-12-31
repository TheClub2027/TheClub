import { mediaHash } from "./media-personalities";
import type { NewsItem } from "./game";

/** Separate editorial treatments of the same facts. Keep the original source
 * attached and label alternate coverage as analysis. */
export function alternateCoverage(article: NewsItem): NewsItem[] {
  if (!article.source || article.type === "stadium" || article.id.startsWith("coverage:")) return [];
  const outlets = [
    { name: "The Tactical Review", angle: "Analysis", headline: "The tactical context", note: "The tactical implications will depend on the decisions taken next." },
    { name: "The Supporters' Ledger", angle: "Supporter perspective", headline: "What it means for supporters", note: "Supporters will be watching for evidence of progress." },
    { name: "The Football Business Desk", angle: "Club perspective", headline: "The club implications", note: "The club will need to weigh its sporting priorities against its resources." },
  ];
  const offset = mediaHash(article.id) % outlets.length;
  return [outlets[offset], outlets[(offset + 1) % outlets.length]].filter(o => o.name !== article.source).map(o => ({
    ...article, id: "coverage:" + article.id + ":" + o.angle, source: o.name,
    headline: o.headline + " · " + article.headline, body: editorialLength({ ...article, id: article.id + o.angle }) + "\n\n" + o.note,
  }));
}

export function editorialLength(article: NewsItem) {
  const paragraphs = article.body.split(/(?<=[.!?])\s+/).filter(Boolean);
  const variant = mediaHash(article.id + ":length") % 3;
  return variant === 0 ? paragraphs.slice(0, 1).join(" ")
    : variant === 1 ? paragraphs.slice(0, 3).join(" ") : article.body;
}

/** Follow an actual published story without inventing a transfer or match result. */
export function storyFollowUp(article: NewsItem, response: string, date: string, clubId: string): NewsItem | null {
  if (response.startsWith("Discuss") || response === "No comment") return null;
  const outlet = article.source ?? "The Matchday Review";
  const perspective = mediaHash(article.id + outlet) % 3;
  const subject = article.headline.replace(/[.!?]+$/, "");
  const headline = response === "Request correction" ? outlet + " reviews disputed report"
    : response === "Arrange interview" ? "Follow-up interview requested"
    : article.editorial === "rumour" ? "Club responds to transfer speculation"
    : perspective === 0 ? "Press desk follows up on club statement" : "Reaction to the club’s latest statement";
  const body = perspective === 0 ? `The club’s response to “${subject}” has been recorded. The publication is seeking further context.`
    : perspective === 1 ? `Supporters will be watching how the club follows up its response to “${subject}”.`
    : `The response to “${subject}” leaves questions about the next steps for the club.`;
  return { id: "follow-up:" + clubId + ":" + article.id, date, type: "press", source: outlet, headline, body,
    relatedClubIds: [...new Set([clubId, ...(article.relatedClubIds ?? [])])], relatedPlayerIds: article.relatedPlayerIds };
}

export function relatedMediaStories(article: NewsItem, stories: NewsItem[]) {
  return stories.filter(s => s.id !== article.id && (
    s.id.endsWith(":" + article.id) || article.id.endsWith(":" + s.id) ||
    Boolean(article.relatedPlayerIds?.some(id => s.relatedPlayerIds?.includes(id)))
  )).slice(0, 4);
}

export function followUpDate(date: string, days: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function mediaTimestamp(article: NewsItem) {
  if (!article.publishedAt) return article.date;
  const date = new Date(article.publishedAt);
  return Number.isNaN(date.getTime()) ? article.date : new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"
  }).format(date) + " UTC";
}

export function publishDueMediaStories(
  queue: { dueDate: string; article: NewsItem }[], date: string, published: NewsItem[]
) {
  const ids = new Set(published.map(item => item.id));
  const due: NewsItem[] = [];
  for (const entry of queue) {
    if (entry.dueDate <= date && !ids.has(entry.article.id)) {
      due.push(entry.article);
      ids.add(entry.article.id);
    }
  }
  return { due, remaining: queue.filter(entry => entry.dueDate > date) };
}

/** Resolve a reported transfer link against the subsequent transfer ledger. */
export function resolveTransferRumours(stories: NewsItem[], transfers: readonly { playerId: string; toClubId: string; date: string; season?: number; fromClubId?: string | null; movementKind?: string }[], date: string): NewsItem[] {
  const existing = new Set(stories.map(s => s.id));
  const targets = new Set(stories.filter(s => s.editorial === "rumour").flatMap(s => s.relatedPlayerIds?.slice(0, 1) ?? []));
  const movesByPlayer = new Map<string, (typeof transfers[number])[]>();
  for (let i = transfers.length - 1; i >= 0; i--) {
    const move = transfers[i];
    if (!targets.has(move.playerId)) continue;
    const moves = movesByPlayer.get(move.playerId) ?? [];
    moves.push(move);
    movesByPlayer.set(move.playerId, moves);
  }
  const transferDate = (move: typeof transfers[number]) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(move.date)) return move.date;
    const year = move.season === undefined ? Number(date.slice(0, 4)) : 2025 + move.season;
    const parse = (y: number) => {
      const day = new Date(`${move.date} ${y} 12:00:00 UTC`);
      return Number.isNaN(day.getTime()) ? "" : day.toISOString().slice(0, 10);
    };
    if (move.season !== undefined) {
      const first = parse(year);
      return first && first.slice(5) < "07-01" ? parse(year + 1) : first;
    }
    const first = parse(year);
    return first > date ? parse(year - 1) : first;
  };
  const publicationDate = (story: NewsItem, moveDate: string) => {
    if (story.publishedAt) return story.publishedAt.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(story.date)) return story.date;
    const year = Number(moveDate.slice(0, 4));
    // Older saves store a day and month only. Resolve it against the move's year.
    return [year, year - 1].map(y => {
      const day = new Date(`${story.date} ${y} 12:00:00 UTC`);
      return Number.isNaN(day.getTime()) ? "" : day.toISOString().slice(0, 10);
    }).find(day => day && day <= moveDate) ?? "";
  };
  return stories.flatMap(story => {
    if (story.editorial !== "rumour" || !story.relatedPlayerIds?.length || (story.relatedClubIds?.length ?? 0) < 2) return [];
    const move = movesByPlayer.get(story.relatedPlayerIds[0])?.find(t => {
      const moved = transferDate(t);
      if (!moved || t.playerId !== story.relatedPlayerIds![0] || t.movementKind === "Loan return" || moved > date
        || t.fromClubId !== undefined && t.fromClubId !== story.relatedClubIds![0]) return false;
      const published = publicationDate(story, moved);
      const age = (Date.parse(date + "T12:00:00Z") - Date.parse(moved + "T12:00:00Z")) / 86400000;
      const reportAge = (Date.parse(moved + "T12:00:00Z") - Date.parse(published + "T12:00:00Z")) / 86400000;
      return Boolean(published && reportAge >= 0 && reportAge <= 90 && age >= 0 && age <= 90);
    });
    if (!move) return [];
    const id = "rumour-resolution:" + story.id;
    if (existing.has(id)) return [];
    if (move.toClubId === story.relatedClubIds![0]) return [];
    const linked = story.relatedClubIds![1] === move.toClubId;
    return [{ id, date, publishedAt: date + "T12:00:00Z", type: "press" as const, source: story.source,
      headline: linked ? "Transfer link confirmed" : "Transfer report needs correction",
      body: linked ? "The transfer register confirms a move involving the reported clubs. " + story.headline
        : "The player moved to a different club. The earlier link did not result in the reported move. " + story.headline,
      relatedPlayerIds: story.relatedPlayerIds, relatedClubIds: [...new Set([...(story.relatedClubIds ?? []), move.toClubId])] }];
  });
}
