export type ArticleResponse = "Deny rumour" | "Confirm information" | "Criticise article" | "Defend player" | "Criticise player" | "Defend club" | "Request correction" | "Arrange interview" | "Discuss with player" | "Discuss with board" | "No comment";
export function articleResponseEffects(response: ArticleResponse, rumour: boolean) {
  const effects: Record<ArticleResponse, { sentiment: number; board: number; squad: number; scrutiny: number }> = {
    "Deny rumour": { sentiment: rumour ? 1 : -2, board: 0, squad: 0, scrutiny: 1 },
    "Confirm information": { sentiment: 1, board: -1, squad: 0, scrutiny: 1 },
    "Criticise article": { sentiment: -3, board: 0, squad: 0, scrutiny: 3 },
    "Defend player": { sentiment: 1, board: 0, squad: 3, scrutiny: 0 },
    "Criticise player": { sentiment: -1, board: 0, squad: -4, scrutiny: 2 },
    "Defend club": { sentiment: 1, board: 2, squad: 1, scrutiny: 0 },
    "Request correction": { sentiment: 0, board: 0, squad: 0, scrutiny: 1 },
    "Arrange interview": { sentiment: 1, board: 0, squad: 0, scrutiny: 1 },
    "Discuss with player": { sentiment: 0, board: 0, squad: 2, scrutiny: 0 },
    "Discuss with board": { sentiment: 0, board: 1, squad: 0, scrutiny: 0 },
    "No comment": { sentiment: 0, board: 0, squad: 0, scrutiny: 0 },
  };
  return effects[response];
}
export const ARTICLE_RESPONSES: ArticleResponse[] = ["Deny rumour", "Confirm information", "Criticise article", "Defend player", "Criticise player", "Defend club", "Request correction", "Arrange interview", "Discuss with player", "Discuss with board", "No comment"];
