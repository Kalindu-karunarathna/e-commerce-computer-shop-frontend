import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link, useLocation, useNavigate } from "react-router-dom";
import UploadFile from "../../utils/mediaUpload";
import { update as updateProductApi } from "../../api/products";
import { list as listCategories } from "../../api/categories";
import { list as listBrands } from "../../api/brands";
import { getErrorMessage } from "../../api/errors";
import { useAuth } from "../../context/AuthContext";
import SpecsEditor, { sanitizeSpecs } from "../../components/admin/SpecsEditor";

export default function AdminUpdateProduct() {
  const location = useLocation();
  const initialProduct = location.state;
  const [productId] = useState(initialProduct?.productId || "");
  const [name, setName] = useState(initialProduct?.name || "");
  const [altNames, setAltNames] = useState(
    Array.isArray(initialProduct?.altNames)
      ? initialProduct.altNames.join(",")
      : ""
  );
  const [description, setDescription] = useState(
    initialProduct?.description || ""
  );
  const [price, setPrice] = useState(String(initialProduct?.price ?? 0));
  const [labelPrice, setLabelPrice] = useState(
    String(initialProduct?.labelPrice ?? 0)
  );
  const [images, setImages] = useState([]);
  const [category, setCategory] = useState(initialProduct?.category || "");
  const [brand, setBrand] = useState(initialProduct?.brand || "");
  const [model, setModel] = useState(initialProduct?.model || "");
  const [stock, setStock] = useState(String(initialProduct?.stock ?? 0));
  const [isAvailable, setIsAvailable] = useState(
    initialProduct?.isAvailable ?? false
  );
  const [specs, setSpecs] = useState(
    Array.isArray(initialProduct?.specs)
      ? initialProduct.specs.map((s) => ({
          key: s?.key || "",
          value: s?.value || "",
        }))
      : []
  );
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [fieldErrors, setFieldErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  useEffect(() => {
    if (!initialProduct) {
      navigate("/admin/products", { replace: true });
    }
  }, [initialProduct, navigate]);

  useEffect(() => {
    if (!initialProduct) return;
    const controller = new AbortController();
    Promise.allSettled([
      listCategories({ signal: controller.signal }),
      listBrands({ signal: controller.signal }),
    ]).then(([catRes, brandRes]) => {
      if (controller.signal.aborted) return;
      if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (brandRes.status === "fulfilled" && Array.isArray(brandRes.value)) {
        setBrands(brandRes.value);
      }
    });
    return () => controller.abort();
  }, [initialProduct]);

  if (!initialProduct) {
    return null;
  }

  const hasCurrentCategory =
    !initialProduct.category ||
    categories.some(
      (c) => c.name.toLowerCase() === initialProduct.category.toLowerCase()
    );
  const hasCurrentBrand =
    !initialProduct.brand ||
    brands.some(
      (b) => b.name.toLowerCase() === initialProduct.brand.toLowerCase()
    );

  async function updateProduct(e) {
    e.preventDefault();
    setFieldErrors([]);

    if (!isAdmin) {
      toast.error("You must be logged in as admin to update products!");
      navigate("/login");
      return;
    }

    if (
      !productId.trim() ||
      !name.trim() ||
      !description.trim() ||
      price === "" ||
      !category ||
      !brand ||
      !model.trim()
    ) {
      toast.error("Please fill all required fields!");
      return;
    }

    const numericPrice = Number(price);
    const numericLabelPrice = Number(labelPrice || 0);
    const numericStock = Number(stock);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error("Price must be a number of 0 or greater.");
      return;
    }
    if (!Number.isFinite(numericLabelPrice) || numericLabelPrice < 0) {
      toast.error("Labelled price must be a number of 0 or greater.");
      return;
    }
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      toast.error("Stock must be an integer of 0 or greater.");
      return;
    }
    if (numericLabelPrice > 0 && numericLabelPrice < numericPrice) {
      toast("Note: labelled price is lower than the selling price.");
    }

    const { specs: cleanedSpecs, error: specsError } = sanitizeSpecs(specs);
    if (specsError) {
      toast.error(specsError);
      return;
    }

    setLoading(true);

    try {
      let imageFiles = await Promise.all(
        images.map((file) => UploadFile(file))
      );

      if (!imageFiles || imageFiles.length === 0) {
        imageFiles = initialProduct.images;
      }

      const altNamesInArray = altNames
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item !== "");

      await updateProductApi(productId, {
        productId,
        name: name.trim(),
        altNames: altNamesInArray,
        description: description.trim(),
        price: numericPrice,
        labelPrice: numericLabelPrice,
        images: imageFiles,
        category,
        brand,
        model: model.trim(),
        stock: numericStock,
        isAvailable,
        specs: cleanedSpecs,
      });

      toast.success("Product updated successfully!");
      navigate("/admin/products");
    } catch (err) {
      const errors = err?.response?.data?.errors;
      if (Array.isArray(errors)) {
        setFieldErrors(errors);
      }
      toast.error(
        getErrorMessage(err, "Error in updating product. Please try again!")
      );
    } finally {
      setLoading(false);
    }
  }

  const getFieldError = (fieldName) =>
    fieldErrors.find((err) => err?.field === fieldName)?.message || "";

  return (
    <div className="w-full min-h-screen flex justify-center items-start p-4 sm:p-8">
      <form
        className="bg-white p-6 sm:p-10 rounded-lg w-full max-w-4xl shadow-md"
        onSubmit={updateProduct}
      >
        <div className="space-y-8">
          <h2 className="text-2xl font-bold text-gray-800">Update Product</h2>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Product ID */}
            <div>
              <label
                htmlFor="update-product-id"
                className="block text-sm font-medium text-gray-700"
              >
                Product ID
              </label>
              <input
                id="update-product-id"
                disabled
                type="text"
                value={productId}
                className="mt-2 w-full rounded-xl border border-gray-300 bg-gray-100 px-4 py-2 outline-none"
              />
            </div>

            {/* Product Name */}
            <div>
              <label
                htmlFor="update-product-name"
                className="block text-sm font-medium text-gray-700"
              >
                Product Name
              </label>
              <input
                id="update-product-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Alternative Names */}
            <div className="sm:col-span-2">
              <label
                htmlFor="update-alt-names"
                className="block text-sm font-medium text-gray-700"
              >
                Alternative Names
              </label>
              <input
                id="update-alt-names"
                type="text"
                placeholder="Separate with commas"
                value={altNames}
                onChange={(e) => setAltNames(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label
                htmlFor="update-description"
                className="block text-sm font-medium text-gray-700"
              >
                Description
              </label>
              <textarea
                id="update-description"
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Price */}
            <div>
              <label
                htmlFor="update-price"
                className="block text-sm font-medium text-gray-700"
              >
                Price
              </label>
              <input
                id="update-price"
                type="number"
                min="0"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Labelled Price */}
            <div>
              <label
                htmlFor="update-label-price"
                className="block text-sm font-medium text-gray-700"
              >
                Labelled Price
              </label>
              <input
                id="update-label-price"
                type="number"
                min="0"
                step="any"
                value={labelPrice}
                onChange={(e) => setLabelPrice(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Images */}
            <div className="sm:col-span-2">
              <label
                htmlFor="update-images"
                className="block text-sm font-medium text-gray-700"
              >
                Replace Product Images (optional)
              </label>
              <input
                id="update-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => setImages(Array.from(e.target.files || []))}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="update-category"
                className="block text-sm font-medium text-gray-700"
              >
                Category
              </label>
              <select
                id="update-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              >
                <option value="">Select Category</option>
                {!hasCurrentCategory && (
                  <option value={initialProduct.category}>
                    {initialProduct.category} (inactive)
                  </option>
                )}
                {categories.map((cat) => (
                  <option key={cat._id || cat.slug} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {getFieldError("category") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError("category")}
                </p>
              )}
            </div>

            {/* Brand */}
            <div>
              <label
                htmlFor="update-brand"
                className="block text-sm font-medium text-gray-700"
              >
                Brand
              </label>
              <select
                id="update-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              >
                <option value="">Select Brand</option>
                {!hasCurrentBrand && (
                  <option value={initialProduct.brand}>
                    {initialProduct.brand} (inactive)
                  </option>
                )}
                {brands.map((b) => (
                  <option key={b._id || b.slug} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              {getFieldError("brand") && (
                <p className="mt-1 text-xs text-red-600">
                  {getFieldError("brand")}
                </p>
              )}
            </div>

            {/* Model */}
            <div>
              <label
                htmlFor="update-model"
                className="block text-sm font-medium text-gray-700"
              >
                Model
              </label>
              <input
                id="update-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Stock */}
            <div>
              <label
                htmlFor="update-stock"
                className="block text-sm font-medium text-gray-700"
              >
                Stock
              </label>
              <input
                id="update-stock"
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              />
            </div>

            {/* Availability */}
            <div>
              <label
                htmlFor="update-availability"
                className="block text-sm font-medium text-gray-700"
              >
                Availability
              </label>
              <select
                id="update-availability"
                value={isAvailable ? "true" : "false"}
                onChange={(e) => setIsAvailable(e.target.value === "true")}
                className="mt-2 w-full rounded-xl border border-gray-300 px-4 py-2 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
              >
                <option value="true">Available</option>
                <option value="false">Unavailable</option>
              </select>
            </div>

            {/* Specs Editor */}
            <SpecsEditor
              specs={specs}
              onChange={setSpecs}
              fieldErrors={fieldErrors}
            />
          </div>

          {/* Save Button */}
          <div className="flex justify-end gap-4 pt-6">
            <Link
              to="/admin/products"
              className="bg-red-600 text-white font-semibold px-6 py-2 rounded-xl shadow-md hover:bg-red-700 transition duration-200 flex items-center justify-center"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className={`rounded-xl px-8 py-3 text-white font-semibold shadow-md transition duration-200 cursor-pointer ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg"
              }`}
            >
              {loading ? "Saving..." : "Update Product"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
