import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { HiPlus } from "react-icons/hi";
import { LuBadgeCheck } from "react-icons/lu";
import {
  create as createBrand,
  manage as manageBrands,
  remove as removeBrand,
  update as updateBrand,
} from "../../api/brands";
import { getErrorMessage } from "../../api/errors";
import { validateOptionalUrl } from "../../utils/validators";
import Loader from "../../components/loader";

const EMPTY_FORM = {
  name: "",
  logo: "",
  isActive: true,
};

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    manageBrands({ signal: controller.signal })
      .then((data) => {
        setBrands(Array.isArray(data) ? data : []);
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
        const message = getErrorMessage(err, "Failed to load brands");
        toast.error(message);
        setError(message);
        setLoaded(true);
      });

    return () => controller.abort();
  }, [reloadTick]);

  const reload = () => {
    setError("");
    setReloadTick((t) => t + 1);
  };

  const openCreateModal = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (brand) => {
    setEditing(brand);
    setForm({
      name: brand.name || "",
      logo: brand.logo || "",
      isActive: Boolean(brand.isActive),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const trimmedName = form.name.trim();
    if (!trimmedName || trimmedName.length > 60) {
      setFormError("Brand name must be between 1 and 60 characters.");
      return;
    }

    const urlError = validateOptionalUrl(form.logo, "Logo URL");
    if (urlError) {
      setFormError(urlError);
      return;
    }

    const payload = {
      name: trimmedName,
      logo: form.logo.trim(),
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (editing) {
        const renamed =
          editing.name.toLowerCase() !== trimmedName.toLowerCase();
        await updateBrand(editing._id, payload);
        toast.success(
          renamed
            ? "Brand renamed. Products with this brand were updated."
            : "Brand updated successfully."
        );
      } else {
        await createBrand(payload);
        toast.success("Brand created successfully.");
      }
      setModalOpen(false);
      reload();
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to save brand");
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (brand) => {
    try {
      await updateBrand(brand._id, { isActive: !brand.isActive });
      toast.success(brand.isActive ? "Brand deactivated." : "Brand activated.");
      setBrands((prev) =>
        prev.map((b) =>
          b._id === brand._id ? { ...b, isActive: !brand.isActive } : b
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update brand status"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await removeBrand(deleteTarget._id);
      toast.success(`Brand "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      const msg = getErrorMessage(err, "Failed to delete brand");
      setDeleteError(msg);
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center gap-4">
            <h2 className="text-2xl font-bold text-gray-800 my-2">Brands</h2>
            <button
              type="button"
              onClick={openCreateModal}
              aria-label="Add brand"
              title="Add brand"
              className="rounded-full border-4 border-accent text-accent duration-300 hover:bg-accent hover:text-white cursor-pointer text-4xl shrink-0"
            >
              <HiPlus aria-hidden="true" />
            </button>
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
                    <th className="px-4 py-3.5">Logo</th>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Slug</th>
                    <th className="px-4 py-3.5">Products</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-200">
                  {brands.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        No brands yet
                      </td>
                    </tr>
                  ) : (
                    brands.map((brand) => {
                      const isProtected =
                        typeof brand.name === "string" &&
                        brand.name.toLowerCase() === "generic";

                      return (
                        <tr
                          key={brand._id || brand.slug}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="px-4 py-3">
                            {brand.logo ? (
                              <img
                                src={brand.logo}
                                alt={brand.name}
                                className="w-9 h-9 rounded-lg object-contain bg-gray-100 p-1"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                                <LuBadgeCheck
                                  className="w-5 h-5"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {brand.name}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-600">
                            {brand.slug}
                          </td>
                          <td className="px-4 py-3">
                            {brand.productCount ?? 0}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                brand.isActive
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-200 text-gray-700"
                              }`}
                            >
                              {brand.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(brand)}
                                className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(brand)}
                                className={`px-3 py-1 text-xs font-medium rounded-lg transition cursor-pointer ${
                                  brand.isActive
                                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                                    : "bg-green-100 text-green-800 hover:bg-green-200"
                                }`}
                              >
                                {brand.isActive ? "Deactivate" : "Activate"}
                              </button>
                              <button
                                type="button"
                                disabled={isProtected}
                                title={
                                  isProtected
                                    ? 'The "Generic" brand cannot be deleted'
                                    : `Delete ${brand.name}`
                                }
                                onClick={() => {
                                  setDeleteError("");
                                  setDeleteTarget(brand);
                                }}
                                className="px-3 py-1 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit brand" : "Add brand"}
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-xl font-bold text-gray-900">
              {editing ? "Edit Brand" : "Add Brand"}
            </h3>

            {formError && (
              <p
                role="alert"
                className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
              >
                {formError}
              </p>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label
                  htmlFor="brand-name"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Name
                </label>
                <input
                  id="brand-name"
                  type="text"
                  maxLength={60}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-logo"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Logo URL (optional)
                </label>
                <input
                  id="brand-logo"
                  type="url"
                  value={form.logo}
                  onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  placeholder="https://example.com/logo.png"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                {form.logo.trim() &&
                  !validateOptionalUrl(form.logo, "Logo URL") && (
                    <img
                      src={form.logo.trim()}
                      alt="Brand logo preview"
                      className="mt-2 w-16 h-16 rounded-lg object-contain border border-gray-200 p-1"
                    />
                  )}
              </div>

              <label
                htmlFor="brand-active"
                className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
              >
                <input
                  id="brand-active"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                />
                <span>Active</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm rounded-lg bg-purple-600 text-white font-medium hover:bg-purple-700 transition cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Delete brand ${deleteTarget.name}`}
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4">
            <h3 className="text-xl font-semibold text-gray-900">
              Delete Brand &ldquo;{deleteTarget.name}&rdquo;?
            </h3>
            <p className="text-sm text-gray-600">
              This action cannot be undone. Brands currently assigned to
              products cannot be deleted.
            </p>
            {deleteError && (
              <p
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
              >
                {deleteError}
              </p>
            )}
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
