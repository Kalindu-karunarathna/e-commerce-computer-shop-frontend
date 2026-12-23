import { useEffect, useState } from "react";
import HeroSection from "../components/home/HeroSection";
import CategoryGridSection from "../components/home/CategoryGridSection";
import ProductShelfSection from "../components/home/ProductShelfSection";
import WhyShopSection from "../components/home/WhyShopSection";
import { list as listCategories } from "../api/categories";
import { list as listProducts } from "../api/products";
import { getErrorMessage } from "../api/errors";
import { buildCatalogUrl } from "../utils/catalogParams";

export default function HomePage() {
  const [categoriesState, setCategoriesState] = useState({
    items: [],
    loading: true,
    error: "",
  });
  const [dealsState, setDealsState] = useState({
    items: [],
    loading: true,
    error: "",
  });
  const [newArrivalsState, setNewArrivalsState] = useState({
    items: [],
    loading: true,
    error: "",
  });
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      listCategories({ signal: controller.signal }),
      listProducts(
        { onSale: true, sort: "discount_desc", limit: 8 },
        { signal: controller.signal }
      ),
      listProducts(
        { sort: "newest", limit: 8 },
        { signal: controller.signal }
      ),
    ]).then(([catResult, dealsResult, arrivalsResult]) => {
      if (controller.signal.aborted) {
        return;
      }

      if (catResult.status === "fulfilled") {
        setCategoriesState({
          items: Array.isArray(catResult.value) ? catResult.value : [],
          loading: false,
          error: "",
        });
      } else {
        setCategoriesState({
          items: [],
          loading: false,
          error: getErrorMessage(catResult.reason, "Could not load categories."),
        });
      }

      if (dealsResult.status === "fulfilled") {
        setDealsState({
          items: Array.isArray(dealsResult.value?.items)
            ? dealsResult.value.items
            : [],
          loading: false,
          error: "",
        });
      } else {
        setDealsState({
          items: [],
          loading: false,
          error: getErrorMessage(dealsResult.reason, "Could not load hot deals."),
        });
      }

      if (arrivalsResult.status === "fulfilled") {
        setNewArrivalsState({
          items: Array.isArray(arrivalsResult.value?.items)
            ? arrivalsResult.value.items
            : [],
          loading: false,
          error: "",
        });
      } else {
        setNewArrivalsState({
          items: [],
          loading: false,
          error: getErrorMessage(
            arrivalsResult.reason,
            "Could not load new arrivals."
          ),
        });
      }
    });

    return () => {
      controller.abort();
    };
  }, [reloadTick]);

  const handleRetry = () => {
    setCategoriesState((s) => (s.error ? { ...s, loading: true, error: "" } : s));
    setDealsState((s) => (s.error ? { ...s, loading: true, error: "" } : s));
    setNewArrivalsState((s) => (s.error ? { ...s, loading: true, error: "" } : s));
    setReloadTick((t) => t + 1);
  };

  return (
    <div className="w-full pb-8">
      <HeroSection />

      <CategoryGridSection
        categories={categoriesState.items}
        loading={categoriesState.loading}
        error={categoriesState.error}
        onRetry={handleRetry}
      />

      <ProductShelfSection
        id="home-hot-deals"
        title="Hot deals"
        viewAllTo={buildCatalogUrl({ onSale: true, sort: "discount_desc" })}
        products={dealsState.items}
        loading={dealsState.loading}
        error={dealsState.error}
        onRetry={handleRetry}
      />

      <ProductShelfSection
        id="home-new-arrivals"
        title="New arrivals"
        viewAllTo={buildCatalogUrl({ sort: "newest" })}
        products={newArrivalsState.items}
        loading={newArrivalsState.loading}
        error={newArrivalsState.error}
        onRetry={handleRetry}
      />

      <WhyShopSection />
    </div>
  );
}
