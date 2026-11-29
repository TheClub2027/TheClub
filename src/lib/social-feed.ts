import type { NewsItem } from "@/lib/game";

export type SocialFeedSource = Pick<NewsItem, "id" | "date" | "headline" | "body" | "type"> & {
  score?: string;
  source?: string;
  reliability?: number;
  editorial?: "rumour";
  relatedClubIds?: string[];
  relatedPlayerIds?: string[];
};

export type SocialFeedRole = "Club" | "Supporter" | "Journalist" | "Player";
export type SocialFeedTone = "positive" | "balanced" | "concerned" | "neutral";

export type SocialFeedPost = {
  id: string;
  sourceId: string;
  sourceHeadline: string;
  date: string;
  author: string;
  handle: string;
  role: SocialFeedRole;
  initials: string;
  tone: SocialFeedTone;
  text: string;
  verified: boolean;
  isRumour: boolean;
  relatedClubIds: string[];
  relatedPlayerIds: string[];
};

type SocialClub = { id: string; name: string; shortName: string };
type SocialPlayer = { id: string; name: string };

const SUPPORTERS = [
  ["North Stand Nia", "northstandnia"],
  ["Away Day Arlo", "awaydayarlo"],
  ["Terrace Tamsin", "terracetamsin"],
  ["Turnstile Theo", "turnstiletheo"],
  ["Old End Elise", "oldendelise"],
  ["Matchday Malik", "matchdaymalik"],
  ["Rail Seat Rowan", "railseatrowan"],
  ["Groundhopper Bea", "groundhopperbea"],
] as const;

const JOURNALISTS = [
  ["Mara Quinn", "maratouchline", "The Touchline Review"],
  ["Idris Vale", "idrismatchdesk", "Matchday Wire"],
  ["Sofia Penn", "sophiapressbox", "The Press Box"],
  ["Theo March", "theomarketwatch", "Window Watch"],
] as const;

function stableHash(value: string) {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function clubMatchMood(source: SocialFeedSource, clubId: string) {
  if (!source.score) return null;
  const [homeGoals, awayGoals] = source.score.split(/[–-]/).map(Number);
  if (!Number.isFinite(homeGoals) || !Number.isFinite(awayGoals)) return null;
  const clubIndex = source.relatedClubIds?.indexOf(clubId) ?? -1;
  if (clubIndex < 0) return null;
  const margin = clubIndex === 0 ? homeGoals - awayGoals : awayGoals - homeGoals;
  return {
    margin,
    score: source.score,
    tone: margin > 0 ? "positive" as const : margin < 0 ? "concerned" as const : "balanced" as const,
  };
}

/**
 * Create stable fictional posts from the career's saved newsroom events. Account
 * handles and post IDs are derived from club/player/story identities, so saves
 * reload the same timeline without adding another database or inventing events.
 */
export function buildSocialFeedPosts(
  stories: SocialFeedSource[],
  club: SocialClub,
  players: SocialPlayer[] = [],
  limit = 30,
): SocialFeedPost[] {
  const posts: SocialFeedPost[] = [];
  const safeLimit = Math.max(0, Math.min(100, Number.isFinite(limit) ? Math.floor(limit) : 30));
  if (!safeLimit) return posts;

  const add = (source: SocialFeedSource, author: string, handle: string, role: SocialFeedRole, text: string, tone: SocialFeedTone, verified = false) => {
    posts.push({
      id: `social-${source.id}-${role.toLowerCase()}-${stableHash(handle).toString(36)}`,
      sourceId: source.id,
      sourceHeadline: source.headline,
      date: source.date,
      author,
      handle,
      role,
      initials: initials(author),
      tone,
      text,
      verified,
      isRumour: source.editorial === "rumour",
      relatedClubIds: [...new Set(source.relatedClubIds ?? [])],
      relatedPlayerIds: [...new Set(source.relatedPlayerIds ?? [])],
    });
  };

  for (const source of stories) {
    const includesClub = source.relatedClubIds?.includes(club.id) ?? false;
    const isRumour = source.editorial === "rumour";
    const mood = source.type === "match" ? clubMatchMood(source, club.id) : null;
    const localSource = includesClub || source.type !== "match";

    if (includesClub && !isRumour) {
      const handle = `@${club.id.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(-18)}official`;
      add(source, `${club.shortName} Official`, handle, "Club", `Club update: ${source.headline}. ${source.body}`, "neutral", true);
    }

    if (localSource) {
      const [name, baseHandle] = SUPPORTERS[stableHash(`${club.id}:${source.id}:supporter`) % SUPPORTERS.length];
      const handle = `@${baseHandle}_${stableHash(club.id).toString(36).slice(0, 4)}`;
      if (isRumour) {
        add(source, name, handle, "Supporter", "Until either club confirms it, this stays a rumour. I’ll wait for something official.", "neutral");
      } else if (mood?.margin && mood.margin > 0) {
        add(source, name, handle, "Supporter", `That ${mood.score} result gives the whole end a lift. Now make it count in the next fixture.`, "positive");
      } else if (mood?.margin && mood.margin < 0) {
        add(source, name, handle, "Supporter", `A ${mood.score} defeat hurts. The response in the next match matters now.`, "concerned");
      } else if (mood) {
        add(source, name, handle, "Supporter", `A ${mood.score} draw leaves plenty to play for. We go again next match.`, "balanced");
      } else {
        add(source, name, handle, "Supporter", "Supporters will be watching how this develops. Keep the conversation open with the people who follow this club every week.", "balanced");
      }
    }

    const [journalistName, journalistHandle, outlet] = JOURNALISTS[stableHash(`${source.id}:journalist`) % JOURNALISTS.length];
    if (localSource || isRumour || source.type === "match") {
      const report = isRumour
        ? `Unconfirmed link from ${source.source ?? outlet}: ${source.headline}. No move or fee is treated as agreed.`
        : `From ${source.source ?? outlet}: ${source.headline}. The original report remains in the club newsroom.`;
      add(source, journalistName, `@${journalistHandle}`, "Journalist", report, isRumour ? "neutral" : mood?.tone ?? "neutral");
    }

    if (includesClub && !isRumour && source.type === "match" && players.length) {
      const player = [...players].sort((first, second) => first.id.localeCompare(second.id))[stableHash(`${source.id}:player`) % players.length];
      if (player) {
        const text = mood?.margin && mood.margin > 0
          ? "Good work from the group today. We recover, prepare well and go again."
          : mood?.margin && mood.margin < 0
            ? "We have to respond together. The work starts again at training."
            : "A point on the board, and work to do before the next one. We keep moving.";
        add(source, player.name, `@${player.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}_${stableHash(player.id).toString(36).slice(0, 4)}`, "Player", text, mood?.tone ?? "balanced");
      }
    }
  }

  return posts.slice(0, safeLimit);
}
