export const CATEGORIES = ["Cars", "Tech", "Anime", "Aesthetics"] as const;

export const DEFAULT_PRICE = 30; // KES

export const FINISH_MULTIPLIER = { Matte: 1, Glossy: 1.2, Holographic: 1.5 } as const;
export type Finish = keyof typeof FINISH_MULTIPLIER;

export function finishPrice(base: number, finish: Finish) {
  return Math.round(base * FINISH_MULTIPLIER[finish]);
}
