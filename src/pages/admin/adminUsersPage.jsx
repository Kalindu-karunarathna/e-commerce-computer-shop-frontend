import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Loader from "../../components/loader";
import { GoVerified } from "react-icons/go";
import { getAllUsers, toggleBlock } from "../../api/users";
import { getErrorMessage } from "../../api/errors";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loaded) {
      return;
    }

    const controller = new AbortController();

    getAllUsers({ signal: controller.signal })
      .then((data) => {
        setUsers(data);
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
        const message = getErrorMessage(err, "Failed to load users");
        toast.error(message);
        setError(message);
        setLoaded(true);
      });

    return () => {
      controller.abort();
    };
  }, [loaded]);

  const handleRetry = () => {
    setError("");
    setLoaded(false);
  };

  const toggleBlockStatus = async (userId, currentStatus) => {
    try {
      await toggleBlock(userId, !currentStatus);

      toast.success(!currentStatus ? "User blocked" : "User unblocked");

      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user._id === userId ? { ...user, isBlocked: !currentStatus } : user
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "Action failed"));
    }
  };

  return (
    <div className="w-full flex items-start justify-start relative">
      <div className="w-full min-w-0 p-6 bg-primary min-h-screen">
        <div className="bg-white shadow-lg rounded-2xl overflow-hidden max-w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-300 flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 mt-6">
              Users details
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
                  onClick={handleRetry}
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
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">First Name</th>
                    <th className="px-6 py-4">Last Name</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-300">
                  {users.map((item, index) => (
                    <tr key={item._id || index} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4">
                        <img src={item.image} className="w-7.5 h-7.5 " />
                      </td>
                      <td className="px-6 py-4 flex flex-row items-center gap-1">
                        {item.email}
                        {item.isEmailVerified ? (
                          <GoVerified className="text-blue-300" />
                        ) : (
                          ""
                        )}
                      </td>
                      <td className="px-6 py-4">{item.firstName}</td>
                      <td className="px-6 py-4">{item.lastName}</td>
                      <td className="px-6 py-4">{item.role}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            item.isBlocked ? "text-red-400" : "text-green-400"
                          }`}
                        >
                          {item.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() =>
                            toggleBlockStatus(item._id, item.isBlocked)
                          }
                          className={`px-4 py-2 rounded-lg text-sm font-semibold transition duration-300 shadow-sm
                                                            ${
                                                              item.isBlocked
                                                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                                                : "bg-red-100 text-red-700 hover:bg-red-200"
                                                            }`}
                        >
                          {item.isBlocked ? "Unblock" : "Block"}
                        </button>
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
