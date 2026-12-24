import "./index.css";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { GoogleOAuthProvider } from "@react-oauth/google";
import env from "./config/env";
import ConfigError from "./components/ConfigError";
import ErrorBoundary from "./components/ErrorBoundary";
import MainLayout from "./components/MainLayout";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import AdminRoute from "./routes/AdminRoute";
import HomePage from "./pages/homePage";
import ProductPage from "./pages/productPage";
import ProductOverview from "./pages/productOverviewPage";
import AboutPage from "./pages/aboutPage";
import ContactPage from "./pages/contactPage";
import CartPage from "./pages/cart";
import WishlistPage from "./pages/wishlistPage";
import CheckoutPage from "./pages/checkOutPage";
import MyOrdersPage from "./pages/myOrdersPage";
import OrderDetailsPage from "./pages/orderDetailsPage";
import LoginPage from "./pages/loginPage";
import RegisterPage from "./pages/registerPage";
import ForgetPassword from "./pages/forgetPasswordPage";
import AdminPage from "./pages/adminPage";
import AdminOrdersPage from "./pages/admin/adminOrdersPage";
import AdminProductPage from "./pages/admin/adminProductPage";
import AdminAddProduct from "./pages/admin/adminAddProducts";
import AdminUpdateProduct from "./pages/admin/adminUpdateProduct";
import AdminUsersPage from "./pages/admin/adminUsersPage";
import AdminCategoriesPage from "./pages/admin/adminCategoriesPage";
import AdminBrandsPage from "./pages/admin/adminBrandsPage";
import AdminMessagesPage from "./pages/admin/adminMessagesPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  if (!env.BACKEND_URL) {
    return <ConfigError missingVariables={["VITE_BACKEND_URL"]} />;
  }

  const appContent = (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Toaster position="top-right" />

        <div className="w-full h-screen bg-primary">
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductPage />} />
              <Route path="/overview/:productId" element={<ProductOverview />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/orders" element={<MyOrdersPage />} />
                <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
              </Route>
            </Route>

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgetPassword />} />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            >
              <Route index element={<AdminOrdersPage />} />
              <Route path="products" element={<AdminProductPage />} />
              <Route path="add-products" element={<AdminAddProduct />} />
              <Route path="update-product" element={<AdminUpdateProduct />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="brands" element={<AdminBrandsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="messages" element={<AdminMessagesPage />} />
              {/* TODO(Step 6): reviews UI */}
              <Route path="reviews" element={<h1>reviews</h1>} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );

  if (!env.GOOGLE_CLIENT_ID) {
    return <ErrorBoundary>{appContent}</ErrorBoundary>;
  }

  return (
    <ErrorBoundary>
      <GoogleOAuthProvider clientId={env.GOOGLE_CLIENT_ID}>
        {appContent}
      </GoogleOAuthProvider>
    </ErrorBoundary>
  );
}

export default App;
