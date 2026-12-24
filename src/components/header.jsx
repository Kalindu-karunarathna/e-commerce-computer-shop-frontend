import { useEffect, useState } from "react";
import { BiShoppingBag } from "react-icons/bi";
import { FiHeart, FiMenu, FiX } from "react-icons/fi";
import { Link, NavLink, useLocation } from "react-router-dom";
import UserData from "./userData";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import site from "../config/site";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Header() {
  const { user } = useAuth();
  const { totalQuantity: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const location = useLocation();
  const currentPath = `${location.pathname}${location.search}`;
  const [menuState, setMenuState] = useState({ open: false, path: "" });

  const menuOpen = menuState.open && menuState.path === currentPath;

  const closeMenu = () => setMenuState({ open: false, path: "" });
  const toggleMenu = () =>
    setMenuState((prev) => {
      const currentlyOpen = prev.open && prev.path === currentPath;
      return { open: !currentlyOpen, path: currentPath };
    });

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuState({ open: false, path: "" });
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const navLinkClass = ({ isActive }) =>
    isActive
      ? "text-purple-700 font-semibold transition-colors"
      : "text-gray-800 hover:text-purple-700 transition-colors";

  return (
    <header className="w-full bg-secondary border-b border-gray-200 relative z-30">
      <div className="w-full min-h-16 sm:min-h-20 xl:min-h-25 px-2 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-2">
        <Link
          to="/"
          onClick={closeMenu}
          className="flex items-center gap-1 sm:gap-2 min-w-0"
        >
          <img
            src="/logo.png"
            alt={`${site.name} logo`}
            className="w-8 h-8 sm:w-12 sm:h-12 lg:w-20 lg:h-20 xl:w-25 xl:h-25 shrink-0"
          />
          <span className="min-w-0 truncate text-base sm:text-2xl lg:text-5xl xl:text-7xl font-normal tracking-tight">
            {site.name.toUpperCase()}
          </span>
        </Link>

        {/* Desktop Nav & Actions */}
        <div className="flex items-center justify-end gap-1 sm:gap-4 lg:gap-6 xl:gap-8 shrink-0">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center space-x-4 lg:space-x-6 xl:space-x-8"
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

          {/* Show wishlist & cart icons only if user is logged in */}
          {user && (
            <>
              <Link
                to="/wishlist"
                aria-label={`Wishlist${wishlistCount > 0 ? `, ${wishlistCount} items` : ""}`}
                className="relative text-xl sm:text-2xl cursor-pointer text-gray-800 hover:text-purple-700 transition-colors p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg"
              >
                <FiHeart aria-hidden="true" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 inline-flex items-center justify-center rounded-full bg-purple-600 text-white text-[10px] font-bold min-w-[1.15rem] h-[1.15rem] px-1">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                aria-label={`Shopping cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
                className="relative text-xl sm:text-2xl cursor-pointer text-gray-800 hover:text-purple-700 transition-colors p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-lg"
              >
                <BiShoppingBag aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 inline-flex items-center justify-center rounded-full bg-purple-600 text-white text-[10px] font-bold min-w-[1.15rem] h-[1.15rem] px-1">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            className="md:hidden p-1.5 sm:p-2 rounded-lg text-gray-800 hover:bg-gray-200 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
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
              onClick={closeMenu}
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
