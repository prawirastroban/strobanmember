const LOYALTY_TABS = ["loyalty", "cashback", "rewards", "vouchers"] as const;

export function loyaltyTabFromUrl(search: string, hash: string): string {
  const queryTab = new URLSearchParams(search).get("tab");
  if (LOYALTY_TABS.some((tab) => tab === queryTab)) return queryTab ?? "loyalty";
  if (hash.startsWith("#voucher")) return "vouchers";
  const hashTab = hash.slice(1);
  return LOYALTY_TABS.some((tab) => tab === hashTab) ? hashTab : "loyalty";
}