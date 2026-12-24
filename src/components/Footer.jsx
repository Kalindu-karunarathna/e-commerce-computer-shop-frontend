import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import site from "../config/site";
import { listCached as listCategoriesCached } from "../api/categories";
import { buildCatalogUrl } from "../utils/catalogParams";

export default function Footer() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    listCategoriesCached({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted && Array.isArray(data)) {
          setCategories(data.slice(0, 6));
        }
      })
      .catch(() => {
        // Silent on failure
      });

    return () => controller.abort();
  }, []);

  const contactItems = [
    site.phone && { label: "Phone", value: site.phone },
    site.email && { label: "Email", value: site.email },
    site.address && { label: "Address", value: site.address },
    site.hours && { label: "Hours", value: site.hours },
  ].filter(Boolean);

  const socialItems = Object.entries(site.social || {})
    .filter(([, url]) => Boolean(url))
    .map(([key, url]) => ({
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
      url,
    }));

  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full bg-secondary border-t border-gray-200 text-gray-700 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2">
              <img src="/logo.png" alt={site.name} className="w-10 h-10" />
              <span className="text-xl font-bold tracking-wide text-gray-900">
                {site.name.toUpperCase()}
              </span>
            </Link>
            <p className="text-sm text-gray-600 leading-relaxed">
              {site.tagline}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900 mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-purple-700 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/products"
                  className="hover:text-purple-700 transition-colors"
                >
                  Products
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-purple-700 transition-colors"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-purple-700 transition-colors"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Top Categories */}
          {categories.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900 mb-3">
                Categories
              </h3>
              <ul className="space-y-2 text-sm">
                {categories.map((cat) => (
                  <li key={cat._id || cat.slug}>
                    <Link
                      to={buildCatalogUrl({ category: [cat.slug] })}
                      className="hover:text-purple-700 transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900 mb-3">
              Get in Touch
            </h3>
            {contactItems.length > 0 ? (
              <ul className="space-y-2 text-sm">
                {contactItems.map((item) => (
                  <li key={item.label} className="break-words">
                    <span className="font-medium text-gray-900">
                      {item.label}:{" "}
                    </span>
                    <span className="break-all">{item.value}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-600">
                Have a question about our catalog?{" "}
                <Link
                  to="/contact"
                  className="text-purple-700 font-medium hover:underline"
                >
                  Send us a message
                </Link>
                .
              </p>
            )}

            {socialItems.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-3 text-sm">
                {socialItems.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-purple-700 hover:underline"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200 text-center text-xs text-gray-500">
          &copy; {currentYear} {site.name}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
