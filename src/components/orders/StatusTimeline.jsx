import { FiCheck, FiClock, FiX } from "react-icons/fi";
import {
  ORDER_STATUS_FLOW,
  getOrderStatusMeta,
} from "../../constants/orderStatus";

function formatActor(by, viewer) {
  if (!by) return "";
  const lower = String(by).toLowerCase();
  if (lower === "customer") {
    return viewer === "customer" ? "You" : "Customer";
  }
  if (lower === "admin") {
    return viewer === "customer" ? "Store" : "Admin";
  }
  if (lower === "system") {
    return "System";
  }
  return by;
}

function formatTimestamp(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}

export default function StatusTimeline({ order, viewer = "customer" }) {
  if (!order) {
    return null;
  }

  const currentStatus = (order.status || "pending").toLowerCase();
  const hasHistory =
    Array.isArray(order.statusHistory) && order.statusHistory.length > 0;

  const history = hasHistory
    ? order.statusHistory
    : [
        {
          status: currentStatus,
          at: order.date || order.createdAt || "",
          by: "system",
          note: "",
        },
      ];

  const historyByStatus = new Map();
  history.forEach((entry) => {
    if (entry?.status) {
      historyByStatus.set(String(entry.status).toLowerCase(), entry);
    }
  });

  const isCancelled = currentStatus === "cancelled";
  let steps = [];

  if (isCancelled) {
    const reachedBeforeCancel = ORDER_STATUS_FLOW.filter((st) =>
      historyByStatus.has(st)
    );
    const prefixStatuses =
      reachedBeforeCancel.length > 0 ? reachedBeforeCancel : [];

    steps = prefixStatuses.map((st) => {
      const entry = historyByStatus.get(st);
      return {
        status: st,
        label: getOrderStatusMeta(st).label,
        state: "completed",
        at: entry?.at || "",
        by: formatActor(entry?.by, viewer),
        note: entry?.note || "",
      };
    });

    const cancelEntry = historyByStatus.get("cancelled");
    const rawCancelledBy = String(
      order.cancelledBy || cancelEntry?.by || ""
    ).toLowerCase();
    const cancelledByActor = formatActor(
      order.cancelledBy || cancelEntry?.by,
      viewer
    );
    steps.push({
      status: "cancelled",
      label:
        rawCancelledBy === "system" ? "Cancelled automatically" : "Cancelled",
      state: "cancelled",
      at: order.cancelledAt || cancelEntry?.at || "",
      by: cancelledByActor,
      note: order.cancelReason || cancelEntry?.note || "",
    });
  } else {
    const currentIdx = ORDER_STATUS_FLOW.indexOf(currentStatus);
    steps = ORDER_STATUS_FLOW.map((st, idx) => {
      const entry = historyByStatus.get(st);
      let state = "upcoming";
      if (st === currentStatus) {
        state = "current";
      } else if (entry || (currentIdx !== -1 && idx < currentIdx)) {
        state = "completed";
      }
      return {
        status: st,
        label: getOrderStatusMeta(st).label,
        state,
        at: entry?.at || "",
        by: formatActor(entry?.by, viewer),
        note: entry?.note || "",
      };
    });
  }

  return (
    <div className="w-full" aria-label="Order status timeline">
      <ol className="flex flex-col md:flex-row md:items-start gap-4 md:gap-2">
        {steps.map((step, index) => {
          const isCurrent =
            step.state === "current" || step.state === "cancelled";
          const isCompleted = step.state === "completed";
          const isCancelledStep = step.state === "cancelled";
          const isLast = index === steps.length - 1;

          const circleClass = isCancelledStep
            ? "bg-red-600 text-white ring-4 ring-red-100"
            : step.state === "current"
              ? "bg-purple-600 text-white ring-4 ring-purple-100"
              : isCompleted
                ? "bg-green-600 text-white"
                : "bg-gray-200 text-gray-500";

          const stateLabel = isCancelledStep
            ? "Cancelled"
            : step.state === "current"
              ? "Current"
              : isCompleted
                ? "Completed"
                : "Upcoming";

          return (
            <li
              key={`${step.status}-${index}`}
              aria-current={isCurrent ? "step" : undefined}
              className="relative flex md:flex-col items-start md:items-center gap-3 md:gap-2 flex-1 min-w-0"
            >
              {/* Connector line on md+ */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={`hidden md:block absolute top-4 left-1/2 w-full h-0.5 ${
                    isCompleted ? "bg-green-300" : "bg-gray-200"
                  }`}
                />
              )}

              {/* Step Icon */}
              <div
                className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${circleClass}`}
              >
                {isCancelledStep ? (
                  <FiX className="w-4 h-4" aria-hidden="true" />
                ) : isCompleted || step.state === "current" ? (
                  <FiCheck className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <FiClock className="w-4 h-4" aria-hidden="true" />
                )}
              </div>

              {/* Step Text */}
              <div className="md:text-center min-w-0 space-y-0.5">
                <p
                  className={`text-sm font-semibold ${
                    isCancelledStep
                      ? "text-red-700"
                      : step.state === "current"
                        ? "text-purple-800"
                        : isCompleted
                          ? "text-gray-900"
                          : "text-gray-400"
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 font-medium">
                  {stateLabel}
                </p>
                {step.at && (
                  <p className="text-xs text-gray-500">
                    {formatTimestamp(step.at)}
                  </p>
                )}
                {step.by && (
                  <p className="text-xs text-gray-500">By {step.by}</p>
                )}
                {step.note && (
                  <p
                    className={`text-xs mt-1 break-words ${
                      isCancelledStep ? "text-red-700 font-medium" : "text-gray-600"
                    }`}
                  >
                    {isCancelledStep ? `Reason: ${step.note}` : step.note}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
