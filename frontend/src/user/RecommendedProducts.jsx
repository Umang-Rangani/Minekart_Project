import { getImageUrl } from "../utils/imageUrl";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  ShoppingCart,
  ChevronRight,
  Package,
  Sparkles,
} from "lucide-react";
import { axiosInstance } from "../config/axiosConfig";
import ProductListShimmer from "../userShimmer/ProductListShimmer";

export default function RecommendedProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const getRecommendations = async () => {
    try {
      setLoading(true);

      const res = await axiosInstance.get("/recommendations");

      setProducts(res.data?.data || []);
    } catch (error) {
      console.error(
        "Get recommendations error:",
        error.response?.data || error.message,
      );

      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getRecommendations();
  }, []);

  if (loading) {
    return <ProductListShimmer />;
  }

  return (
    <section className="w-full">
      {/* Section Header */}
      <div className="mb-3 flex items-end justify-between gap-2 sm:mb-6 sm:gap-4">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-1.5 sm:mb-2 sm:gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mk-primary-soft text-mk-primary-hover sm:h-8 sm:w-8 sm:rounded-lg">
              <Sparkles size={13} strokeWidth={2} className="sm:h-4 sm:w-4" />
            </span>

            <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-mk-muted sm:text-xs sm:tracking-[0.16em]">
              Personalized Picks
            </span>
          </div>

          <h2 className="text-lg font-extrabold tracking-tight text-mk-ink sm:text-2xl">
            Recommended For You
          </h2>

          <p className="mt-0.5 truncate text-[10px] text-mk-muted sm:mt-1 sm:text-sm">
            Products picked based on your interests and activity
          </p>
        </div>
      </div>

      {/* Empty State */}
      {products.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-mk-border bg-mk-card px-4 text-center sm:min-h-60 sm:rounded-2xl sm:px-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-mk-primary-soft text-mk-primary-hover sm:h-14 sm:w-14 sm:rounded-2xl">
            <Package size={23} strokeWidth={1.6} />
          </div>

          <h3 className="mt-3 text-xs font-extrabold text-mk-ink sm:mt-4 sm:text-sm">
            No Recommendations Yet
          </h3>

          <p className="mt-1 text-[10px] text-mk-muted sm:text-xs">
            Explore products to get personalized recommendations.
          </p>
        </div>
      ) : (
        /* Recommended Products */
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-4">
          {products.map((product) => {
            const stock = Number(product.stock || 0);
            const isLowStock = stock > 0 && stock <= 5;

            const price = Number(product.price || 0);
            const discountPrice = Number(product.discountPrice || 0);
            const displayPrice = discountPrice > 0 ? discountPrice : price;
            const hasDiscount = price > displayPrice && displayPrice > 0;

            return (
              <Link
                key={product._id}
                to={`/product/${product._id}`}
                className="group relative overflow-hidden rounded-lg border border-mk-border bg-mk-card shadow-[0_2px_8px_rgba(73,54,49,0.05)] transition-all duration-300 hover:-translate-y-1 hover:border-mk-border hover:shadow-[0_14px_30px_rgba(73,54,49,0.13)] sm:rounded-xl sm:shadow-[0_3px_12px_rgba(73,54,49,0.05)]"
              >
                {/* Product Image */}
                <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-white p-2 sm:p-3">
                  <div className="absolute -right-7 -top-7 h-20 w-20 rounded-full bg-mk-primary/5 transition-transform duration-500 group-hover:scale-150 sm:-right-8 sm:-top-8 sm:h-24 sm:w-24" />

                  {product.discount > 0 && (
                    <span className="absolute left-1.5 top-1.5 z-20 rounded-md bg-linear-to-r from-mk-primary-deep to-mk-primary px-1.5 py-0.5 text-[6.5px] font-extrabold text-white shadow-sm sm:left-2.5 sm:top-2.5 sm:px-2 sm:text-[8px]">
                      {product.discount}% OFF
                    </span>
                  )}

                  {isLowStock && (
                    <span className="absolute right-1.5 top-1.5 z-20 rounded-md bg-mk-primary-soft px-1.5 py-0.5 text-[6.5px] font-bold text-mk-accent sm:right-2.5 sm:top-2.5 sm:px-2 sm:text-[8px]">
                      Only {stock} left
                    </span>
                  )}

                  {product.images?.length > 0 ? (
                    <img
                      src={getImageUrl(product.images[0])}
                      alt={product.productName}
                      className="relative z-10 h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="relative z-10 flex flex-col items-center gap-1 text-mk-muted">
                      <ShoppingCart size={22} strokeWidth={1.5} />
                      <span className="text-[7px] sm:text-[8px]">No Image</span>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-linear-to-t from-mk-ink/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:h-14" />
                </div>

                {/* Product Info */}
                <div className="border-t border-mk-surface bg-mk-card px-1.5 py-1.5 transition-colors duration-300 group-hover:bg-mk-bg sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-[6.5px] font-bold uppercase tracking-wider text-mk-muted sm:text-[8px]">
                    {product.category?.categoryName || "Product"}
                  </p>

                  <h3 className="mt-1 line-clamp-2 min-h-8 text-[10px] font-bold leading-4 text-mk-ink transition-colors duration-300 group-hover:text-mk-primary-hover sm:min-h-10 sm:text-[12px] sm:leading-5">
                    {product.productName}
                  </h3>

                  {/* Rating */}
                  <div className="mt-1 flex items-center gap-1 sm:mt-1.5">
                    <span className="flex items-center gap-0.5 rounded bg-mk-success px-1 py-0.5 text-[7px] font-bold text-white sm:px-1.5 sm:text-[8px]">
                      {Number(product.rating || 0).toFixed(1)}
                      <Star
                        size={6}
                        fill="currentColor"
                        strokeWidth={2}
                        className="sm:h-1.75 sm:w-1.75"
                      />
                    </span>

                    {Number(product.soldCount || 0) > 0 && (
                      <>
                        <span className="h-0.5 w-0.5 rounded-full bg-mk-border" />
                        <span className="truncate text-[6.5px] font-medium text-mk-muted sm:text-[8px]">
                          {product.soldCount}+ sold
                        </span>
                      </>
                    )}
                  </div>

                  {/* Price */}
                  <div className="mt-1 flex items-baseline gap-1 sm:mt-1.5">
                    <span className="text-[12px] font-extrabold tracking-tight text-mk-ink sm:text-[14px]">
                      ₹{displayPrice.toLocaleString("en-IN")}
                    </span>

                    {hasDiscount && (
                      <>
                        <span className="text-[7px] text-mk-muted line-through sm:text-[9px]">
                          ₹{price.toLocaleString("en-IN")}
                        </span>

                        <span className="text-[6.5px] font-bold text-mk-success sm:text-[8px]">
                          {product.discount}% off
                        </span>
                      </>
                    )}
                  </div>

                  {/* Availability and View */}
                  <div className="mt-1 flex items-center justify-between border-t border-mk-surface pt-1 sm:mt-1.5 sm:pt-1.5">
                    <div className="flex items-center gap-0.5 sm:gap-1">
                      <span
                        className={`h-1 w-1 rounded-full sm:h-1.5 sm:w-1.5 ${
                          isLowStock ? "bg-mk-accent" : "bg-mk-success"
                        }`}
                      />

                      <span
                        className={`text-[6.5px] font-bold sm:text-[8px] ${
                          isLowStock ? "text-mk-accent" : "text-mk-success"
                        }`}
                      >
                        {isLowStock ? "Limited Stock" : "In Stock"}
                      </span>
                    </div>

                    <span className="flex items-center gap-0.5 text-[7px] font-bold text-mk-primary-hover transition-all duration-300 group-hover:gap-1 sm:text-[9px]">
                      View
                      <ChevronRight
                        size={9}
                        className="transition-transform duration-300 group-hover:translate-x-0.5 sm:h-2.5 sm:w-2.5"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
