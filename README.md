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
├── api/          # Shared Axios client, interceptors, error helper, and API service modules (auth, users, products, orders)
├── components/   # Reusable UI components (Header, MainLayout, ErrorBoundary, ConfigError, Loader, dialogs, cards)
├── config/       # Frozen environment configuration (env.js)
├── constants/    # Shared domain constants (orderStatus.js)
├── context/      # React Context providers (AuthContext.jsx)
├── pages/        # Route-level views (public, customer, auth, NotFoundPage, and pages/admin/*)
├── routes/       # Route guard wrappers (ProtectedRoute.jsx, AdminRoute.jsx)
└── utils/        # Pure utilities (authStorage.js, cart.js, mediaUpload.js, validators.js)
```

## Routes

| Path | Access Level | Description |
| --- | --- | --- |
| `/` | Public | Home page (placeholder for Step 2) |
| `/products` | Public | Product catalog with debounced search |
| `/overview/:productId` | Public | Product details, image gallery, Add to Cart, Buy Now |
| `/about` | Public | About page (placeholder) |
| `/contact` | Public | Contact page (placeholder) |
| `/login` | Public | Email/password and optional Google login |
| `/register` | Public | New account registration with client-side validation |
| `/forgot-password` | Public | Two-step OTP password reset flow |
| `/cart` | Logged-in | Shopping cart (localStorage-backed until Step 3) |
| `/checkout` | Logged-in | Shipping details validation and order placement |
| `/orders` | Logged-in | Logged-in user's own order history and detail modal (`GET /orders`) |
| `/admin` | Admin | Admin order management — all orders (`GET /orders/all`) |
| `/admin/products` | Admin | Admin product inventory table |
| `/admin/add-products` | Admin | Create product with validated image uploads |
| `/admin/update-product` | Admin | Edit existing product (receives product via router state) |
| `/admin/users` | Admin | User directory and block/unblock controls |
| `/admin/reviews` | Admin | Reviews management (placeholder for Step 6) |
| `*` / `/admin/*` | Public / Admin | 404 Not Found page |

## Authentication Flow

1. **Login**: Email/password or Google OAuth calls `src/api/auth.js` and passes the returned JWT to `auth.login(token)` in `AuthContext`.
2. **Token storage**: `src/utils/authStorage.js` is the single module that reads, writes, and clears the JWT in `localStorage` under `"token"`.
3. **Request interceptor**: `src/api/client.js` automatically attaches `Authorization: Bearer <token>` to every outgoing API request when a token is present.
4. **Session hydration & logout**: `AuthProvider` calls `GET /users/` once on mount to load the user; `logout()` clears the token, user state, and local cart.
5. **Expiry handling**: Any `401` response on a non-login endpoint while a token exists clears the token, shows one deduplicated session-expired toast, notifies `AuthContext`, and redirects to `/login`.
