import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FiAlertTriangle, FiInfo, FiX } from "react-icons/fi";
import { get as getOrder, updatePayment, updateStatus } from "../api/orders";
import { getErrorMessage } from "../api/errors";
import {
  getAllowedNextStatuses,
  getOrderStatusBadgeClass,
  getOrderStatusMeta,
} from "../constants/orderStatus";
import {
  PAYMENT_LOG_LABELS,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
} from "../constants/payment";
import { formatPrice } from "../utils/format";
import StatusTimeline from "./orders/StatusTimeline";

const MAX_NOTES_LENGTH = 500;
const MIN_PAYMENT_NOTE_LENGTH = 3;
const MAX_PAYMENT_NOTE_LENGTH = 300;
const FULFILLMENT_STATUSES = new Set(["processing", "shipped", "delivered"]);

function formatDateTime(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export default function OrdersInfo({ order: initialOrder, onUpdated }) {
  const [open, setOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(initialOrder);
  const [notes, setNotes] = useState(initialOrder.notes || "");
  const [status, setStatus] = useState(initialOrder.status);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [saving, setSaving] = useState(false);

  // Manual payment action dialog state: null | "paid" | "refunded"
  const [paymentAction, setPaymentAction] = useState(null);
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentNoteError, setPaymentNoteError] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  const triggerBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const paymentNoteRef = useRef(null);

  const order = open ? currentOrder : initialOrder;

  const openModal = () => {
    setCurrentOrder(initialOrder);
    setNotes(initialOrder.notes || "");
    setStatus(initialOrder.status);
    setConfirmCancel(false);
    setPaymentAction(null);
    setPaymentNote("");
    setPaymentNoteError("");
    setOpen(true);
  };

  const closeModal = () => {
    if (saving || savingPayment) return;
    setOpen(false);
    setConfirmCancel(false);
    setPaymentAction(null);
    setPaymentNote("");
    setPaymentNoteError("");
    triggerBtnRef.current?.focus();
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (paymentAction && !savingPayment) {
          setPaymentAction(null);
          setPaymentNote("");
          setPaymentNoteError("");
          return;
        }
        if (!saving && !savingPayment) {
          setOpen(false);
          setConfirmCancel(false);
          triggerBtnRef.current?.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, saving, savingPayment, paymentAction]);

  useEffect(() => {
    if (paymentAction) {
      paymentNoteRef.current?.focus();
    }
  }, [paymentAction]);

  const normalizedMethod = (order.paymentMethod || "cod").toLowerCase();
  const normalizedPayStatus = (order.paymentStatus || "unpaid").toLowerCase();
  const paymentMeta = getPaymentStatusMeta(order);
  const paymentMethodLabel = getPaymentMethodLabel(order.paymentMethod);

  const isUnpaidPayHere =
    normalizedMethod === "payhere" && normalizedPayStatus !== "paid";

  const rawAllowedNext = getAllowedNextStatuses(order.status);
  const allowedNext = isUnpaidPayHere
    ? rawAllowedNext.filter((st) => !FULFILLMENT_STATUSES.has(st))
    : rawAllowedNext;

  const isFinalStatus = rawAllowedNext.length === 0;
  const selectableStatuses = [order.status, ...allowedNext];
  const isChangingToCancelled =
    status === "cancelled" && order.status !== "cancelled";
  const isCodMovingToDelivered =
    normalizedMethod === "cod" &&
    status === "delivered" &&
    order.status !== "delivered";

  const hasChanges =
    status !== order.status || (notes || "") !== (order.notes || "");

  const hasBreakdown =
    typeof order.subtotal === "number" && typeof order.deliveryFee === "number";

  const canMarkPaid =
    (normalizedPayStatus === "unpaid" || normalizedPayStatus === "failed") &&
    (order.status || "").toLowerCase() !== "cancelled";
  const canMarkRefunded = normalizedPayStatus === "refund_due";

  const paymentLogEntries = Array.isArray(order.paymentLog)
    ? [...order.paymentLog].sort((a, b) => {
        const ta = a?.at ? new Date(a.at).getTime() : 0;
        const tb = b?.at ? new Date(b.at).getTime() : 0;
        return tb - ta;
      })
    : [];

  const reloadFreshOrder = async () => {
    try {
      const fresh = await getOrder(order.orderId);
      if (fresh && fresh.orderId) {
        setCurrentOrder(fresh);
        setStatus(fresh.status);
        setNotes(fresh.notes || "");
        setConfirmCancel(false);
        onUpdated?.(fresh);
      }
    } catch {
      // Ignore reload error
    }
  };

  const handleSave = async () => {
    if (saving || isFinalStatus || !hasChanges) {
      return;
    }

    if (isChangingToCancelled && !confirmCancel) {
      setConfirmCancel(true);
      return;
    }

    setSaving(true);
    try {
      const res = await updateStatus(order.orderId, {
        status,
        notes: notes.trim(),
      });
      const updated = res?.order || {
        ...order,
        status,
        notes: notes.trim(),
      };
      setCurrentOrder(updated);
      setStatus(updated.status);
      setNotes(updated.notes || "");
      setConfirmCancel(false);
      toast.success(res?.message || "Order updated successfully!");
      onUpdated?.(updated);
      setOpen(false);
      triggerBtnRef.current?.focus();
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Failed to update order. Please try again!")
      );
      if (err?.response?.status === 409) {
        await reloadFreshOrder();
      }
    } finally {
      setSaving(false);
    }
  };

  const openPaymentAction = (targetStatus) => {
    setPaymentAction(targetStatus);
    setPaymentNote("");
    setPaymentNoteError("");
  };

  const handleConfirmPaymentAction = async (e) => {
    e.preventDefault();
    if (!paymentAction || savingPayment) return;

    const trimmed = paymentNote.trim();
    if (trimmed.length < MIN_PAYMENT_NOTE_LENGTH) {
      setPaymentNoteError(
        `Please enter a note of at least ${MIN_PAYMENT_NOTE_LENGTH} characters.`
      );
      return;
    }
    if (trimmed.length > MAX_PAYMENT_NOTE_LENGTH) {
      setPaymentNoteError(
        `Note must be ${MAX_PAYMENT_NOTE_LENGTH} characters or fewer.`
      );
      return;
    }

    setPaymentNoteError("");
    setSavingPayment(true);
    try {
      const res = await updatePayment(order.orderId, {
        paymentStatus: paymentAction,
        note: trimmed,
      });
      const updated = res?.order || {
        ...order,
        paymentStatus: paymentAction,
      };
      setCurrentOrder(updated);
      setStatus(updated.status);
      setNotes(updated.notes || "");
      setPaymentAction(null);
      setPaymentNote("");
      toast.success(res?.message || "Payment updated successfully!");
      onUpdated?.(updated);
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to update payment status.");
      toast.error(msg);
      if (err?.response?.status === 409) {
        setPaymentAction(null);
        await reloadFreshOrder();
      }
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <>
      <button
        ref={triggerBtnRef}
        type="button"
        onClick={openModal}
        className="px-3.5 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 active:bg-blue-800 transition shadow-xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        View Info
      </button>

      {open && (
        <div
          className="fixed inset-0 bg-black/50 flex justify-center items-start p-3 sm:p-6 overflow-y-auto z-50"
          role="dialog"
          aria-modal="true"
          aria-label={`Order details for ${order.orderId}`}
        >
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-4 sm:p-6 space-y-6 my-auto min-w-0">
            {/* Header */}
            <div className="flex justify-between items-center gap-3 border-b border-gray-200 pb-4">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Order Details
                </h2>
                <p className="text-xs font-mono text-gray-500 mt-0.5">
                  {order.orderId}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label="Close order details"
                className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-gray-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 shrink-0"
              >
                <FiX className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Status Timeline */}
            <div className="bg-gray-50 rounded-xl p-4">
              <StatusTimeline order={order} viewer="admin" />
            </div>

            {/* Summary & Controls */}
            <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <p className="break-words">
                <strong>Order ID:</strong>{" "}
                <span className="font-mono">{order.orderId}</span>
              </p>

              <div>
                <label
                  htmlFor={`admin-order-status-${order.orderId}`}
                  className="block text-xs font-semibold text-gray-700 mb-1"
                >
                  Status
                </label>
                <select
                  id={`admin-order-status-${order.orderId}`}
                  value={status}
                  disabled={isFinalStatus || saving}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setConfirmCancel(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 border border-gray-200 disabled:opacity-70 disabled:cursor-not-allowed ${getOrderStatusBadgeClass(status)}`}
                >
                  {selectableStatuses.map((st) => {
                    const meta = getOrderStatusMeta(st);
                    return (
                      <option
                        key={st}
                        value={st}
                        className="bg-white text-gray-900"
                      >
                        {meta.label}
                      </option>
                    );
                  })}
                </select>
                {isFinalStatus && (
                  <p className="text-xs text-gray-500 mt-1">
                    This status is final and cannot be changed.
                  </p>
                )}
                {!isFinalStatus && isUnpaidPayHere && (
                  <p className="text-xs text-amber-800 font-medium mt-1">
                    Waiting for online payment
                  </p>
                )}
                {isCodMovingToDelivered && (
                  <p className="text-xs text-green-800 font-medium mt-1 flex items-center gap-1">
                    <FiInfo className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Cash collected on delivery will be recorded automatically.
                    </span>
                  </p>
                )}
              </div>

              <p className="break-words">
                <strong>Name:</strong> {order.name}
              </p>
              <p className="break-all">
                <strong>Email:</strong> {order.email}
              </p>
              <p>
                <strong>Phone:</strong> {order.phone || "-"}
              </p>
              <p>
                <strong>Date:</strong> {formatDateTime(order.date)}
              </p>
              <p className="sm:col-span-2 break-words">
                <strong>Delivery Address:</strong> {order.address}
              </p>
              {order.city && order.city.trim() !== "" && (
                <p className="sm:col-span-2">
                  <strong>City:</strong> {order.city}
                </p>
              )}

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor={`admin-order-notes-${order.orderId}`}
                    className="block text-xs font-semibold text-gray-700"
                  >
                    Notes
                  </label>
                  <span className="text-xs text-gray-400">
                    {notes.length}/{MAX_NOTES_LENGTH}
                  </span>
                </div>
                <textarea
                  id={`admin-order-notes-${order.orderId}`}
                  value={notes}
                  disabled={isFinalStatus || saving}
                  maxLength={MAX_NOTES_LENGTH}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter notes for this order..."
                  className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none disabled:bg-gray-100"
                  rows={3}
                />
              </div>
            </div>

            {/* Payment Section */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">Payment</h3>
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${paymentMeta.badgeClass}`}
                  >
                    {paymentMeta.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canMarkPaid && (
                    <button
                      type="button"
                      disabled={saving || savingPayment}
                      onClick={() => openPaymentAction("paid")}
                      className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition cursor-pointer disabled:opacity-50"
                    >
                      Mark as paid
                    </button>
                  )}
                  {canMarkRefunded && (
                    <button
                      type="button"
                      disabled={saving || savingPayment}
                      onClick={() => openPaymentAction("refunded")}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition cursor-pointer disabled:opacity-50"
                    >
                      Mark as refunded
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <p>
                  <strong>Method:</strong> {paymentMethodLabel}
                </p>
                {order.paymentChannel && (
                  <p>
                    <strong>Channel:</strong> {order.paymentChannel}
                  </p>
                )}
                {order.paidAt && (
                  <p>
                    <strong>Paid at:</strong> {formatDateTime(order.paidAt)}
                  </p>
                )}
                {order.paymentExpiresAt && (
                  <p>
                    <strong>Payment window ends:</strong>{" "}
                    {formatDateTime(order.paymentExpiresAt)}
                  </p>
                )}
                {order.paymentReference && (
                  <p className="sm:col-span-2 break-all">
                    <strong>Reference:</strong>{" "}
                    <span className="font-mono select-all bg-white border border-gray-200 rounded px-1.5 py-0.5">
                      {order.paymentReference}
                    </span>
                  </p>
                )}
              </div>

              {/* Manual Payment Action Form */}
              {paymentAction && (
                <form
                  onSubmit={handleConfirmPaymentAction}
                  className="rounded-xl border border-purple-200 bg-white p-4 space-y-3"
                >
                  <p className="text-sm font-semibold text-gray-900">
                    {paymentAction === "paid"
                      ? "Confirm: Mark payment as paid"
                      : "Confirm: Mark payment as refunded"}
                  </p>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor={`admin-payment-note-${order.orderId}`}
                        className="block text-xs font-medium text-gray-700"
                      >
                        Note (required, 3–300 chars)
                      </label>
                      <span className="text-xs text-gray-400">
                        {paymentNote.length}/{MAX_PAYMENT_NOTE_LENGTH}
                      </span>
                    </div>
                    <textarea
                      ref={paymentNoteRef}
                      id={`admin-payment-note-${order.orderId}`}
                      rows={2}
                      maxLength={MAX_PAYMENT_NOTE_LENGTH}
                      value={paymentNote}
                      onChange={(e) => {
                        setPaymentNote(e.target.value);
                        if (paymentNoteError) setPaymentNoteError("");
                      }}
                      placeholder={
                        paymentAction === "paid"
                          ? "e.g. Verified bank slip or PayHere merchant portal receipt..."
                          : "e.g. Refunded via PayHere merchant portal ref #..."
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    {paymentNoteError && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {paymentNoteError}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={savingPayment}
                      onClick={() => {
                        setPaymentAction(null);
                        setPaymentNote("");
                        setPaymentNoteError("");
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingPayment}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg text-white transition cursor-pointer disabled:opacity-50 ${
                        paymentAction === "paid"
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-amber-600 hover:bg-amber-700"
                      }`}
                    >
                      {savingPayment
                        ? "Saving…"
                        : paymentAction === "paid"
                          ? "Confirm mark as paid"
                          : "Confirm mark as refunded"}
                    </button>
                  </div>
                </form>
              )}

              {/* Payment Log */}
              {paymentLogEntries.length > 0 && (
                <div className="space-y-2 border-t border-gray-200 pt-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Payment log
                  </h4>
                  <ul className="space-y-1.5 text-xs">
                    {paymentLogEntries.map((entry, idx) => (
                      <li
                        key={`${entry.at || idx}-${entry.event || idx}-${idx}`}
                        className="rounded-lg bg-white border border-gray-200 px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-gray-900">
                            {PAYMENT_LOG_LABELS[entry.event] || entry.event}
                          </span>
                          {entry.by && (
                            <span className="text-gray-500">
                              {" "}
                              &middot; {entry.by}
                            </span>
                          )}
                          {entry.note && (
                            <p className="text-gray-600 break-words mt-0.5">
                              {entry.note}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">
                          {formatDateTime(entry.at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Cancel Warning */}
            {isChangingToCancelled && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5"
              >
                <FiAlertTriangle
                  className="w-5 h-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    Stock will be returned to the shop
                  </p>
                  <p className="text-xs mt-0.5">
                    Cancelling this order is permanent and restores the ordered
                    quantities back to product stock.
                    {normalizedPayStatus === "paid" &&
                      normalizedMethod === "payhere" &&
                      " Because this order was paid online, its payment status will change to Refund pending so a manual refund can be issued in PayHere."}
                  </p>
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
              {hasBreakdown && (
                <>
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal</span>
                    <span className="font-medium">
                      {formatPrice(order.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span>Delivery fee</span>
                    <span className="font-medium">
                      {formatPrice(order.deliveryFee)}
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>

            {/* Items Table */}
            <div>
              <h3 className="text-base font-bold mb-2 text-gray-900">
                Items ({order.items?.length || 0})
              </h3>
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
                    <tr>
                      <th className="p-2.5">Image</th>
                      <th className="p-2.5">Product</th>
                      <th className="p-2.5">Price</th>
                      <th className="p-2.5">Qty</th>
                      <th className="p-2.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(order.items || []).map((item, idx) => (
                      <tr key={item.productId || idx}>
                        <td className="p-2.5">
                          <img
                            src={item.image || "/default.jpg"}
                            alt={item.name}
                            className="w-10 h-10 object-cover rounded-lg bg-gray-100"
                          />
                        </td>
                        <td className="p-2.5 font-medium text-gray-800">
                          {item.name}
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          {formatPrice(item.price)}
                        </td>
                        <td className="p-2.5">{item.quantity}</td>
                        <td className="p-2.5 text-right font-semibold whitespace-nowrap">
                          {formatPrice(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-gray-200">
              <button
                type="button"
                disabled={saving || savingPayment}
                onClick={closeModal}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer disabled:opacity-50"
              >
                Close
              </button>

              {!isFinalStatus && (
                <button
                  type="button"
                  disabled={!hasChanges || saving || savingPayment}
                  onClick={handleSave}
                  className={`px-5 py-2 text-sm font-semibold rounded-lg text-white shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isChangingToCancelled && confirmCancel
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  {saving
                    ? "Saving..."
                    : isChangingToCancelled && confirmCancel
                      ? "Confirm Cancellation"
                      : "Save Changes"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
