# Computech — Computer Shop Frontend

Frontend web application for **Computech**, a MERN e-commerce computer shop for PC components, laptops, monitors, and accessories. Built with React 19, Vite 7, Tailwind CSS 4, React Router 7, and Axios.

## Prerequisites

- **Node.js** 18+ (LTS recommended) and **npm**
- A running **Computech Express Backend API** (separate repository, default `http://localhost:3000/api`)
- Optional: Google OAuth 2.0 Web Client ID (for Google sign-in) and a Supabase project with an `images` storage bucket (for admin product image uploads)

## Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

All environment variables are read and validated once in `src/config/env.js`. Trailing slashes are stripped automatically.

| Variable | Required | Default / Example | Description |
| --- | --- | --- | --- |
| `VITE_BACKEND_URL` | Yes | `http://localhost:3000/api` | Base URL for the Computech backend API. If omitted, a full-page configuration error screen is rendered. |
| `VITE_GOOGLE_LOGIN_CLIENT_ID` | No | `""` | Google OAuth 2.0 Web Client ID. If omitted, the "Continue with Google" button is hidden without errors. |
| `VITE_SUPABASE_URL` | No | `""` | Supabase project URL used lazily for admin product image uploads. |
| `VITE_SUPABASE_ANON_KEY` | No | `""` | Supabase public anonymous key used lazily for admin product image uploads. |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server with HMR. |
| `npm run build` | Builds the production bundle into `dist/`. |
| `npm run preview` | Serves the production build locally for preview. |
| `npm run lint` | Runs ESLint across the repository. |

## Folder Structure

```text
src/
├── api/                 # Shared Axios client, interceptors, error helpers, and service modules (auth, users, products, categories, brands, cart, wishlist, orders, contact)
├── components/
│   ├── admin/           # Admin-specific components (SpecsEditor)
│   ├── catalog/         # Catalog UI (FilterPanel, SortSelect, ActiveFilters, Pagination, ProductGridSkeleton)
│   ├── home/            # Home page sections (HeroSection, CategoryGridSection, ProductShelfSection, WhyShopSection)
│   ├── orders/          # Order UI (StatusTimeline)
│   └── ...              # Shared layout/UI (Header, Footer, MainLayout, ErrorBoundary, ConfigError, Loader, ProductCard, ImageSlider, dialogs)
├── config/              # Frozen environment config (env.js) and store metadata (site.js)
├── constants/           # Shared domain constants (orderStatus.js with forward-only transitions)
├── context/             # React Context providers (AuthContext, CartContext, WishlistContext)
├── pages/               # Public, customer, auth, NotFoundPage, and pages/admin/*
├── routes/              # Route guard wrappers (ProtectedRoute.jsx, AdminRoute.jsx)
└── utils/               # Pure utilities (authStorage.js, cart.js legacy helpers, catalogParams.js, format.js, mediaUpload.js, validators.js)
```

## Routes

