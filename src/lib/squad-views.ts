export const SQUAD_VIEWS = {
  Overview: [0, 1, 2, 4, 6, 7, 8, 11, 12, 13],
  Contracts: [0, 1, 2, 4, 9, 10, 11, 13],
  Availability: [0, 1, 2, 3, 8, 9, 12, 13],
  Performance: [0, 1, 2, 6, 7, 8, 14, 15, 16, 17, 13],
  Tactical: [0, 1, 2, 3, 14, 18, 19, 20, 13],
  All: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 13],
} as const;
export type SquadView = keyof typeof SQUAD_VIEWS;
