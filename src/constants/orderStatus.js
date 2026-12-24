export const ORDER_STATUSES = Object.freeze([
  {
    value: "pending",
    label: "Pending",
    badgeClass: "bg-yellow-100 text-yellow-800",
  },
  {
    value: "processing",
    label: "Processing",
    badgeClass: "bg-indigo-100 text-indigo-800",
  },
  {
    value: "shipped",
    label: "Shipped",
    badgeClass: "bg-blue-100 text-blue-800",
  },
  {
    value: "delivered",
    label: "Delivered",
    badgeClass: "bg-green-100 text-green-800",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    badgeClass: "bg-red-100 text-red-800",
  },
]);

export const ORDER_STATUS_FLOW = Object.freeze([
  "pending",
  "processing",
  "shipped",
  "delivered",
]);

const DEFAULT_BADGE_CLASS = "bg-gray-100 text-gray-800";

export function getOrderStatusMeta(status) {
  const normalized = typeof status === "string" ? status.toLowerCase() : "";
  return (
    ORDER_STATUSES.find((item) => item.value === normalized) || {
      value: normalized,
      label: status || "Unknown",
      badgeClass: DEFAULT_BADGE_CLASS,
    }
  );
}

export function getOrderStatusBadgeClass(status) {
  return getOrderStatusMeta(status).badgeClass;
}

export function getAllowedNextStatuses(current) {
  const normalized = typeof current === "string" ? current.toLowerCase() : "";
  if (normalized === "delivered" || normalized === "cancelled") {
    return [];
  }
  const idx = ORDER_STATUS_FLOW.indexOf(normalized);
  if (idx === -1) {
    return [];
  }
  const forward = ORDER_STATUS_FLOW.slice(idx + 1);
  if (normalized === "pending" || normalized === "processing") {
    return [...forward, "cancelled"];
  }
  return forward;
}
