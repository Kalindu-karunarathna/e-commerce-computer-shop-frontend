import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import * as cartApi from "../api/cart";
import { getErrorMessage } from "../api/errors";
import { useAuth } from "./AuthContext";
import { clearLegacyCart, readLegacyCart } from "../utils/cart";

const CartContext = createContext(null);

const CLEAR_BUSY_KEY = "__clear__";

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const userKey = isAuthenticated
    ? user?._id || user?.email || "__auth__"
    : null;

  const [cartState, setCartState] = useState({
    userKey: null,
    data: null,
    error: "",
  });
  const [busyIds, setBusyIds] = useState(() => new Set());
  const seqRef = useRef(0);
  const mergingRef = useRef(false);

  const isCurrentUserLoaded = userKey !== null && cartState.userKey === userKey;
  const cart = isCurrentUserLoaded ? cartState.data : null;
  const error = isCurrentUserLoaded ? cartState.error : "";
  const loading = userKey !== null && !isCurrentUserLoaded;

  const addBusy = useCallback((id) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const removeBusy = useCallback((id) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  // Load server cart when authenticated; run one-time legacy cart merge
  useEffect(() => {
    if (!userKey) {
      return;
    }

    const controller = new AbortController();
    const seq = ++seqRef.current;

    cartApi
      .get({ signal: controller.signal })
      .then(async (data) => {
        if (seq !== seqRef.current || controller.signal.aborted) {
          return;
        }

        setCartState({ userKey, data, error: "" });

        const legacyItems = readLegacyCart();
        if (legacyItems.length > 0 && !mergingRef.current) {
          mergingRef.current = true;
          try {
            const mergeSeq = ++seqRef.current;
            const merged = await cartApi.merge(legacyItems, {
              signal: controller.signal,
            });
            if (mergeSeq === seqRef.current && !controller.signal.aborted) {
              setCartState({
                userKey,
                data: { items: merged.items || [], summary: merged.summary },
                error: "",
              });
            }
            clearLegacyCart();
            const skippedCount = Array.isArray(merged?.skipped)
              ? merged.skipped.length
              : 0;
            const note =
              skippedCount > 0
                ? ` (${skippedCount} unavailable ${
                    skippedCount === 1 ? "item" : "items"
                  } skipped)`
                : "";
            toast.success(
              `We moved your saved cart to your account.${note}`,
              { id: "legacy-cart-merged" }
            );
          } catch {
            // Leave legacy cart in localStorage to retry next time; stay silent
          } finally {
            mergingRef.current = false;
          }
        }
      })
      .catch((err) => {
        if (
          seq !== seqRef.current ||
          controller.signal.aborted ||
          err.code === "ERR_CANCELED" ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        ) {
          return;
        }
        setCartState({
          userKey,
          data: null,
          error: getErrorMessage(err, "Failed to load your cart."),
        });
      });

    return () => {
      controller.abort();
    };
  }, [userKey]);

  const refresh = useCallback(async () => {
    if (!userKey) {
      return null;
    }
    const seq = ++seqRef.current;
    try {
      const data = await cartApi.get();
      if (seq === seqRef.current) {
        setCartState({ userKey, data, error: "" });
      }
      return data;
    } catch (err) {
      if (seq === seqRef.current) {
        setCartState((prev) => ({
          userKey,
          data: prev.userKey === userKey ? prev.data : null,
          error: getErrorMessage(err, "Failed to refresh cart."),
        }));
      }
      return null;
    }
  }, [userKey]);

  const add = useCallback(
    async (product, quantity = 1, { silent = false } = {}) => {
      if (!userKey || !product?.productId) {
        return null;
      }
      const productId = product.productId;
      const seq = ++seqRef.current;
      addBusy(productId);
      try {
        const data = await cartApi.addItem(productId, quantity);
        if (seq === seqRef.current) {
          setCartState({ userKey, data, error: "" });
        }
        if (!silent) {
          toast.success(`${product.name || "Item"} added to cart.`);
        }
        return data;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not add item to cart."));
        throw err;
      } finally {
        removeBusy(productId);
      }
    },
    [userKey, addBusy, removeBusy]
  );

  const setQuantity = useCallback(
    async (productId, quantity) => {
      if (!userKey || !productId) {
        return null;
      }
      const seq = ++seqRef.current;
      addBusy(productId);
      try {
        const data = await cartApi.setQuantity(productId, quantity);
        if (seq === seqRef.current) {
          setCartState({ userKey, data, error: "" });
        }
        return data;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not update quantity."));
        throw err;
      } finally {
        removeBusy(productId);
      }
    },
    [userKey, addBusy, removeBusy]
  );

  const remove = useCallback(
    async (productId) => {
      if (!userKey || !productId) {
        return null;
      }
      const seq = ++seqRef.current;
      addBusy(productId);
      try {
        const data = await cartApi.removeItem(productId);
        if (seq === seqRef.current) {
          setCartState({ userKey, data, error: "" });
        }
        toast.success("Item removed from cart.");
        return data;
      } catch (err) {
        toast.error(getErrorMessage(err, "Could not remove item from cart."));
        throw err;
      } finally {
        removeBusy(productId);
      }
    },
    [userKey, addBusy, removeBusy]
  );

  const clear = useCallback(async () => {
    if (!userKey) {
      return null;
    }
    const seq = ++seqRef.current;
    addBusy(CLEAR_BUSY_KEY);
    try {
      const data = await cartApi.clear();
      if (seq === seqRef.current) {
        setCartState({ userKey, data, error: "" });
      }
      toast.success("Cart cleared.");
      return data;
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not clear cart."));
      throw err;
    } finally {
      removeBusy(CLEAR_BUSY_KEY);
    }
  }, [userKey, addBusy, removeBusy]);

  const totalQuantity = cart?.summary?.totalQuantity ?? 0;
  const isEmpty = !cart?.items || cart.items.length === 0;
  const hasIssues = Boolean(cart?.summary?.hasIssues);

  const value = useMemo(
    () => ({
      cart,
      loading,
      error,
      busyIds,
      totalQuantity,
      isEmpty,
      hasIssues,
      add,
      setQuantity,
      remove,
      clear,
      refresh,
    }),
    [
      cart,
      loading,
      error,
      busyIds,
      totalQuantity,
      isEmpty,
      hasIssues,
      add,
      setQuantity,
      remove,
      clear,
      refresh,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
