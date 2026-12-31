/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Earlybreak",
  /** Short, lower case. Used for cookies and file names. */
  slug: "earlybreak",
  port: 5241,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 25, storageMb: 200, pours: 500 } } as Plan,
  plans: [
    { id: "bench", name: "Bench", monthly: 99, currency: "USD", stripePriceEnv: "STRIPE_PRICE_BENCH", limits: { members: 5, storageMb: 500, pours: 60 } },
    { id: "branch", name: "Branch", monthly: 199, currency: "USD", stripePriceEnv: "STRIPE_PRICE_BRANCH", limits: { members: 25, storageMb: 2000, pours: 300 } },
    { id: "busy", name: "Busy branch", monthly: 399, currency: "USD", stripePriceEnv: "STRIPE_PRICE_BUSY", limits: { members: 100, storageMb: 5000, pours: 1500 } },
  ] as Plan[],
  uploads: {
    maxMb: 10,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain"],
  },
};
