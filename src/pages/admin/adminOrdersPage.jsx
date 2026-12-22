import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { listAll as listAllOrders } from "../../api/orders";
import { getErrorMessage } from "../../api/errors";
import Loader from "../../components/loader";
import OrdersInfo from "../../components/viewOrderInfo";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loaded) {
      return;
    }

    const controller = new AbortController();

    listAllOrders({ signal: controller.signal })
      .then((data) => {
        setOrders(data);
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
        const message = getErrorMessage(err, "Failed to load orders");
        toast.error(message);
        setError(message);
        setLoaded(true);
      });

    return () => {
      controller.abort();
    };
  }, [loaded]);

  const reloadOrders = () => {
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
              Orders
            </h2>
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
                  onClick={reloadOrders}
                  className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Order Id</th>
                    <th className="px-6 py-4">Customer name</th>
                    <th className="px-6 py-4">Customer email</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Total Amount</th>
                    <th className="px-6 py-4">Items</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-300">
                  {orders.map((order, index) => (
                    <tr key={order.orderId || index} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">{order.orderId}</td>
                      <td className="px-6 py-4">{order.name}</td>
                      <td className="px-6 py-4">{order.email}</td>
                      <td className="px-6 py-4">{order.date}</td>
                      <td className="px-6 py-4">{order.status}</td>
                      <td className="px-6 py-4">
                        LKR.{order.total.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        {order.items.map((item, itemIndex) => (
                          <div key={itemIndex}>
                            {item.name} x {item.quantity}
                          </div>
                        ))}
                      </td>
                      <td className="px-6 py-4">
                        <OrdersInfo order={order} onUpdated={reloadOrders} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
