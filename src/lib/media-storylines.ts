import { mediaHash } from "./media-personalities";
import type { NewsItem } from "./game";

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
