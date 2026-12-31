/** Measured once, on data set aside before the method was designed. Full output in docs/results. */
export const MIXES = { n: 55, ours: 8.0, thumb: 17.5, ratio: 19.3, line: 11.4, alone: 13.7, held: 85 };
export const EARLY = { n: 60, ours: 11.4, thumb: 20.7, ratio: 35.0, line: 16.5, alone: 12.9, held: 80 };
/** Made-up labs: error with ten or more finished pours of the mix, then low pours found with the same number of flags. */
export const LABS = [
  { world: "Gain is a share of strength", low: 634, flags: 585, held: 83, rows: [["Earlybreak", 6.5, 315], ["7-day break divided by 0.7", 14.8, 239], ["The mix's own average ratio", 10.0, 269], ["The mix's own average gain in psi", 7.6, 294], ["The mix's average, no early break", 8.6, 211]] },
  { world: "Gain is a fixed number of psi", low: 621, flags: 736, held: 90, rows: [["Earlybreak", 5.7, 392], ["7-day break divided by 0.7", 15.7, 310], ["The mix's own average ratio", 12.2, 341], ["The mix's own average gain in psi", 7.3, 356], ["The mix's average, no early break", 8.8, 222]] },
  { world: "Gain follows the square root", low: 636, flags: 715, held: 88, rows: [["Earlybreak", 5.4, 382], ["7-day break divided by 0.7", 14.6, 275], ["The mix's own average ratio", 7.9, 358], ["The mix's own average gain in psi", 5.8, 379], ["The mix's average, no early break", 9.0, 261]] },
] as { world: string; low: number; flags: number; held: number; rows: [string, number, number][] }[];
