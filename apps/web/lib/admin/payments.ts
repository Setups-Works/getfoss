import { store } from "./store";

/** Furthest along wins: Razorpay sends events more than once and not always in order. */
const RANK = { initiated: 0, failed: 1, authorized: 2, captured: 3, refunded: 4, disputed: 5 };
export type PaymentStatus = keyof typeof RANK;

/**
 * One row per order, as reported by our order route and Razorpay's webhook. No names or contact details are kept.
 * `id` is the payment id, or the order id until someone tries to pay. Rows saved before statuses have none: captured.
 */
export interface Payment {
  id: string; at: string; amount: number; currency: string;
  status?: PaymentStatus; order?: string; method?: string; reason?: string; refunded?: number;
}

const KEY = "sponsor:payments";
const MAX = 5000;

export const statusOf = (p: Payment): PaymentStatus => p.status ?? "captured";
/** What was actually received: nothing before capture or while disputed. */
export const received = (p: Payment) => (["captured", "refunded"].includes(statusOf(p)) ? Math.max(0, p.amount - (p.refunded ?? 0)) : 0);

export const getPayments = async () => (await store.get<Payment[]>(KEY)) ?? [];

/** `settle` is for events that may move a payment back: a dispute won, a refund that failed. */
function merge(old: Payment, next: Payment, settle: boolean): Payment {
  const wins = settle || RANK[statusOf(next)] >= RANK[statusOf(old)];
  const [a, b] = wins ? [old, next] : [next, old];
  const m: Payment = { ...a, ...b, at: old.at, status: statusOf(b), refunded: settle ? next.refunded : Math.max(old.refunded ?? 0, next.refunded ?? 0) || undefined };
  if (m.status !== "failed") delete m.reason;
  return m;
}

/** The list with this update in it, or null if it already says so. */
function apply(list: Payment[], p: Payment, settle: boolean): Payment[] | null {
  const i = list.findIndex((x) => x.id === p.id || (!!p.order && x.order === p.order));
  if (i < 0) {
    const all = [...list, p];
    // when full, drop an attempt that never paid before dropping a record of money
    if (all.length > MAX) all.splice(Math.max(0, all.findIndex((x) => RANK[statusOf(x)] < RANK.authorized)), 1);
    return all;
  }
  const m = merge(list[i], p, settle);
  const same = JSON.stringify(Object.entries(m).filter(([, v]) => v !== undefined).sort()) === JSON.stringify(Object.entries(list[i]).sort());
  return same ? null : list.with(i, m);
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Events for one payment arrive within a second of each other, and the store has no locking. So writes queue up
 * on this server, and each one is read back in case another server wrote over it.
 */
export function savePayment(p: Payment, settle = false) {
  const run = queue.then(async () => {
    for (let tries = 0; tries < 4; tries++) {
      const next = apply(await getPayments(), p, settle);
      if (!next) return;
      await store.set(KEY, next);
    }
  });
  queue = run.catch(() => {});
  return run;
}
