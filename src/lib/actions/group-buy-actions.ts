"use server";

export type JoinGroupBuyState =
  | { error?: string; joined?: number; target?: number; completed?: boolean }
  | undefined;

// Like rewards and checkout, group purchases stay paused until the
// fulfillment and payment flow can validate final stock and pricing.
export async function joinGroupBuy(
  _prevState: JoinGroupBuyState,
  _formData: FormData,
): Promise<JoinGroupBuyState> {
  void _prevState;
  void _formData;
  return { error: "Group purchases are coming soon. No reservation or discount has been issued." };
}
