import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FiAlertTriangle } from "react-icons/fi";
import { create as createOrder } from "../api/orders";
import { getErrorMessage, getFieldErrors } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Loader from "../components/loader";
import { formatPrice } from "../utils/format";
import {
  validateAddress,
  validateName,
  validatePhone,
} from "../utils/validators";

const MAX_NOTES_LENGTH = 500;

function formatIssueLabel(item) {
  switch (item.issue) {
    case "out_of_stock":
      return `${item.name}: out of stock`;
    case "insufficient_stock":
      return `${item.name}: only ${item.stock} left in stock`;
    case "unavailable":
    case "removed":
      return `${item.name}: no longer available`;
    default:
      return `${item.name}: unavailable`;
  }
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { cart, loading, isEmpty, hasIssues, refresh } = useCart();

  const defaultName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
    : "";

  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [conflictInfo, setConflictInfo] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const submittingRef = useRef(false);
  const didMountRefreshRef = useRef(false);
  const orderPlacedRef = useRef(false);

  // Refresh cart on mount so checkout always has the latest stock and prices
  useEffect(() => {
    if (didMountRefreshRef.current) {
      return;
    }
    didMountRefreshRef.current = true;
    refresh().finally(() => {
      setInitialized(true);
    });
  }, [refresh]);

  // Redirect to /cart when cart is empty after initial load (unless a 409 conflict banner is active or an order was just placed)
  useEffect(() => {
    if (
      initialized &&
      !loading &&
      isEmpty &&
      !conflictInfo &&
      !orderPlacedRef.current
    ) {
      toast("Your cart is empty.", { id: "checkout-empty" });
      navigate("/cart", { replace: true });
    }
  }, [initialized, loading, isEmpty, conflictInfo, navigate]);

  const items = cart?.items || [];
  const summary = cart?.summary || {
    totalQuantity: 0,
    subtotal: 0,
    deliveryFee: 0,
    total: 0,
    hasIssues: false,
  };
  const issueItems = items.filter((item) => Boolean(item.issue));

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) {
      return;
    }

    if (!isAuthenticated) {
      toast.error("Please log in to place an order.");
      navigate("/login");
      return;
    }

    if (isEmpty || hasIssues) {
      return;
    }

    const nextErrors = {};
    const nameErr = validateName(name, "Full name");
    if (nameErr) nextErrors.name = nameErr;

    const phoneErr = validatePhone(phone);
    if (phoneErr) nextErrors.phone = phoneErr;

    const addressErr = validateAddress(address);
    if (addressErr) nextErrors.address = addressErr;

    if (notes.trim().length > MAX_NOTES_LENGTH) {
      nextErrors.notes = `Notes must be ${MAX_NOTES_LENGTH} characters or fewer`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      toast.error(Object.values(nextErrors)[0]);
      return;
    }

    setFieldErrors({});
    setConflictInfo(null);
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      };
      if (notes.trim()) {
        payload.notes = notes.trim();
      }

      const result = await createOrder(payload);
      orderPlacedRef.current = true;
      const orderId = result?.orderId || result?.order?.orderId;

      await refresh();

      if (orderId) {
        navigate(`/orders/${encodeURIComponent(orderId)}`, {
          state: { justPlaced: true },
          replace: true,
        });
      } else {
        toast.success("Order placed successfully!");
        navigate("/orders", { replace: true });
      }
    } catch (error) {
      const status = error?.response?.status;
      const serverFieldErrors = getFieldErrors(error);

      if (status === 409) {
        const nameByProductId = new Map(
          items.map((item) => [item.productId, item.name])
        );
        const lineReasons = Object.entries(serverFieldErrors)
          .filter(([field]) => field.startsWith("items."))
          .map(([field, msg]) => {
            const pid = field.slice("items.".length);
            const productName = nameByProductId.get(pid) || pid;
            return `${productName}: ${msg}`;
          });

        const heading =
          error?.response?.data?.message ||
          "Some items are no longer available in the requested quantity.";
        setConflictInfo({ heading, reasons: lineReasons });
        toast.error(heading);
        refresh();
      } else if (status === 429) {
        toast.error(
          "You have placed too many orders recently. Please wait a moment and try again."
        );
      } else {
        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors);
        }
        toast.error(getErrorMessage(error, "Error placing order."));
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (!initialized || loading) {
    return <Loader fullScreen={false} />;
  }

  if (isEmpty && !conflictInfo) {
    return null;
  }

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Checkout
          </h1>
          <Link
            to="/cart"
            className="text-sm font-medium text-purple-700 hover:text-purple-900 underline"
          >
            Edit cart
          </Link>
        </div>

        {/* 409 Stock Conflict Banner */}
        {conflictInfo && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-start gap-2.5 text-red-800">
              <FiAlertTriangle
                className="w-5 h-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold text-sm">{conflictInfo.heading}</p>
                {conflictInfo.reasons.length > 0 && (
                  <ul className="list-disc list-inside text-xs space-y-1">
                    {conflictInfo.reasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <Link
              to="/cart"
              className="inline-block rounded-lg bg-red-600 text-white px-4 py-2 text-xs font-semibold hover:bg-red-700 transition"
            >
              Review cart
            </Link>
          </div>
        )}

        {/* Cart Issues Banner */}
        {hasIssues && !conflictInfo && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-start gap-2.5 text-amber-900">
              <FiAlertTriangle
                className="w-5 h-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold text-sm">
                  Some items in your cart need attention before you can place
                  this order:
                </p>
                <ul className="list-disc list-inside text-xs space-y-1">
                  {issueItems.map((item) => (
                    <li key={item.productId}>{formatIssueLabel(item)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <Link
              to="/cart"
              className="inline-block rounded-lg bg-amber-800 text-white px-4 py-2 text-xs font-semibold hover:bg-amber-900 transition"
            >
              Fix in cart
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left: Read-Only Order Items */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-md p-6 space-y-4 min-w-0">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <h2 className="text-lg font-bold text-gray-900">
                Order Items ({summary.totalQuantity})
              </h2>
              <Link
                to="/cart"
                className="text-xs font-medium text-purple-700 hover:underline"
              >
                Edit cart
              </Link>
            </div>

            <div className="divide-y divide-gray-200">
              {items.map((item) => {
                const lineTotal =
                  typeof item.lineTotal === "number"
                    ? item.lineTotal
                    : item.price * item.quantity;

                return (
                  <div
                    key={item.productId}
                    className={`py-3 flex items-center gap-4 ${
                      item.issue ? "opacity-60" : ""
                    }`}
                  >
                    <img
                      src={item.image || "/default.jpg"}
                      alt={item.name}
                      className="w-16 h-16 rounded-xl object-cover bg-gray-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {formatPrice(item.price)} &times; {item.quantity}
                      </p>
                      {item.issue && (
                        <p className="text-xs text-red-600 font-medium mt-0.5">
                          {formatIssueLabel(item)}
                        </p>
                      )}
                    </div>
                    <p className="font-semibold text-sm text-gray-900 whitespace-nowrap">
                      {formatPrice(lineTotal)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Delivery Details Form & Order Summary */}
          <div className="space-y-6">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl shadow-md p-6 space-y-5"
              noValidate
            >
              <h2 className="text-xl font-bold text-gray-900">
                Delivery Details
              </h2>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {fieldErrors.name && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Phone Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {fieldErrors.phone && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Delivery Address
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={3}
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter your delivery address"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {fieldErrors.address && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldErrors.address}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="checkout-notes"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Delivery Notes{" "}
                      <span className="text-gray-400 font-normal">
                        (optional)
                      </span>
                    </label>
                    <span className="text-xs text-gray-400">
                      {notes.length}/{MAX_NOTES_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    maxLength={MAX_NOTES_LENGTH}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gate code, landmarks, or preferred call time..."
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {fieldErrors.notes && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldErrors.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* TODO(Step 4): payment method selection */}

              <div className="border-t border-gray-200 pt-4 space-y-2.5">
                <h3 className="text-lg font-bold text-gray-900">
                  Order Summary
                </h3>
                <dl className="space-y-2 text-sm text-gray-700">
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
                  <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                    <dt>Total</dt>
                    <dd>{formatPrice(summary.total)}</dd>
                  </div>
                </dl>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isEmpty || hasIssues}
                className="w-full flex justify-center items-center bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold shadow-sm hover:bg-purple-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                {isSubmitting ? "Placing Order..." : "Order Now"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
