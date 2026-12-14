import { store } from "./store";

/** Money received, as reported by Razorpay's webhook. No names or contact details are kept. */
export interface Payment { id: string; at: string; amount: number; currency: string }

const KEY = "sponsor:payments";

export const getPayments = async () => (await store.get<Payment[]>(KEY)) ?? [];

/** Razorpay may deliver the same event more than once, so the payment id is what counts. */
export async function addPayment(p: Payment) {
  const list = await getPayments();
  if (list.some((x) => x.id === p.id)) return;
  await store.set(KEY, [...list, p].slice(-5000));
}
