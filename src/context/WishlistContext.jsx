import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import * as wishlistApi from "../api/wishlist";
import { getErrorMessage } from "../api/errors";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);
const EMPTY_SET = new Set();

export function WishlistProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const userKey = isAuthenticated
    ? user?._id || user?.email || "__auth__"
    : null;

  const [state, setState] = useState({
    userKey: null,
    ids: EMPTY_SET,
  });
  const [busyIds, setBusyIds] = useState(() => new Set());
  const seqRef = useRef(0);

  const isLoaded = userKey !== null && state.userKey === userKey;
  const productIds = isLoaded ? state.ids : EMPTY_SET;
  const loading = userKey !== null && !isLoaded;

  useEffect(() => {
    if (!userKey) {
      return;
    }

    const controller = new AbortController();
    const seq = ++seqRef.current;

    wishlistApi
      .get({ signal: controller.signal })
      .then((data) => {
        if (seq !== seqRef.current || controller.signal.aborted) {
          return;
        }
        const ids = Array.isArray(data?.productIds) ? data.productIds : [];
        setState({ userKey, ids: new Set(ids) });
      })
      .catch(() => {
        if (seq === seqRef.current && !controller.signal.aborted) {
          setState({ userKey, ids: EMPTY_SET });
        }
      });

    return () => controller.abort();
  }, [userKey]);

  const setBusy = useCallback((productId, active) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (active) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }, []);

  const has = useCallback(
    (productId) => productIds.has(productId),
    [productIds]
  );

  const remove = useCallback(
    async (productId) => {
      if (!userKey || !productId) {
        return null;
      }
      const seq = ++seqRef.current;
      setBusy(productId, true);
      try {
        const data = await wishlistApi.remove(productId);
        if (seq === seqRef.current && Array.isArray(data?.productIds)) {
          setState({ userKey, ids: new Set(data.productIds) });
        }
        return data;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not update wishlist."));
        throw err;
      } finally {
        setBusy(productId, false);
      }
    },
    [userKey, setBusy]
  );

  const toggle = useCallback(
    async (product) => {
      const productId =
        typeof product === "string" ? product : product?.productId;
      if (!productId) {
        return null;
      }

      if (!isAuthenticated || !userKey) {
        toast.error("Please log in to save items to your wishlist.");
        navigate("/login");
        return null;
      }

      const currentlySaved = productIds.has(productId);
      const seq = ++seqRef.current;
      setBusy(productId, true);
      try {
        const data = currentlySaved
          ? await wishlistApi.remove(productId)
          : await wishlistApi.add(productId);
        if (seq === seqRef.current && Array.isArray(data?.productIds)) {
          setState({ userKey, ids: new Set(data.productIds) });
        }
        toast.success(
          currentlySaved ? "Removed from wishlist." : "Added to wishlist."
        );
        return data;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not update wishlist."));
        throw err;
      } finally {
        setBusy(productId, false);
      }
    },
    [isAuthenticated, userKey, productIds, navigate, setBusy]
  );

  const value = useMemo(
    () => ({
      productIds,
      count: productIds.size,
      loading,
      busyIds,
      has,
      toggle,
      remove,
    }),
    [productIds, loading, busyIds, has, toggle, remove]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
