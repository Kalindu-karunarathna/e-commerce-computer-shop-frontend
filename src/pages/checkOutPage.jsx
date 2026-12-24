import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FiAlertTriangle, FiCreditCard, FiInfo, FiTruck } from "react-icons/fi";
import { create as createOrder } from "../api/orders";
import { getMethods as getPaymentMethods } from "../api/payments";
import { getErrorMessage, getFieldErrors } from "../api/errors";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Loader from "../components/loader";
import { formatPrice } from "../utils/format";
import {
  validateAddress,
  validateCity,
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
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);
  const [payhereConfig, setPayhereConfig] = useState({
    enabled: false,
    sandbox: false,
    label: "Card / online payment (PayHere)",
  });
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

  // Load available payment methods on mount (abortable)
  useEffect(() => {
    const controller = new AbortController();
    getPaymentMethods({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const methods = Array.isArray(data?.methods) ? data.methods : [];
        const ph = methods.find((m) => m.id === "payhere");
        setPayhereConfig({
          enabled: Boolean(ph?.enabled),
          sandbox: Boolean(ph?.sandbox),
          label: ph?.label || "Card / online payment (PayHere)",
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setPayhereConfig({
          enabled: false,
          sandbox: false,
          label: "Card / online payment (PayHere)",
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPaymentMethodsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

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

    const cityErr = validateCity(city);
    if (cityErr) nextErrors.city = cityErr;

    if (notes.trim().length > MAX_NOTES_LENGTH) {
      nextErrors.notes = `Notes must be ${MAX_NOTES_LENGTH} characters or fewer`;
    }

    if (paymentMethod === "payhere" && !payhereConfig.enabled) {
      nextErrors.paymentMethod = "Online payment is currently unavailable.";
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
        city: city.trim(),
        paymentMethod,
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
          state: {
            justPlaced: true,
            startPayment: paymentMethod === "payhere",
          },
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
          if (serverFieldErrors.paymentMethod) {
            setPaymentMethod("cod");
            setPayhereConfig((prev) => ({ ...prev, enabled: false }));
          }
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
                  <label
                    htmlFor="checkout-city"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    City
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Colombo, Kandy, Galle"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  {fieldErrors.city && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldErrors.city}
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

              <fieldset className="border-t border-gray-200 pt-4 space-y-3">
                <legend className="text-lg font-bold text-gray-900">
                  Payment Method
                </legend>

                <div className="space-y-2.5">
                  <label
                    htmlFor="payment-method-cod"
                    className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition focus-within:ring-2 focus-within:ring-purple-500 ${
                      paymentMethod === "cod"
                        ? "border-purple-600 bg-purple-50/50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      id="payment-method-cod"
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => {
                        setPaymentMethod("cod");
                        setFieldErrors((prev) => {
                          if (!prev.paymentMethod) return prev;
                          const next = { ...prev };
                          delete next.paymentMethod;
                          return next;
                        });
                      }}
                      className="mt-1 h-4 w-4 accent-purple-600 focus:outline-none"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                        <FiTruck
                          className="w-4 h-4 text-purple-600 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Cash on Delivery</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Pay with cash when your order arrives
                      </p>
                    </div>
                  </label>

                  {paymentMethodsLoading ? (
                    <div
                      aria-busy="true"
                      aria-label="Loading online payment option"
                      className="rounded-xl border border-gray-200 p-3.5 animate-pulse space-y-2"
                    >
                      <div className="h-4 w-44 bg-gray-200 rounded" />
                      <div className="h-3 w-56 bg-gray-100 rounded" />
                    </div>
                  ) : (
                    <label
                      htmlFor="payment-method-payhere"
                      className={`flex items-start gap-3 rounded-xl border p-3.5 transition focus-within:ring-2 focus-within:ring-purple-500 ${
                        !payhereConfig.enabled
                          ? "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed"
                          : paymentMethod === "payhere"
                          ? "border-purple-600 bg-purple-50/50 cursor-pointer"
                          : "border-gray-200 hover:border-gray-300 cursor-pointer"
                      }`}
                    >
                      <input
                        id="payment-method-payhere"
                        type="radio"
                        name="paymentMethod"
                        value="payhere"
                        disabled={!payhereConfig.enabled}
                        checked={paymentMethod === "payhere"}
                        onChange={() => {
                          if (!payhereConfig.enabled) return;
                          setPaymentMethod("payhere");
                          setFieldErrors((prev) => {
                            if (!prev.paymentMethod) return prev;
                            const next = { ...prev };
                            delete next.paymentMethod;
                            return next;
                          });
                        }}
                        className="mt-1 h-4 w-4 accent-purple-600 focus:outline-none disabled:cursor-not-allowed"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900">
                          <FiCreditCard
                            className="w-4 h-4 text-purple-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{payhereConfig.label}</span>
                          {!payhereConfig.enabled && (
                            <span className="text-xs font-medium text-gray-500">
                              (Currently unavailable)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {payhereConfig.enabled
                            ? "You will be redirected to PayHere to pay securely"
                            : "Currently unavailable"}
                        </p>
                      </div>
                    </label>
                  )}
                </div>

                {payhereConfig.sandbox &&
                  payhereConfig.enabled &&
                  paymentMethod === "payhere" && (
                    <div
                      role="note"
                      className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1"
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        <FiInfo className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Test mode – no real money is charged</span>
                      </div>
                      <p>
                        Use Visa{" "}
                        <span className="font-mono font-semibold">
                          4916217501611292
                        </span>{" "}
                        with any name, CVV and future expiry.
                      </p>
                    </div>
                  )}

                {fieldErrors.paymentMethod && (
                  <p role="alert" className="text-xs text-red-600">
                    {fieldErrors.paymentMethod}
                  </p>
                )}
              </fieldset>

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
                {isSubmitting
                  ? "Placing order…"
                  : paymentMethod === "payhere"
                  ? "Place order & pay"
                  : "Place order"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
