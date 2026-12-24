export const PAYMENT_METHODS = Object.freeze({
  cod: Object.freeze({
    id: "cod",
    label: "Cash on Delivery",
    help: "Pay with cash when your order arrives",
  }),
  payhere: Object.freeze({
    id: "payhere",
    label: "Card / online payment (PayHere)",
    help: "You will be redirected to PayHere to pay securely",
  }),
});

export const PAYMENT_STATUSES = Object.freeze([
  {
    value: "unpaid",
    label: "Awaiting payment",
    badgeClass: "bg-amber-100 text-amber-800",
    explanation:
      "Complete your online payment within the payment window to confirm this order.",
  },
  {
    value: "paid",
    label: "Paid",
    badgeClass: "bg-green-100 text-green-800",
    explanation: "Your payment has been received.",
  },
  {
    value: "failed",
    label: "Payment failed",
    badgeClass: "bg-red-100 text-red-800",
    explanation:
      "Your last payment attempt did not go through. You can try again before the payment window expires.",
  },
  {
    value: "refund_due",
    label: "Refund pending",
    badgeClass: "bg-amber-100 text-amber-800",
    explanation:
      "Your payment will be refunded to your original payment method. We will e-mail you when it is done.",
  },
  {
    value: "refunded",
    label: "Refunded",
    badgeClass: "bg-slate-100 text-slate-800",
    explanation: "Your payment has been refunded.",
  },
  {
    value: "chargeback",
    label: "Chargeback",
    badgeClass: "bg-red-100 text-red-800",
    explanation: "This payment was charged back. Please contact us.",
  },
]);

export const PAYMENT_LOG_LABELS = Object.freeze({
  initiated: "Payment initiated",
  notify_paid: "PayHere confirmed payment",
  notify_pending: "PayHere payment pending",
  notify_failed: "PayHere payment failed",
  notify_cancelled: "PayHere payment cancelled",
  notify_chargeback: "PayHere chargeback reported",
  amount_mismatch: "Amount mismatch detected",
  manual_paid: "Marked as paid by admin",
  manual_refunded: "Marked as refunded by admin",
  refund_due: "Marked refund pending",
  expired: "Payment window expired",
  cod_collected: "Cash collected on delivery",
});

const COD_UNPAID_META = Object.freeze({
  value: "unpaid",
  label: "Pay on delivery",
  badgeClass: "bg-gray-100 text-gray-800",
  explanation: "Pay in cash when your order is delivered.",
});

export function getPaymentMethodLabel(method) {
  const key = typeof method === "string" ? method.toLowerCase() : "cod";
  return PAYMENT_METHODS[key]?.label || PAYMENT_METHODS.cod.label;
}

export function getPaymentStatusMeta(orderOrStatus) {
  let method = "cod";
  let status = "unpaid";

  if (typeof orderOrStatus === "string") {
    status = orderOrStatus.toLowerCase();
    method = "payhere";
  } else if (orderOrStatus && typeof orderOrStatus === "object") {
    method = (orderOrStatus.paymentMethod || "cod").toLowerCase();
    if (orderOrStatus.paymentStatus) {
      status = String(orderOrStatus.paymentStatus).toLowerCase();
    } else {
      // Legacy orders before Step 4
      const orderStatus = String(orderOrStatus.status || "").toLowerCase();
      status = orderStatus === "delivered" ? "paid" : "unpaid";
    }
  }

  if (status === "unpaid" && method === "cod") {
    return COD_UNPAID_META;
  }

  return (
    PAYMENT_STATUSES.find((item) => item.value === status) || {
      value: status,
      label: status || "Unknown",
      badgeClass: "bg-gray-100 text-gray-800",
      explanation: "",
    }
  );
}
