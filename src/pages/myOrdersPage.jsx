import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { list as listOrders } from "../api/orders";
import { getErrorMessage } from "../api/errors";
import {
  ORDER_STATUSES,
  getOrderStatusMeta,
} from "../constants/orderStatus";
import { getPaymentStatusMeta } from "../constants/payment";
import { formatPrice } from "../utils/format";
import Loader from "../components/loader";
import Pagination from "../components/catalog/Pagination";

const PAGE_LIMIT = 10;
const STATUS_TABS = [
  { value: "", label: "All" },
  ...ORDER_STATUSES.map((s) => ({ value: s.value, label: s.label })),
];
const VALID_STATUSES = new Set(STATUS_TABS.map((t) => t.value));

function parseOrdersParams(searchParams) {
  const rawStatus = (searchParams.get("status") || "").trim().toLowerCase();
  const status = VALID_STATUSES.has(rawStatus) ? rawStatus : "";
  const rawPage = Number(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  return { status, page };
}

function serializeOrdersParams({ status, page }) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  return params;
}

function summarizeItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) {
    return "No items";
  }
  const first = `${items[0].name} × ${items[0].quantity}`;
  if (items.length === 1) {
    return first;
  }
  return `${first} +${items.length - 1} more`;
}

export default function MyOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useMemo(() => parseOrdersParams(searchParams), [searchParams]);

  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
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
          const current = parseOrdersParams(prev);
          const next = { ...current, ...patch };
          if (resetPage) next.page = 1;
          return serializeOrdersParams(next);
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  useEffect(() => {
    const controller = new AbortController();
    const seq = ++seqRef.current;

    listOrders(apiParams, { signal: controller.signal })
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
        setMeta({ page, totalPages, total });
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
        const message = getErrorMessage(err, "Failed to load orders.");
        toast.error(message);
        setError(message);
        setHasLoadedOnce(true);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [apiParams, requestKey, updateParams]);

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
            {hasLoadedOnce && !error && (
              <p
                role="status"
                aria-live="polite"
                className="text-sm text-gray-500"
              >
                {meta.total} {meta.total === 1 ? "order" : "orders"}
              </p>
            )}
          </div>

          {/* Status Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter orders by status"
            className="px-4 sm:px-6 pt-2 border-b border-gray-200 flex flex-wrap gap-1.5"
          >
            {STATUS_TABS.map((tab) => {
              const active = state.status === tab.value;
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
                </button>
              );
            })}
          </div>

          {/* Content */}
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
                className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              {state.status ? (
                <>
                  <p className="text-base font-semibold text-gray-800">
                    No {getOrderStatusMeta(state.status).label.toLowerCase()}{" "}
                    orders found
                  </p>
                  <button
                    type="button"
                    onClick={() => updateParams({ status: "" })}
                    className="inline-block px-5 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
                  >
                    Show all orders
                  </button>
                </>
              ) : (
                <>
                  <p className="text-base font-semibold text-gray-800">
                    You have no orders yet
                  </p>
                  <p className="text-sm text-gray-500">
                    Browse our products to place your first order.
                  </p>
                  <Link
                    to="/products"
                    className="inline-block px-5 py-2 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 transition"
                  >
                    Browse products
                  </Link>
                </>
              )}
            </div>
          ) : (
            <div
              aria-busy={isFetching}
              className={`transition-opacity ${
                isFetching ? "opacity-60" : "opacity-100"
              }`}
            >
              {/* Desktop Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5">Order ID</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Payment</th>
                      <th className="px-6 py-3.5">Items</th>
                      <th className="px-6 py-3.5">Total</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {orders.map((order) => {
                      const statusMeta = getOrderStatusMeta(order.status);
                      const paymentMeta = getPaymentStatusMeta(order);
                      return (
                        <tr
                          key={order.orderId}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="px-6 py-4 font-mono font-medium">
                            <Link
                              to={`/orders/${encodeURIComponent(order.orderId)}`}
                              className="text-purple-700 hover:underline"
                            >
                              {order.orderId}
                            </Link>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                            {order.date
                              ? new Date(order.date).toLocaleDateString()
                              : "-"}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full ${paymentMeta.badgeClass}`}
                            >
                              {paymentMeta.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-gray-700">
                            {summarizeItems(order.items)}
                          </td>
                          <td className="px-6 py-4 font-semibold whitespace-nowrap">
                            {formatPrice(order.total)}
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {order.canPay && (
                                <Link
                                  to={`/orders/${encodeURIComponent(order.orderId)}`}
                                  className="inline-block px-3 py-1.5 bg-amber-500 text-white text-xs font-semibold rounded-lg hover:bg-amber-600 transition"
                                >
                                  Pay now
                                </Link>
                              )}
                              <Link
                                to={`/orders/${encodeURIComponent(order.orderId)}`}
                                className="inline-block px-3.5 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition"
                              >
                                View
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (<768px) */}
              <div className="md:hidden divide-y divide-gray-200">
                {orders.map((order) => {
                  const statusMeta = getOrderStatusMeta(order.status);
                  const paymentMeta = getPaymentStatusMeta(order);
                  return (
                    <div key={order.orderId} className="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to={`/orders/${encodeURIComponent(order.orderId)}`}
                          className="font-mono font-semibold text-sm text-purple-700 hover:underline"
                        >
                          {order.orderId}
                        </Link>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${paymentMeta.badgeClass}`}
                          >
                            {paymentMeta.label}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">
                        {order.date
                          ? new Date(order.date).toLocaleDateString()
                          : "-"}
                      </p>
                      <p className="text-sm text-gray-700">
                        {summarizeItems(order.items)}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="font-bold text-sm text-gray-900">
                          {formatPrice(order.total)}
                        </span>
                        <div className="flex items-center gap-2">
                          {order.canPay && (
                            <Link
                              to={`/orders/${encodeURIComponent(order.orderId)}`}
                              className="px-3 py-1.5 bg-amber-500 text-white text-xs font-semibold rounded-lg hover:bg-amber-600 transition"
                            >
                              Pay now
                            </Link>
                          )}
                          <Link
                            to={`/orders/${encodeURIComponent(order.orderId)}`}
                            className="px-3.5 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 transition"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {meta.totalPages > 1 && (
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
          )}
        </div>
      </div>
    </div>
  );
}