| Path | Access Level | Description |
| --- | --- | --- |
| `/` | Public | Home page (Hero, Shop by category, Hot deals, New arrivals, Why shop with us) |
| `/products` | Public | URL-driven product catalog with search, multi-select category/brand filters, price range, toggles, sorting, and pagination |
| `/overview/:productId` | Public | Product details, breadcrumb, image gallery, stock status, specs table, quantity stepper, wishlist toggle, Add to Cart / Buy Now, and related products |
| `/about` | Public | About Computech, live category overview, and ordering steps |
| `/contact` | Public | Contact form with client validation, honeypot field, and 429 handling |
| `/login` | Public | Email/password and optional Google login |
| `/register` | Public | New account registration with client-side validation |
| `/forgot-password` | Public | Two-step OTP password reset flow |
| `/cart` | Logged-in | Server-side shopping cart with live stock/issue banners, quick-fix actions, and delivery fee summary |
| `/wishlist` | Logged-in | Server-side wishlist with Move to cart and Remove actions |
| `/checkout` | Logged-in | Server-cart checkout with delivery details form, server-computed summary, and `409` stock conflict handling |
| `/orders` | Logged-in | Paginated customer order history with URL status tabs and mobile card layout (`GET /orders`) |
| `/orders/:orderId` | Logged-in | Order details, status timeline, price breakdown, and pending-order cancellation |
| `/admin` | Admin | Paginated admin order management with status counts, debounced search, and forward-only status updates (`GET /orders/all`) |
| `/admin/products` | Admin | Admin product inventory with server-side pagination, filters, and summary chips (`GET /products/manage`) |
| `/admin/add-products` | Admin | Create product with live category/brand selects, specs editor, and validated image uploads |
| `/admin/update-product` | Admin | Edit existing product (receives product via router state, preserves inactive category/brand) |
| `/admin/categories` | Admin | Manage categories (create, edit with rename cascade notice, activate/deactivate, delete) |
| `/admin/brands` | Admin | Manage brands (create, edit with rename cascade notice, activate/deactivate, delete) |
| `/admin/users` | Admin | User directory and block/unblock controls |
| `/admin/messages` | Admin | Contact messages inbox with status tabs/counts, auto-mark-read, status actions, and pagination |
| `/admin/reviews` | Admin | Reviews management (placeholder for Step 6) |
| `*` / `/admin/*` | Public / Admin | 404 Not Found page |

## Cart, Wishlist & Orders Behaviour

- **Server-side Cart (`CartContext`)**: Authenticated users load their cart from `GET /api/cart`. Quantities, stock caps, line totals, subtotal, **delivery fee**, and order total are always read from the server response — the frontend never computes authoritative prices or hard-codes a delivery fee (a future enhancement will calculate delivery fees from customer and shop locations).
- **One-time Legacy Cart Import**: On the first authenticated load, if `localStorage["cart"]` contains valid items from before Step 3, `CartContext` calls `POST /api/cart/merge`, clears the local key on success, and notifies the user (leaving the key intact to retry silently if the merge fails).
- **Server-side Wishlist (`WishlistContext`)**: Tracks saved `productIds` in a `Set` for instant heart-icon rendering across product cards, product overview, and the header badge, while `/wishlist` loads full product objects via `GET /api/wishlist`.
- **Orders & Status Lifecycle**: Checkout places orders directly from the server cart (`POST /api/orders`) and redirects to `/orders/:orderId`. Customers can cancel `pending` orders; admins advance orders forward (`pending -> processing -> shipped -> delivered`) or cancel from `pending`/`processing`, restoring stock once.

## Catalog URL Parameters (`/products`)

All catalog filters live in the URL query string and are sanitized by `src/utils/catalogParams.js`:

| Param | Type / Values | Default |
| --- | --- | --- |
| `q` | Search string (debounced 400 ms) | `""` |
| `category` | Comma-separated category slugs (max 20) | `[]` |
| `brand` | Comma-separated brand slugs (max 20) | `[]` |
| `minPrice`, `maxPrice` | Non-negative numbers (`minPrice <= maxPrice`) | `""` |
| `inStock` | `"true"` | `false` |
| `onSale` | `"true"` | `false` |
| `sort` | `newest` \| `price_asc` \| `price_desc` \| `name_asc` \| `name_desc` \| `discount_desc` | `newest` |
| `page` | Positive integer (`>= 1`) | `1` |

## Authentication Flow

1. **Login**: Email/password or Google OAuth calls `src/api/auth.js` and passes the returned JWT to `auth.login(token)` in `AuthContext`.
2. **Token storage**: `src/utils/authStorage.js` is the single module that reads, writes, and clears the JWT in `localStorage` under `"token"`.
3. **Request interceptor**: `src/api/client.js` automatically attaches `Authorization: Bearer <token>` to every outgoing API request when a token is present.
4. **Session hydration & logout**: `AuthProvider` calls `GET /users/` once on mount to load the user; `logout()` clears the token, user state, and any legacy local cart key.
5. **Expiry handling**: Any `401` response on a non-login endpoint while a token exists clears the token, shows one deduplicated session-expired toast, notifies `AuthContext`, and redirects to `/login`.
