import { useEffect, useRef, useState } from "react";
import { FiAlertTriangle, FiMinus, FiPlus, FiShoppingBag, FiTrash2 } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import Loader from "../components/loader";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../utils/format";

function getIssueInfo(item) {
  switch (item.issue) {
    case "out_of_stock":
      return {
        text: "Out of stock – remove it to continue",
        tone: "bg-red-50 border-red-200 text-red-800",
      };
    case "insufficient_stock":
      return {
        text: `Only ${item.stock} left – reduce the quantity`,
        tone: "bg-amber-50 border-amber-200 text-amber-900",
        canQuickFix: typeof item.stock === "number" && item.stock >= 1,
      };
    case "unavailable":
    case "removed":
      return {
        text: "No longer available",
        tone: "bg-red-50 border-red-200 text-red-800",
      };
    default:
      return null;
  }
}

export default function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    loading,
    error,
    busyIds,
    isEmpty,
    hasIssues,
    setQuantity,
    remove,
    clear,
    refresh,
  } = useCart();

  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const clearTriggerRef = useRef(null);
  const cancelClearBtnRef = useRef(null);

  useEffect(() => {
    if (!clearDialogOpen) {
      return;
    }
    cancelClearBtnRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setClearDialogOpen(false);
        clearTriggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [clearDialogOpen]);

  const closeClearDialog = () => {
    setClearDialogOpen(false);
    clearTriggerRef.current?.focus();
  };

  const handleConfirmClear = async () => {
    try {
      await clear();
      setClearDialogOpen(false);
    } catch {
      // Toast already shown by CartContext
    }
  };

  const items = cart?.items || [];
  const summary = cart?.summary || {
    lineCount: 0,
    totalQuantity: 0,
    subtotal: 0,
    deliveryFee: 0,
    total: 0,
    hasIssues: false,
  };
  const isClearing = busyIds.has("__clear__");

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Shopping Cart
          </h1>

          {!loading && !isEmpty && (
            <button
              ref={clearTriggerRef}
              type="button"
              disabled={isClearing}
              onClick={() => setClearDialogOpen(true)}
              className="text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              Clear cart
            </button>
          )}
        </div>

        {loading ? (
          <Loader fullScreen={false} />
        ) : error && !cart ? (
          <div className="bg-white rounded-2xl shadow-md p-8 text-center space-y-4">
            <p className="text-red-600 font-medium">{error}</p>
            <button
              type="button"
              onClick={() => refresh()}
              className="px-5 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : isEmpty ? (
          <div className="bg-white rounded-2xl shadow-md p-10 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
              <FiShoppingBag className="w-7 h-7" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              Your cart is empty
            </h2>
            <p className="text-sm text-gray-600">
              Browse our catalog to add PC components, laptops, and accessories.
            </p>
            <Link
              to="/products"
              className="inline-block bg-purple-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-purple-700 transition"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Cart Lines */}
            <div className="lg:col-span-2 flex flex-col gap-4 min-w-0">
              {items.map((item) => {
                const isBusy = busyIds.has(item.productId) || isClearing;
                const issueInfo = getIssueInfo(item);
                const hasLineIssue = Boolean(issueInfo);
                const isRemoved = item.issue === "removed";
                const canStep =
                  !isBusy &&
                  item.issue !== "out_of_stock" &&
                  item.issue !== "unavailable" &&
                  item.issue !== "removed";
                const maxQty =
                  typeof item.maxQuantity === "number" ? item.maxQuantity : 100;
                const canIncrement = canStep && item.quantity < maxQty;
                const canDecrement = canStep && item.quantity > 1;
                const lineTotal =
                  typeof item.lineTotal === "number"
                    ? item.lineTotal
                    : item.price * item.quantity;

                return (
                  <div
                    key={item.productId}
                    className={`bg-white rounded-2xl shadow-md p-4 border transition ${
                      hasLineIssue
                        ? "border-amber-300 bg-gray-50/70"
                        : "border-transparent"
                    } ${isBusy ? "opacity-60" : ""}`}
                  >
                    <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
                      <img
                        src={item.image || "/default.jpg"}
                        alt={item.name}
                        className={`w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl bg-gray-100 shrink-0 ${
                          hasLineIssue ? "opacity-65" : ""
                        }`}
                      />

                      <div className="flex-1 min-w-0 space-y-1.5">
                        {isRemoved ? (
                          <h2 className="font-semibold text-gray-500">
                            {item.name}
                          </h2>
                        ) : (
                          <Link
                            to={`/overview/${item.productId}`}
                            className="font-semibold text-gray-900 hover:text-purple-700 transition-colors line-clamp-2"
                          >
                            {item.name}
                          </Link>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-medium text-gray-800">
                            {formatPrice(item.price)}
                          </span>
                          {item.labelPrice > item.price && (
                            <span className="text-xs text-gray-400 line-through">
                              {formatPrice(item.labelPrice)}
                            </span>
                          )}
                        </div>

                        {/* Quantity Stepper */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <div className="inline-flex items-center border border-gray-300 rounded-lg bg-white overflow-hidden">
                            <button
                              type="button"
                              disabled={!canDecrement}
                              onClick={() => {
                                if (item.quantity > 1) {
                                  setQuantity(
                                    item.productId,
                                    item.quantity - 1
                                  ).catch(() => {});
                                }
                              }}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-8 h-8 flex items-center justify-center text-gray-700 hover:bg-gray-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                            >
                              <FiMinus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span
                              aria-label={`Quantity of ${item.name}`}
                              className="px-3 text-sm font-semibold text-gray-900 min-w-[2.25rem] text-center"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={!canIncrement}
                              onClick={() => {
                                setQuantity(
                                  item.productId,
                                  item.quantity + 1
                                ).catch(() => {});
                              }}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="w-8 h-8 flex items-center justify-center text-gray-700 hover:bg-gray-100 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                            >
                              <FiPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              remove(item.productId).catch(() => {})
                            }
                            aria-label={`Remove ${item.name} from cart`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition cursor-pointer disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                          >
                            <FiTrash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      {/* Line Total */}
                      <div className="sm:text-right shrink-0">
                        <p
                          className={`font-semibold text-base ${
                            hasLineIssue
                              ? "text-gray-400 line-through"
                              : "text-gray-900"
                          }`}
                        >
                          {formatPrice(lineTotal)}
                        </p>
                        {hasLineIssue && (
                          <p className="text-xs text-gray-500">
                            Excluded from total
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Issue Banner */}
                    {issueInfo && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${issueInfo.tone}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <FiAlertTriangle
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{issueInfo.text}</span>
                        </span>

                        {issueInfo.canQuickFix && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              setQuantity(item.productId, item.stock).catch(
                                () => {}
                              )
                            }
                            className="rounded-lg bg-amber-800 text-white px-2.5 py-1 text-xs font-semibold hover:bg-amber-900 transition cursor-pointer disabled:opacity-50"
                          >
                            Set to {item.stock}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Order Summary */}
            <aside className="bg-white rounded-2xl shadow-md p-6 lg:sticky lg:top-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Order Summary</h2>

              <dl className="space-y-2.5 text-sm text-gray-700 border-b border-gray-200 pb-4">
                <div className="flex justify-between">
                  <dt>Items</dt>
                  <dd className="font-medium text-gray-900">
                    {summary.totalQuantity}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-gray-900">
                    {formatPrice(summary.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Delivery fee</dt>
                  <dd className="font-medium text-gray-900">
                    {summary.deliveryFee > 0
                      ? formatPrice(summary.deliveryFee)
                      : "—"}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-between items-baseline text-base font-bold text-gray-900">
                <span>Total</span>
                <span>{formatPrice(summary.total)}</span>
              </div>

              <button
                type="button"
                disabled={isEmpty || hasIssues || isClearing}
                onClick={() => navigate("/checkout")}
                className="w-full flex justify-center items-center bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold shadow-sm hover:bg-purple-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                Checkout
              </button>

              {hasIssues && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                >
                  Please fix or remove unavailable items in your cart before
                  checking out.
                </p>
              )}
            </aside>
          </div>
        )}
      </div>

      {/* Clear Cart Confirm Dialog */}
      {clearDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Clear shopping cart"
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Clear Cart?</h2>
            <p className="text-sm text-gray-600">
              Remove all items from your shopping cart? This cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                ref={cancelClearBtnRef}
                type="button"
                onClick={closeClearDialog}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={handleConfirmClear}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
              >
                {isClearing ? "Clearing..." : "Yes, Clear Cart"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
