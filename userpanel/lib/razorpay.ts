import { api, Address } from "./api";

type CheckoutResponse = {
  checkoutId: string;
  key: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
};

type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayFailure = { error?: { description?: string } };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (r: RazorpayFailure) => void) => void };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

export type PayLine = { productId: string; qty: number };

// What happened in the payment window
export type PayResult =
  | { status: "paid"; orderId: string } // payment confirmed by Razorpay and the order is placed
  | { status: "pending"; message: string } // paid, the order is still being created
  | { status: "cancelled"; message: string } // customer closed the window, no order placed
  | { status: "failed"; message: string }; // payment failed or could not be verified, no order placed

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

// Loads Razorpay's checkout script once
function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay. Check your internet connection."));
    document.body.appendChild(script);
  });
}

// Opens the Razorpay UPI window. The order is placed by the backend ONLY after Razorpay confirms the payment.
export async function payWithRazorpay(lines: PayLine[], shippingAddress: Address): Promise<PayResult> {
  await loadRazorpay();
  const start = await api<CheckoutResponse>("/api/payments/razorpay/checkout", {
    method: "POST",
    body: JSON.stringify({ items: lines, shippingAddress }),
  });

  return new Promise<PayResult>((resolve) => {
    let finished = false;
    let lastError = "";
    const done = (result: PayResult) => {
      if (finished) return;
      finished = true;
      resolve(result);
    };

    const rzp = new window.Razorpay!({
      key: start.key,
      amount: start.amount,
      currency: start.currency,
      order_id: start.razorpayOrderId,
      name: "DecorNest",
      description: start.description,
      prefill: start.prefill,
      theme: { color: "#b45309" },
      // Show only UPI: QR code on computers, and Google Pay / PhonePe / Paytm / BHIM buttons on phones
      config: {
        display: {
          blocks: { upi: { name: "Pay using UPI", instruments: [{ method: "upi" }] } },
          sequence: ["block.upi"],
          preferences: { show_default_blocks: false },
        },
      },
      retry: { enabled: true },
      // Paid in the window → our backend checks the payment with Razorpay and places the order
      handler: async (response: RazorpaySuccess) => {
        try {
          const res = await api<{ orderId?: string; message?: string; pending?: boolean }>("/api/payments/razorpay/verify", {
            method: "POST",
            body: JSON.stringify({ checkoutId: start.checkoutId, ...response }),
          });
          if (res.orderId) done({ status: "paid", orderId: res.orderId });
          else done({ status: "pending", message: res.message || "Payment received. Your order will appear in My Orders shortly." });
        } catch (err) {
          done({ status: "failed", message: err instanceof Error ? err.message : "Payment could not be verified" });
        }
      },
      // Customer closed the window without paying
      modal: {
        confirm_close: true,
        ondismiss: () =>
          done({
            status: "cancelled",
            message: lastError
              ? `Payment failed: ${lastError}. No order was placed — please try again.`
              : "Payment was cancelled. No order was placed — you can try again.",
          }),
      },
    });

    // A payment attempt failed (the window stays open so the customer can try again)
    rzp.on("payment.failed", (response) => {
      lastError = response.error?.description || "Payment failed";
      api("/api/payments/razorpay/failed", {
        method: "POST",
        body: JSON.stringify({ checkoutId: start.checkoutId, error: lastError }),
      }).catch(() => {});
    });

    rzp.open();
  });
}