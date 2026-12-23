import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { FiAlertTriangle, FiX } from "react-icons/fi";
import { get as getOrder, updateStatus } from "../api/orders";
import { getErrorMessage } from "../api/errors";
import {
  getAllowedNextStatuses,
  getOrderStatusBadgeClass,
  getOrderStatusMeta,
} from "../constants/orderStatus";
import { formatPrice } from "../utils/format";
import StatusTimeline from "./orders/StatusTimeline";

const MAX_NOTES_LENGTH = 500;

export default function OrdersInfo({ order: initialOrder, onUpdated }) {
  const [open, setOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(initialOrder);
  const [notes, setNotes] = useState(initialOrder.notes || "");
  const [status, setStatus] = useState(initialOrder.status);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [saving, setSaving] = useState(false);

  const triggerBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  const order = open ? currentOrder : initialOrder;

  const openModal = () => {
    setCurrentOrder(initialOrder);
    setNotes(initialOrder.notes || "");
    setStatus(initialOrder.status);
    setConfirmCancel(false);
    setOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setOpen(false);
    setConfirmCancel(false);
    triggerBtnRef.current?.focus();
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !saving) {
        setOpen(false);
        setConfirmCancel(false);
        triggerBtnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, saving]);

  const allowedNext = getAllowedNextStatuses(order.status);
  const isFinalStatus = allowedNext.length === 0;
  const selectableStatuses = [order.status, ...allowedNext];
  const isChangingToCancelled =
    status === "cancelled" && order.status !== "cancelled";

  const hasChanges =
    status !== order.status || (notes || "") !== (order.notes || "");

  const hasBreakdown =
    typeof order.subtotal === "number" && typeof order.deliveryFee === "number";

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
      }
    } finally {
      setSaving(false);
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
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-5 sm:p-6 space-y-6 my-auto">
            {/* Header */}
            <div className="flex justify-between items-center gap-3 border-b border-gray-200 pb-4">
              <div>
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
                className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-gray-100 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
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
              <p>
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
              </div>

              <p>
                <strong>Name:</strong> {order.name}
              </p>
              <p>
                <strong>Email:</strong> {order.email}
              </p>
              <p>
                <strong>Phone:</strong> {order.phone || "-"}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {order.date ? new Date(order.date).toLocaleString() : "-"}
              </p>
              <p className="sm:col-span-2">
                <strong>Delivery Address:</strong> {order.address}
              </p>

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
                disabled={saving}
                onClick={closeModal}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer disabled:opacity-50"
              >
                Close
              </button>

              {!isFinalStatus && (
                <button
                  type="button"
                  disabled={!hasChanges || saving}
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
