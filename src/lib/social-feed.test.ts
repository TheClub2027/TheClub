import assert from "node:assert/strict";
import test from "node:test";
import { buildSocialFeedPosts } from "@/lib/social-feed";

const club = { id: "club-river", name: "Rivermoor Football Club", shortName: "Rivermoor FC" };
const player = { id: "player-river-9", name: "Luca Harrison" };

test("social feed accounts and post identities persist across rebuilds", () => {
  const stories = [{ id: "fixture-8", date: "Sat 21 Sep", headline: "Rivermoor FC 3–1 Eastfield United", body: "Round 8 · Full time.", type: "match" as const, score: "3–1", relatedClubIds: [club.id, "club-eastfield"] }];
  const first = buildSocialFeedPosts(stories, club, [player]);
  const reloaded = buildSocialFeedPosts(stories, club, [player]);

  assert.deepEqual(reloaded, first);
  assert.deepEqual(first.map((post) => post.role), ["Club", "Supporter", "Journalist", "Player"]);
  assert.equal(new Set(first.map((post) => post.id)).size, first.length);
  assert.ok(first.every((post) => post.relatedClubIds.includes(club.id)));
});

test("supporter and player match posts follow the saved scoreline", () => {
  const win = { id: "home-win", date: "Sat 21 Sep", headline: "Rivermoor FC 2–0 Eastfield United", body: "Round 8 · Full time.", type: "match" as const, score: "2–0", relatedClubIds: [club.id, "club-eastfield"] };
  const loss = { ...win, id: "home-loss", headline: "Rivermoor FC 0–2 Eastfield United", score: "0–2" };

  const winPosts = buildSocialFeedPosts([win], club, [player]);
  const lossPosts = buildSocialFeedPosts([loss], club, [player]);

  assert.match(winPosts.find((post) => post.role === "Supporter")?.text ?? "", /2–0 result gives/);
  assert.equal(winPosts.find((post) => post.role === "Player")?.tone, "positive");
  assert.match(lossPosts.find((post) => post.role === "Supporter")?.text ?? "", /0–2 defeat hurts/);
  assert.equal(lossPosts.find((post) => post.role === "Player")?.tone, "concerned");
});

test("rumour posts stay visibly unconfirmed and never publish an invented deal", () => {
  const rumour = { id: "rumour-21", date: "Mon 23 Sep", headline: "Aster Vale linked with Luca Harrison", body: "The move has not been confirmed.", type: "transfer" as const, editorial: "rumour" as const, source: "Window Watch", relatedClubIds: [club.id], relatedPlayerIds: [player.id] };
  const posts = buildSocialFeedPosts([rumour], club, [player]);

  assert.equal(posts.length, 2);
  assert.ok(posts.every((post) => post.isRumour));
  assert.ok(posts.every((post) => post.relatedPlayerIds.includes(player.id)));
  assert.match(posts.find((post) => post.role === "Journalist")?.text ?? "", /No move or fee is treated as agreed/);
  assert.doesNotMatch(posts.map((post) => post.text).join(" "), /has signed|completed the transfer/i);
});
