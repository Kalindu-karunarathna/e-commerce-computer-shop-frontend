import { Link } from "react-router-dom";
import { HiPlus } from "react-icons/hi";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { list as listProducts } from "../../api/products";
import { getErrorMessage } from "../../api/errors";
import Loader from "../../components/loader";
import ProductDeleteButton from "../../components/productDeleteButton";

export default function AdminProductPage() {
  const [products, setProducts] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loaded) {
      return;
    }

    const controller = new AbortController();

    listProducts({ signal: controller.signal })
      .then((data) => {
        setProducts(data);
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
        const message = getErrorMessage(err, "Failed to load products");
        toast.error(message);
        setError(message);
        setLoaded(true);
      });

    return () => {
      controller.abort();
    };
  }, [loaded]);

  const reloadProducts = () => {
    setError("");
    setLoaded(false);
  };

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 mt-6">
              Product Inventory
            </h2>
            <Link
              to="/admin/add-products"
              aria-label="Add product"
              title="Add product"
              className="rounded-full border-4 border-accent text-accent duration-300
                                hover:bg-accent hover:text-white cursor-pointer text-4xl"
            >
              <HiPlus />
            </Link>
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
                  onClick={reloadProducts}
                  className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Image</th>
                    <th className="px-6 py-4">Product Id</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Labelled Price</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Brand</th>
                    <th className="px-6 py-4">Model</th>
                    <th className="px-6 py-4">Stock</th>
                    <th className="px-6 py-4">Availability</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-300">
                  {products.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        No products yet
                      </td>
                    </tr>
                  ) : (
                    products.map((item, index) => (
                      <tr key={item.productId || index} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4">
                          <img
                            src={item.images?.[0] || "/default.jpg"}
                            alt={item.name}
                            className="w-7.5 h-7.5 "
                          />
                        </td>
                        <td className="px-6 py-4">{item.productId}</td>
                        <td className="px-6 py-4">{item.name}</td>
                        <td className="px-6 py-4">{item.price}</td>
                        <td className="px-6 py-4">{item.labelPrice}</td>
                        <td className="px-6 py-4">{item.category}</td>
                        <td className="px-6 py-4">{item.brand}</td>
                        <td className="px-6 py-4">{item.model}</td>
                        <td className="px-6 py-4">{item.stock}</td>
                        <td className="px-6 py-4">
                          {item.isAvailable ? "Available" : "Unavailable"}
                        </td>
                        <td className="px-6 py-4 flex gap-2">
                          <Link
                            to="/admin/update-product"
                            className="px-3 py-1 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 active:bg-blue-800 transition"
                            state={item}
                          >
                            edit
                          </Link>
                          <ProductDeleteButton
                            productId={item.productId}
                            reload={reloadProducts}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
