import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Camera,
  PackageSearch,
  Search,
  ShoppingBag,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import BreadCrumb from "./BreadCrumb";
import { axiosInstance } from "../config/axiosConfig";
import { getImageUrl } from "../utils/imageUrl";

export default function ImageSearch() {
  const location = useLocation();
  const navigate = useNavigate();

  const image = location.state?.image;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [previewUrl, setPreviewUrl] = useState("");

  const items = [
    { title: "Products", link: "/products" },
    { title: "Image Search", link: null },
  ];

  useEffect(() => {
    if (!image) {
      setLoading(false);
      setError("Please upload or capture an image to search products.");
      return;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);

  useEffect(() => {
    const searchByImage = async () => {
      if (!image) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");
        setProducts([]);

        const formData = new FormData();
        formData.append("image", image);

        const res = await axiosInstance.post("/ai-image-search", formData);

        setProducts(res.data?.data || []);
      } catch (error) {
        console.log(
          "AI Image Search Error:",
          error.response?.data || error.message,
        );

        setError(
          error.response?.data?.message ||
            "Something went wrong while searching for similar products. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    };

    searchByImage();
  }, [image]);

  useEffect(() => {
    document.title = "AI Image Search | MineKart";

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const handleRetry = () => {
    if (image) {
      navigate("/image-search", {
        state: { image },
        replace: true,
      });
    } else {
      navigate("/");
    }
  };

  return (
    <div className="pb-10">
      <BreadCrumb items={items} />

      <main className="mx-auto w-full pt-5">
        {/* HEADER */}
        <div className="mb-5 flex flex-col gap-4 rounded-xl border border-mk-border bg-white p-3 shadow-[0_3px_12px_rgba(73,54,49,0.05)] sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-mk-primary-deep to-mk-primary text-white shadow-[0_4px_12px_rgba(125,23,28,0.15)]">
              <Camera size={19} />
            </div>

            <div className="min-w-0">
              <h1 className="text-sm font-extrabold tracking-tight text-mk-ink sm:text-base">
                AI Image Search
              </h1>
              <p className="mt-0.5 text-[10px] text-mk-muted sm:text-xs">
                Discover visually similar products on MineKart
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex h-9 items-center justify-center gap-2 rounded-lg bg-linear-to-r from-mk-primary-deep to-mk-primary px-4 text-[10px] font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 sm:text-xs"
          >
            <Camera size={14} />
            Search Another Image
          </button>
        </div>

        {/* SEARCHED IMAGE */}
        {previewUrl && (
          <div className="mb-6 flex flex-col gap-4 rounded-xl border border-mk-border bg-white p-3 shadow-[0_3px_12px_rgba(73,54,49,0.04)] sm:flex-row sm:items-center sm:p-4">
            <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-mk-bg sm:h-28 sm:w-32">
              <img
                src={previewUrl}
                alt="Uploaded search"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-mk-primary">
                Your uploaded image
              </p>

              <h2 className="mt-1 text-sm font-bold text-mk-ink">
                Finding similar products
              </h2>

              <p className="mt-1 text-[10px] leading-5 text-mk-muted">
                Our AI analyzes the visual features of your image to find
                matching products from MineKart.
              </p>
            </div>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <>
            <div className="mb-4 flex items-center gap-2">
              <RefreshCw size={15} className="animate-spin text-mk-primary" />
              <p className="text-xs font-bold text-mk-ink">
                AI is finding similar products...
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-5">
              {[...Array(12)].map((_, index) => (
                <div
                  key={index}
                  className="flex min-h-88 flex-col overflow-hidden rounded-xl border border-mk-border bg-white"
                >
                  <div className="h-44 shrink-0 animate-pulse bg-mk-primary-soft sm:h-48 lg:h-52" />

                  <div className="flex flex-1 flex-col bg-mk-card p-3">
                    <div className="h-2.5 w-16 animate-pulse rounded bg-mk-surface" />
                    <div className="mt-3 h-3.5 w-full animate-pulse rounded bg-mk-surface" />
                    <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded bg-mk-surface" />
                    <div className="mt-4 h-5 w-20 animate-pulse rounded bg-mk-primary-soft" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : error ? (
          /* ERROR */
          <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-mk-border bg-white px-5 text-center shadow-sm">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-mk-primary-soft text-mk-primary">
              <PackageSearch size={32} strokeWidth={1.5} />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-mk-ink">
              Image Search Failed
            </h2>

            <p className="mt-2 max-w-md text-xs leading-5 text-mk-muted">
              {error}
            </p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              {image && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-mk-primary-deep to-mk-primary px-5 py-2.5 text-xs font-bold text-white"
                >
                  <RefreshCw size={14} />
                  Try Again
                </button>
              )}

              <button
                type="button"
                onClick={() => navigate("/")}
                className="flex items-center justify-center gap-2 rounded-xl border border-mk-border bg-mk-card px-5 py-2.5 text-xs font-bold text-mk-muted"
              >
                <ArrowLeft size={14} />
                Go Home
              </button>
            </div>
          </section>
        ) : products.length === 0 ? (
          /* NO RESULTS */
          <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-mk-border bg-white px-5 text-center shadow-sm">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-mk-primary-soft text-mk-primary">
              <Search size={36} strokeWidth={1.4} />
            </div>

            <h2 className="mt-5 text-xl font-extrabold text-mk-ink">
              No Similar Products Found
            </h2>

            <p className="mt-2 max-w-md text-xs leading-5 text-mk-muted">
              We couldn't find visually similar products. Try uploading another
              image with a clearer view of the product.
            </p>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="mt-6 flex items-center gap-2 rounded-xl bg-linear-to-r from-mk-primary-deep to-mk-primary px-5 py-2.5 text-xs font-bold text-white"
            >
              <Camera size={14} />
              Search Another Image
            </button>
          </section>
        ) : (
          /* RESULTS */
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-mk-ink sm:text-base">
                  Similar Products
                </h2>
                <p className="mt-1 text-[10px] text-mk-muted">
                  Products visually matching your uploaded image
                </p>
              </div>

              <div className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-mk-border bg-white px-2.5">
                <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-mk-primary px-1 text-[8px] font-extrabold text-white">
                  {products.length}
                </span>
                <span className="text-[9px] font-bold text-mk-muted">
                  {products.length === 1 ? "Product" : "Products"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-5">
              {products.map((product) => {
                const isInactive =
                  product.status?.toLowerCase() === "inactive" ||
                  product.category?.status?.toLowerCase() === "inactive";

                const stock = Number(product.stock ?? 0);
                const isOutOfStock = stock <= 0;
                const isDisabled = isInactive || isOutOfStock;
                const isLowStock = !isDisabled && stock <= 5;

                const price = Number(product.price || 0);
                const discountPrice = Number(product.discountPrice || 0);

                const displayPrice =
                  discountPrice > 0 && discountPrice < price
                    ? discountPrice
                    : price;

                const hasDiscount =
                  Number(product.discount) > 0 &&
                  discountPrice > 0 &&
                  discountPrice < price;

                return (
                  <div
                    key={product._id}
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/product/${product._id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        navigate(`/product/${product._id}`);
                      }
                    }}
                    aria-label={`${product.productName}, ${isInactive ? "Currently Unavailable" : isOutOfStock ? "Out of Stock" : "View product"}`}
                    className={`group relative flex min-h-88 cursor-pointer flex-col overflow-hidden rounded-xl border transition-all duration-300 ${
                      isDisabled
                        ? "border-mk-border bg-mk-bg-admin shadow-[0_2px_8px_rgba(73,54,49,0.03)]"
                        : "border-mk-border bg-white shadow-[0_2px_10px_rgba(73,54,49,0.05)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(73,54,49,0.12)]"
                    }`}
                  >
                    <div
                      className={`relative flex h-44 shrink-0 items-center justify-center overflow-hidden p-3 sm:h-48 lg:h-52 ${
                        isDisabled ? "bg-mk-surface" : "bg-white"
                      }`}
                    >
                      {product.discount > 0 && (
                        <span className="absolute left-2 top-2 z-20 rounded-md bg-linear-to-r from-mk-primary-deep to-mk-primary px-2 py-0.5 text-[8px] font-extrabold text-white">
                          {product.discount}% OFF
                        </span>
                      )}

                      {isInactive ? (
                        <span className="absolute right-2 top-2 z-20 rounded-md border border-mk-border bg-mk-primary-soft px-2 py-0.5 text-[8px] font-bold text-mk-primary-hover">
                          Currently Unavailable
                        </span>
                      ) : isOutOfStock ? (
                        <span className="absolute right-2 top-2 z-20 rounded-md border border-mk-border bg-mk-primary-soft px-2 py-0.5 text-[8px] font-bold text-mk-primary-hover">
                          Out of Stock
                        </span>
                      ) : isLowStock ? (
                        <span className="absolute right-2 top-2 z-20 rounded-md bg-mk-primary-soft px-2 py-0.5 text-[8px] font-bold text-mk-accent">
                          Only {stock} left
                        </span>
                      ) : null}

                      {product.images?.[0] ? (
                        <img
                          src={getImageUrl(product.images[0])}
                          alt={product.productName}
                          className={`relative z-10 h-full w-full bg-white object-contain p-2 transition-all duration-300 ${
                            isDisabled
                              ? "scale-95 opacity-50 grayscale-35"
                              : "group-hover:scale-105"
                          }`}
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-mk-muted">
                          <PackageSearch size={27} strokeWidth={1.4} />
                          <span className="text-[9px] font-semibold">
                            No Image
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`flex flex-1 flex-col border-t px-3 py-3 ${
                        isDisabled
                          ? "border-mk-border bg-mk-bg-admin"
                          : "border-mk-surface bg-mk-card"
                      }`}
                    >
                      <p className="truncate text-[9px] font-bold uppercase tracking-[0.12em] text-mk-muted">
                        {product.category?.categoryName || "Product"}
                      </p>

                      <h3 className="mt-1 line-clamp-2 min-h-9 text-[12px] font-bold leading-4.5 text-mk-ink transition-colors group-hover:text-mk-primary-hover sm:text-[13px]">
                        {product.productName}
                      </h3>

                      <div className="mt-2 flex min-h-5 items-center gap-1.5">
                        <span
                          className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[8px] font-bold ${
                            isDisabled
                              ? "bg-mk-border-admin text-mk-muted"
                              : "bg-mk-success text-white"
                          }`}
                        >
                          {Number(product.rating || 0).toFixed(1)} ★
                        </span>

                        {product.soldCount > 0 && (
                          <span className="truncate text-[9px] text-mk-muted">
                            {product.soldCount}+ sold
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex min-h-6 flex-wrap items-baseline gap-x-1.5">
                        <span className="text-base font-extrabold text-mk-ink">
                          ₹{displayPrice.toLocaleString("en-IN")}
                        </span>

                        {hasDiscount && (
                          <>
                            <span className="text-[9px] text-mk-muted line-through">
                              ₹{price.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[9px] font-bold text-mk-success">
                              {product.discount}% off
                            </span>
                          </>
                        )}
                      </div>

                      <div className="mt-auto flex min-h-8 items-center justify-between border-t border-mk-surface pt-2.5">
                        <div className="flex min-w-0 items-center gap-1">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              isDisabled ? "bg-[#999]" : "bg-mk-success"
                            }`}
                          />
                          <span
                            className={`truncate text-[9px] font-semibold ${
                              isDisabled ? "text-[#888]" : "text-mk-success"
                            }`}
                          >
                            {isInactive
                              ? "Unavailable"
                              : isOutOfStock
                                ? "Out of Stock"
                                : isLowStock
                                  ? "Limited Stock"
                                  : "In Stock"}
                          </span>
                        </div>

                        <span className="flex shrink-0 items-center gap-0.5 text-[9px] font-bold text-mk-primary-hover transition-all group-hover:gap-1">
                          View
                          <ChevronRight size={11} strokeWidth={2.5} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
