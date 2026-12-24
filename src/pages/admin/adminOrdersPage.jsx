import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiSearch } from "react-icons/fi";
import { listAll as listAllOrders } from "../../api/orders";
import { getErrorMessage } from "../../api/errors";
import {
  ORDER_STATUSES,
  getOrderStatusMeta,
} from "../../constants/orderStatus";
import {
  PAYMENT_STATUSES,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "../../constants/payment";
import { formatPrice } from "../../utils/format";
import Loader from "../../components/loader";
import OrdersInfo from "../../components/viewOrderInfo";
import Pagination from "../../components/catalog/Pagination";

const PAGE_LIMIT = 20;
const STATUS_TABS = [
  { value: "", label: "All" },
  ...ORDER_STATUSES.map((s) => ({ value: s.value, label: s.label })),
];
const VALID_STATUSES = new Set(STATUS_TABS.map((t) => t.value));
const PAYMENT_STATUS_OPTIONS = [
  { value: "", label: "All payment statuses" },
  ...Object.entries(PAYMENT_STATUSES).map(([value, meta]) => ({
    value,
    label: meta.label,
  })),
];
const VALID_PAYMENT_STATUSES = new Set(
  PAYMENT_STATUS_OPTIONS.map((o) => o.value)
);

function parseAdminOrderParams(searchParams) {
  const rawStatus = (searchParams.get("status") || "").trim().toLowerCase();
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "";
  const rawPaymentStatus = (searchParams.get("paymentStatus") || "")
    .trim()
    .toLowerCase();
  const paymentStatus = VALID_PAYMENT_STATUSES.has(rawPaymentStatus)
    ? rawPaymentStatus
    : "";
  const q = (searchParams.get("q") || "").trim();
  const rawPage = Number(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  return { status, paymentStatus, q, page };
}

function serializeAdminOrderParams({ status, paymentStatus, q, page }) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (paymentStatus) params.set("paymentStatus", paymentStatus);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return params;
}

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useMemo(
    () => parseAdminOrderParams(searchParams),
    [searchParams]
  );

  const [draftSearch, setDraftSearch] = useState({
    base: state.q,
    value: state.q,
  });
  const searchInput =
    draftSearch.base === state.q ? draftSearch.value : state.q;

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    totalPages: 0,
    total: 0,
    counts: null,
    paymentCounts: null,
  });
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const seqRef = useRef(0);

  const apiParams = useMemo(
    () => ({
      page: state.page,
      limit: PAGE_LIMIT,
      status: state.status || undefined,
      paymentStatus: state.paymentStatus || undefined,
      q: state.q || undefined,
    }),
    [state]
  );

  const requestKey = useMemo(
    () => `${JSON.stringify(apiParams)}|${reloadTick}`,
    [apiParams, reloadTick]
  );
  const isFetching = loadedKey !== requestKey;

  const updateParams = useCallback(
    (patch, { replace = false, resetPage = true } = {}) => {
      setSearchParams(
        (prev) => {
          const current = parseAdminOrderParams(prev);
          const next = { ...current, ...patch };
          if (resetPage) next.page = 1;
          return serializeAdminOrderParams(next);
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  // Debounced search -> URL (replace)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === state.q) {
      return;
    }
    const timer = setTimeout(() => {
      updateParams({ q: trimmed }, { replace: true, resetPage: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, state.q, updateParams]);

  // Fetch admin orders
  useEffect(() => {
    const controller = new AbortController();
    const seq = ++seqRef.current;

    listAllOrders(apiParams, { signal: controller.signal })
      .then((data) => {
        if (seq !== seqRef.current || controller.signal.aborted) return;

        const items = Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data)
            ? data
            : [];
        const total =
          typeof data?.total === "number" ? data.total : items.length;
        const totalPages =
          typeof data?.totalPages === "number"
            ? data.totalPages
            : total > 0
              ? Math.ceil(total / PAGE_LIMIT)
              : 0;
        const page = typeof data?.page === "number" ? data.page : apiParams.page;

        setOrders(items);
        setMeta({
          page,
          totalPages,
          total,
          counts: data?.counts || null,
          paymentCounts: data?.paymentCounts || null,
        });
        setError("");
        setHasLoadedOnce(true);
        setLoadedKey(requestKey);

        if (totalPages > 0 && apiParams.page > totalPages) {
          updateParams({ page: totalPages }, { replace: true, resetPage: false });
        }
      })
      .catch((err) => {
        if (
          seq !== seqRef.current ||
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        const message = getErrorMessage(err, "Failed to load orders");
        toast.error(message);
        setError(message);
        setHasLoadedOnce(true);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [apiParams, requestKey, updateParams]);

  const handleOrderUpdated = (updatedOrder) => {
    if (updatedOrder?.orderId) {
      setOrders((prev) =>
        prev.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o))
      );
    }
    setReloadTick((t) => t + 1);
  };

  const counts = meta.counts;
  const totalAllCount = counts
    ? (counts.pending ?? 0) +
      (counts.processing ?? 0) +
      (counts.shipped ?? 0) +
      (counts.delivered ?? 0) +
      (counts.cancelled ?? 0)
    : null;

  const getTabCount = (tabValue) => {
    if (!counts) return null;
    if (!tabValue) return totalAllCount;
    return counts[tabValue] ?? 0;
  };

  const hasFilters =
    Boolean(state.status) || Boolean(state.paymentStatus) || Boolean(state.q);
  const refundDueCount = meta.paymentCounts?.refund_due ?? 0;

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex flex-wrap justify-between items-center gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-800 my-2">Orders</h2>
              {refundDueCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      paymentStatus:
                        state.paymentStatus === "refund_due"
                          ? ""
                          : "refund_due",
                    })
                  }
                  aria-pressed={state.paymentStatus === "refund_due"}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    state.paymentStatus === "refund_due"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                  }`}
                >
                  Refunds due ({refundDueCount})
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <div>
                <label htmlFor="admin-orders-payment-filter" className="sr-only">
                  Filter by payment status
                </label>
                <select
                  id="admin-orders-payment-filter"
                  value={state.paymentStatus}
                  onChange={(e) =>
                    updateParams({ paymentStatus: e.target.value })
                  }
                  className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {PAYMENT_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value || "all"} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative flex-1 sm:flex-none sm:w-72 min-w-[180px]">
                <label htmlFor="admin-orders-search" className="sr-only">
                  Search orders
                </label>
                <FiSearch
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="admin-orders-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) =>
                    setDraftSearch({ base: state.q, value: e.target.value })
                  }
                  placeholder="Search order ID, email, name, phone..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Status Tabs */}
          <div
            role="tablist"
            aria-label="Filter orders by status"
            className="px-6 pt-2 border-b border-gray-200 flex flex-wrap gap-1.5"
          >
            {STATUS_TABS.map((tab) => {
              const active = state.status === tab.value;
              const count = getTabCount(tab.value);
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateParams({ status: tab.value })}
                  className={`px-3.5 py-2 text-sm font-medium border-b-2 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    active
                      ? "border-purple-600 text-purple-700"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab.label}
                  {count !== null && (
                    <span className="ml-1.5 text-xs text-gray-500">
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Table */}
          <div
            aria-busy={isFetching}
            className={`overflow-x-auto transition-opacity ${
              hasLoadedOnce && isFetching ? "opacity-60" : "opacity-100"
            }`}
          >
            {!hasLoadedOnce ? (
              <Loader fullScreen={false} />
            ) : error ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-red-600 font-medium">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setReloadTick((t) => t + 1);
                  }}
                  className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Order ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5">Delivery fee</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Items</th>
                    <th className="px-4 py-3.5">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-6 py-10 text-center text-gray-500 space-y-2"
                      >
                        <p className="font-medium">
                          {hasFilters
                            ? "No orders match your filters"
                            : "No orders yet"}
                        </p>
                        {hasFilters && (
                          <button
                            type="button"
                            onClick={() => {
                              setDraftSearch({ base: "", value: "" });
                              setSearchParams(new URLSearchParams());
                            }}
                            className="inline-block mt-1 px-4 py-1.5 bg-purple-600 text-white text-xs font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
                          >
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    orders.map((order, index) => {
                      const statusMeta = getOrderStatusMeta(order.status);
                      const paymentMeta = getPaymentStatusMeta(order);
                      const shortMethod =
                        (order.paymentMethod || "cod").toLowerCase() ===
                        "payhere"
                          ? "PayHere"
                          : "COD";
                      const itemCount = Array.isArray(order.items)
                        ? order.items.reduce(
                            (sum, item) => sum + (Number(item.quantity) || 1),
                            0
                          )
                        : 0;

                      return (
                        <tr
                          key={order.orderId || index}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="px-4 py-3 font-mono font-medium text-gray-900">
                            {order.orderId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-900">
                              {order.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {order.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                            {order.date
                              ? new Date(order.date).toLocaleDateString()
                              : "-"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span
                                title={getPaymentMethodLabel(
                                  order.paymentMethod
                                )}
                                className="text-[11px] font-medium text-gray-500"
                              >
                                {shortMethod}
                              </span>
                              <span
                                className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${paymentMeta.badgeClass}`}
                              >
                                {paymentMeta.label}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                            {typeof order.deliveryFee === "number"
                              ? formatPrice(order.deliveryFee)
                              : "—"}
                          </td>
                          <td className="px-4 py-3 font-semibold whitespace-nowrap">
                            {formatPrice(order.total)}
                          </td>
                          <td className="px-4 py-3">{itemCount}</td>
                          <td className="px-4 py-3">
                            <OrdersInfo
                              order={order}
                              onUpdated={handleOrderUpdated}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {hasLoadedOnce && !error && meta.totalPages > 1 && (
            <div className="px-6 pb-6">
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={(nextPage) =>
                  updateParams({ page: nextPage }, { resetPage: false })
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
