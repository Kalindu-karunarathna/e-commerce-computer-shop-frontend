import { useState } from "react";
import { BiShoppingBag } from "react-icons/bi";
import { FiMenu, FiX } from "react-icons/fi";
import { Link, NavLink, useLocation } from "react-router-dom";
import UserData from "./userData";
import { useAuth } from "../context/AuthContext";
import { getCart } from "../utils/cart";
import site from "../config/site";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Re-evaluate cart count on every route change (location dependency keeps it fresh)
  const cartItems = location ? getCart() : [];
  const cartCount = cartItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 1),
    0
  );

  const navLinkClass = ({ isActive }) =>
    isActive
      ? "text-purple-700 font-semibold transition-colors"
      : "text-gray-800 hover:text-purple-700 transition-colors";

  return (
    <header className="w-full bg-secondary border-b border-gray-200 relative z-30">
      <div className="w-full min-h-20 sm:min-h-25 px-3 sm:px-6 flex items-center justify-between gap-2">
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-2 shrink-0 min-w-0"
        >
          <img
            src="/logo.png"
            alt={`${site.name} logo`}
            className="w-12 h-12 sm:w-20 sm:h-20 lg:w-25 lg:h-25 shrink-0"
          />
          <span className="text-3xl sm:text-5xl lg:text-7xl font-normal tracking-tight truncate">
            {site.name.toUpperCase()}
          </span>
        </Link>

        {/* Desktop Nav & Actions */}
        <div className="flex items-center justify-end gap-4 sm:gap-6 lg:gap-8">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center space-x-6 lg:space-x-8"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <UserData />

          {/* Show cart icon only if user is logged in */}
          {user && (
            <Link
              to="/cart"
              aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
              className="relative text-2xl cursor-pointer text-gray-800 hover:text-purple-700 transition-colors p-1"
            >
              <BiShoppingBag aria-hidden="true" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 inline-flex items-center justify-center rounded-full bg-purple-600 text-white text-[10px] font-bold min-w-[1.15rem] h-[1.15rem] px-1">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            className="md:hidden p-2 rounded-lg text-gray-800 hover:bg-gray-200 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            {menuOpen ? (
              <FiX className="w-6 h-6" aria-hidden="true" />
            ) : (
              <FiMenu className="w-6 h-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-white border-t border-gray-200 px-4 py-3 flex flex-col space-y-2 shadow-md"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-purple-50 text-purple-700 font-semibold"
                    : "text-gray-800 hover:bg-gray-100"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
