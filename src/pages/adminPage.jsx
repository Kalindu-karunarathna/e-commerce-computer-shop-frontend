import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LuBadgeCheck,
  LuBoxes,
  LuClipboardList,
  LuMail,
  LuMessageSquareMore,
  LuTags,
  LuUsers,
} from "react-icons/lu";
import Loader from "../components/loader";
import { useAuth } from "../context/AuthContext";
import { list as listMessages } from "../api/contact";

export default function AdminPage() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    listMessages({ status: "new", limit: 1 }, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && typeof data?.counts?.new === "number") {
          setUnreadCount(data.counts.new);
        }
      })
      .catch(() => {
        // Unread badge failure is silent
      });
    return () => controller.abort();
  }, [user]);

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-4 py-2.5 mx-3 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? "bg-purple-100 text-purple-900 font-semibold"
        : "text-gray-800 hover:bg-gray-200/70"
    }`;

  return (
    <div className="w-full h-full flex max-h-full bg-secondary">
      {user ? (
        <>
          <aside className="w-52 shrink-0 h-full bg-secondary flex flex-col">
            <div className="w-full h-25 shrink-0 flex items-center border-[5px] border-secondary rounded-2xl bg-primary px-2 gap-2">
              <img src="/logo.png" alt="Computech logo" className="h-14 w-14 shrink-0" />
              <h1 className="text-xl font-semibold leading-tight">
                Admin Panel
              </h1>
            </div>
            <nav
              aria-label="Admin navigation"
              className="flex-1 overflow-y-auto flex flex-col gap-1.5 py-4"
            >
              <NavLink to="/admin" end className={navLinkClass}>
                <LuClipboardList className="text-accent shrink-0" aria-hidden="true" />
                <span>Orders</span>
              </NavLink>
              <NavLink to="/admin/products" className={navLinkClass}>
                <LuBoxes className="text-accent shrink-0" aria-hidden="true" />
                <span>Products</span>
              </NavLink>
              <NavLink to="/admin/categories" className={navLinkClass}>
                <LuTags className="text-accent shrink-0" aria-hidden="true" />
                <span>Categories</span>
              </NavLink>
              <NavLink to="/admin/brands" className={navLinkClass}>
                <LuBadgeCheck className="text-accent shrink-0" aria-hidden="true" />
                <span>Brands</span>
              </NavLink>
              <NavLink to="/admin/users" className={navLinkClass}>
                <LuUsers className="text-accent shrink-0" aria-hidden="true" />
                <span>Users</span>
              </NavLink>
              <NavLink to="/admin/messages" className={navLinkClass}>
                <LuMail className="text-accent shrink-0" aria-hidden="true" />
                <span className="flex-1">Messages</span>
                {unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} unread messages`}
                    className="inline-flex items-center justify-center rounded-full bg-purple-600 text-white text-xs font-bold min-w-[1.25rem] h-5 px-1.5"
                  >
                    {unreadCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/admin/reviews" className={navLinkClass}>
                <LuMessageSquareMore className="text-accent shrink-0" aria-hidden="true" />
                <span>Reviews</span>
              </NavLink>
            </nav>
          </aside>

          <div className="flex-1 min-w-0 h-full bg-primary max-h-full overflow-y-auto border-[5px] border-secondary rounded-2xl">
            <Outlet />
          </div>
        </>
      ) : (
        <Loader />
      )}
    </div>
  );
}
