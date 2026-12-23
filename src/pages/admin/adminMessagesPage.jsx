import { Fragment, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  list as listMessages,
  remove as removeMessage,
  setStatus as setMessageStatus,
} from "../../api/contact";
import { getErrorMessage } from "../../api/errors";
import Loader from "../../components/loader";
import Pagination from "../../components/catalog/Pagination";

const PAGE_LIMIT = 20;

const STATUS_BADGE = {
  new: "bg-purple-100 text-purple-800",
  read: "bg-blue-100 text-blue-800",
  resolved: "bg-green-100 text-green-800",
};

export default function AdminMessagesPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [messages, setMessages] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [counts, setCounts] = useState({ new: 0, read: 0, resolved: 0 });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    listMessages(
      { status: statusFilter, page, limit: PAGE_LIMIT },
      { signal: controller.signal }
    )
      .then((data) => {
        const items = Array.isArray(data?.items) ? data.items : [];
        setMessages(items);
        setTotalPages(typeof data?.totalPages === "number" ? data.totalPages : 0);
        if (data?.counts) {
          setCounts({
            new: data.counts.new ?? 0,
            read: data.counts.read ?? 0,
            resolved: data.counts.resolved ?? 0,
          });
        }
        setError("");
        setLoaded(true);
      })
      .catch((err) => {
        if (
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        const message = getErrorMessage(err, "Failed to load messages");
        toast.error(message);
        setError(message);
        setLoaded(true);
      });

    return () => controller.abort();
  }, [statusFilter, page, reloadTick]);

  const reload = () => {
    setError("");
    setReloadTick((t) => t + 1);
  };

  const handleStatusChange = async (msg, nextStatus, { silent = false } = {}) => {
    const prevStatus = msg.status;
    if (prevStatus === nextStatus) return;

    try {
      await setMessageStatus(msg._id, nextStatus);
      if (!silent) {
        toast.success(`Message marked as ${nextStatus}.`);
      }
      setMessages((prev) =>
        prev.map((m) => (m._id === msg._id ? { ...m, status: nextStatus } : m))
      );
      setCounts((prev) => ({
        ...prev,
        [prevStatus]: Math.max(0, (prev[prevStatus] ?? 0) - 1),
        [nextStatus]: (prev[nextStatus] ?? 0) + 1,
      }));
    } catch (err) {
      if (!silent) {
        toast.error(getErrorMessage(err, "Failed to update message status"));
      }
    }
  };

  const handleRowToggle = (msg) => {
    if (expandedId === msg._id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(msg._id);
    if (msg.status === "new") {
      handleStatusChange(msg, "read", { silent: true });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeMessage(deleteTarget._id);
      toast.success("Message deleted.");
      if (expandedId === deleteTarget._id) {
        setExpandedId(null);
      }
      setDeleteTarget(null);
      if (messages.length <= 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        reload();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete message"));
    } finally {
      setDeleting(false);
    }
  };

  const totalAll = counts.new + counts.read + counts.resolved;

  const tabs = [
    { value: "all", label: `All (${totalAll})` },
    { value: "new", label: `New (${counts.new})` },
    { value: "read", label: `Read (${counts.read})` },
    { value: "resolved", label: `Resolved (${counts.resolved})` },
  ];

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 my-2">Messages</h2>
          </div>

          {/* Status Tabs */}
          <div
            role="tablist"
            aria-label="Filter messages by status"
            className="px-6 pt-3 border-b border-gray-200 flex flex-wrap gap-2"
          >
            {tabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setPage(1);
                    setExpandedId(null);
                  }}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition cursor-pointer ${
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

          {/* Table */}
          <div className="overflow-x-auto">
            {!loaded ? (
              <Loader fullScreen={false} />
            ) : error ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-red-600 font-medium">{error}</p>
                <button
                  type="button"
                  onClick={reload}
                  className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Subject</th>
                    <th className="px-4 py-3.5">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {messages.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        No messages found
                      </td>
                    </tr>
                  ) : (
                    messages.map((msg) => {
                      const isExpanded = expandedId === msg._id;
                      return (
                        <Fragment key={msg._id}>
                          <tr
                            onClick={() => handleRowToggle(msg)}
                            className={`hover:bg-gray-50 transition cursor-pointer ${
                              msg.status === "new" ? "font-semibold" : ""
                            }`}
                          >
                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                              {msg.createdAt
                                ? new Date(msg.createdAt).toLocaleString()
                                : "-"}
                            </td>
                            <td className="px-4 py-3 text-gray-900">
                              {msg.name}
                            </td>
                            <td className="px-4 py-3 text-gray-700">
                              {msg.email}
                            </td>
                            <td className="px-4 py-3 text-gray-800">
                              {msg.subject || "(No subject)"}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                  STATUS_BADGE[msg.status] ||
                                  "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {msg.status}
                              </span>
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-gray-50">
                              <td colSpan={5} className="px-6 py-4 space-y-4">
                                <div className="bg-white rounded-xl border border-gray-200 p-4">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                                    Message
                                  </p>
                                  <p className="text-sm text-gray-800 whitespace-pre-line">
                                    {msg.message}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {msg.status !== "read" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStatusChange(msg, "read")
                                      }
                                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition cursor-pointer"
                                    >
                                      Mark read
                                    </button>
                                  )}
                                  {msg.status !== "resolved" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStatusChange(msg, "resolved")
                                      }
                                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition cursor-pointer"
                                    >
                                      Mark resolved
                                    </button>
                                  )}
                                  {msg.status !== "new" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStatusChange(msg, "new")
                                      }
                                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 transition cursor-pointer"
                                    >
                                      Reopen
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(msg)}
                                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer ml-auto"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {loaded && !error && totalPages > 1 && (
            <div className="px-6 pb-6">
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  setExpandedId(null);
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirm Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete message"
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-xl font-semibold text-gray-900">
              Delete Message?
            </h3>
            <p className="text-sm text-gray-600">
              Are you sure you want to permanently delete this message from{" "}
              <span className="font-medium">{deleteTarget.name}</span>?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
