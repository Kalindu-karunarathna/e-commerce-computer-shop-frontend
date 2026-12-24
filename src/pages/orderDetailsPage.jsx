import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FiArrowLeft, FiCheckCircle, FiX } from "react-icons/fi";
import { cancel as cancelOrderApi, get as getOrder } from "../api/orders";
import { getErrorMessage } from "../api/errors";
import { getOrderStatusMeta } from "../constants/orderStatus";
import { formatPrice } from "../utils/format";
import Loader from "../components/loader";
import StatusTimeline from "../components/orders/StatusTimeline";

const MAX_REASON_LENGTH = 300;

export default function OrderDetailsPage() {
  const { orderId } = useParams();
  const location = useLocation();

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | success | not_found | error
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [showPlacedBanner, setShowPlacedBanner] = useState(
    Boolean(location.state?.justPlaced)
  );

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const cancelTriggerRef = useRef(null);
  const reasonInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    getOrder(orderId, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setOrder(data);
        setErrorMessage("");
        setStatus("success");
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        if (err?.response?.status === 404) {
          setStatus("not_found");
          return;
        }
        const msg = getErrorMessage(err, "Failed to load order details.");
        toast.error(msg);
        setErrorMessage(msg);
        setStatus("error");
      });

    return () => controller.abort();
  }, [orderId, reloadTick]);

  useEffect(() => {
    if (!cancelDialogOpen) {
      return;
    }
    reasonInputRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !cancelling) {
        setCancelDialogOpen(false);
        cancelTriggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [cancelDialogOpen, cancelling]);

  const closeCancelDialog = () => {
    if (cancelling) return;
    setCancelDialogOpen(false);
    cancelTriggerRef.current?.focus();
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!order || cancelling) return;

    setCancelling(true);
    try {
      const res = await cancelOrderApi(order.orderId, cancelReason);
      const updated = res?.order || res;
      if (updated && updated.orderId) {
        setOrder(updated);
      } else {
        setReloadTick((t) => t + 1);
      }
      toast.success(res?.message || "Order cancelled.");
      setCancelReason("");
      setCancelDialogOpen(false);
    } catch (err) {
      const msg = getErrorMessage(err, "Could not cancel this order.");
      toast.error(msg);
      if (err?.response?.status === 409) {
        setCancelDialogOpen(false);
        setReloadTick((t) => t + 1);
      }
    } finally {
      setCancelling(false);
    }
  };

  const handleRetry = () => {
    setStatus("loading");
    setErrorMessage("");
    setReloadTick((t) => t + 1);
  };

  if (status === "loading") {
    return <Loader fullScreen={false} />;
  }

  if (status === "not_found") {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-2xl shadow-md p-8 space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">Order not found</h1>
          <p className="text-sm text-gray-600">
            We could not find an order matching{" "}
            <span className="font-mono font-medium">{orderId}</span>.
          </p>
          <Link
            to="/orders"
            className="inline-block bg-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 transition"
          >
            Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  if (status === "error" || !order) {
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-2xl shadow-md p-8 space-y-4">
          <p className="text-red-600 font-medium">
            {errorMessage || "Failed to load order."}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-5 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const statusMeta = getOrderStatusMeta(order.status);
  const hasBreakdown =
    typeof order.subtotal === "number" && typeof order.deliveryFee === "number";
  const isCancelled = (order.status || "").toLowerCase() === "cancelled";

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-purple-700 hover:text-purple-900"
        >
          <FiArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Orders</span>
        </Link>

        {/* Dismissible Just-Placed Banner */}
        {showPlacedBanner && (
          <div
            role="status"
            className="bg-green-50 border border-green-200 rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-green-900"
          >
            <div className="flex items-center gap-2.5">
              <FiCheckCircle
                className="w-5 h-5 text-green-600 shrink-0"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold">
                Order placed – thank you!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPlacedBanner(false)}
              aria-label="Dismiss confirmation banner"
              className="p-1 rounded-lg hover:bg-green-100 text-green-800 cursor-pointer"
            >
              <FiX className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Header & Cancel Action */}
        <div className="bg-white rounded-2xl shadow-md p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-gray-900 font-mono">
                  {order.orderId}
                </h1>
                <span
                  className={`px-3 py-1 text-xs font-semibold rounded-full ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                Placed on{" "}
                {order.date ? new Date(order.date).toLocaleString() : "-"}
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1">
              {order.cancellable ? (
                <button
                  ref={cancelTriggerRef}
                  type="button"
                  onClick={() => setCancelDialogOpen(true)}
                  className="px-4 py-2 rounded-xl border border-red-300 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  Cancel order
                </button>
              ) : (
                !isCancelled && (
                  <p className="text-xs text-gray-500">
                    Orders can only be cancelled while pending.
                  </p>
                )
              )}
            </div>
          </div>

          {/* Status Timeline */}
          <StatusTimeline order={order} viewer="customer" />
        </div>

        {/* Delivery Info & Price Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl shadow-md p-6 space-y-3">
            <h2 className="text-lg font-bold text-gray-900">
              Delivery Details
            </h2>
            <dl className="space-y-2 text-sm text-gray-700">
              <div>
                <dt className="text-xs font-medium text-gray-500">Recipient</dt>
                <dd className="font-medium text-gray-900">{order.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">Phone</dt>
                <dd>{order.phone || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-gray-500">
                  Delivery Address
                </dt>
                <dd className="whitespace-pre-line">{order.address}</dd>
              </div>
              {order.notes && order.notes.trim() !== "" && (
                <div>
                  <dt className="text-xs font-medium text-gray-500">Notes</dt>
                  <dd className="mt-1 bg-yellow-50 border border-yellow-200 rounded-xl p-2.5 text-gray-800 whitespace-pre-line">
                    {order.notes}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          <section className="bg-white rounded-2xl shadow-md p-6 space-y-3">
            <h2 className="text-lg font-bold text-gray-900">Payment Summary</h2>
            <dl className="space-y-2.5 text-sm text-gray-700">
              {hasBreakdown && (
                <>
                  <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd className="font-medium text-gray-900">
                      {formatPrice(order.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Delivery fee</dt>
                    <dd className="font-medium text-gray-900">
                      {formatPrice(order.deliveryFee)}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                <dt>Total</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Items Table */}
        <section className="bg-white rounded-2xl shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">
              Items ({order.items?.length || 0})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {(order.items || []).map((item, idx) => (
                  <tr key={item.productId || idx}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <img
                          src={item.image || "/default.jpg"}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
                        />
                        <Link
                          to={`/overview/${item.productId}`}
                          className="font-medium text-gray-900 hover:text-purple-700"
                        >
                          {item.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatPrice(item.price)}
                    </td>
                    <td className="px-4 py-3">{item.quantity}</td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                      {formatPrice(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Cancel Order Confirm Dialog */}
      {cancelDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cancel order"
        >
          <form
            onSubmit={handleConfirmCancel}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <h2 className="text-xl font-bold text-gray-900">
              Cancel Order {order.orderId}?
            </h2>
            <p className="text-sm text-gray-600">
              Cancelling this order will return the items to stock. This action
              cannot be undone.
            </p>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="cancel-order-reason"
                  className="block text-sm font-medium text-gray-700"
                >
                  Reason <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <span className="text-xs text-gray-400">
                  {cancelReason.length}/{MAX_REASON_LENGTH}
                </span>
              </div>
              <textarea
                ref={reasonInputRef}
                id="cancel-order-reason"
                rows={3}
                maxLength={MAX_REASON_LENGTH}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Tell us why you are cancelling..."
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={closeCancelDialog}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer disabled:opacity-50"
              >
                Keep Order
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
