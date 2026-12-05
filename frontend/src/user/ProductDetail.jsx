import { getImageUrl } from "../utils/imageUrl";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ShoppingCart,
  Star,
  Minus,
  Plus,
  Trash2,
  Truck,
  ShieldCheck,
  RotateCcw,
  BadgeCheck,
  Info,
  ChevronRight,
  Tag,
  AlertCircle,
  PackageCheck,
  XCircle,
  PackageOpen,
  Sparkles,
} from "lucide-react";
import { useUser } from "../context/userProvider";
import { useCart } from "../context/CartProvider";
import { axiosInstance } from "../config/axiosConfig";
import BreadCrumb from "./BreadCrumb";
import ReviewSection from "./ReviewSection";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { user, setShowLogin } = useUser();
  const { cart, addToCart, increaseCartItem, decreaseCartItem } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedSize, setSelectedSize] = useState("");

  const [quantity, setQuantity] = useState(0);
  const [cartUpdating, setCartUpdating] = useState(false);

  // Separate loading states
  const [loading, setLoading] = useState(true);
  const [relatedLoading, setRelatedLoading] = useState(false);

  const [toast, setToast] = useState("");

  // Product Status
  const isProductInactive = product?.status === "Inactive";
  const isCategoryInactive = product?.category?.status === "Inactive";
  const isInactive = isProductInactive || isCategoryInactive;
  const isOutOfStock = product?.stock <= 0;
  const isDisabled = isInactive || isOutOfStock;
  const disabledMessage = isInactive ? "Currently Unavailable" : "Out of Stock";

  const hasDiscount =
    product && product.discount > 0 && product.price > product.discountPrice;
  const displayPrice =
    product?.discountPrice > 0 ? product.discountPrice : product?.price || 0;

  // Toast
  const showToast = (message) => {
    setToast(message);

    setTimeout(() => {
      setToast("");
    }, 2500);
  };

  // Get related products
  const getRelatedProducts = async (subCategoryId) => {
    try {
      setRelatedLoading(true);
      setRelatedProducts([]);

      const res = await axiosInstance.get(
        `/product/related/${subCategoryId}/${id}`,
      );

      setRelatedProducts(res.data?.data || []);
    } catch (error) {
      console.error(
        "Get related products error:",
        error.response?.data || error.message,
      );

      setRelatedProducts([]);
    } finally {
      setRelatedLoading(false);
    }
  };

  // Get Product
  const getProduct = async () => {
    try {
      setLoading(true);
      setRelatedLoading(false);
      setRelatedProducts([]);

      const res = await axiosInstance.get(`/product/${id}`);

      const data = res.data?.data;

      if (!data) {
        setProduct(null);
        return;
      }

      setProduct(data);

      // Track viewed product for logged-in customer
      if (user) {
        axiosInstance
          .post("/product-view-history", {
            productId: data._id,
          })
          .catch((error) => {
            console.error(
              "Track product view error:",
              error.response?.data || error.message,
            );
          });
      }

      if (data.images?.length > 0) {
        setSelectedImage(data.images[0]);
      } else {
        setSelectedImage("");
      }

      setSelectedSize("");

      // Related products loading starts independently
      if (data.subCategory?._id) {
        getRelatedProducts(data.subCategory._id);
      } else {
        setRelatedProducts([]);
        setRelatedLoading(false);
      }

      document.title = `${data.productName} | MineKart`;

      setLoading(false);
    } catch (error) {
      console.error(
        "Get product error:",
        error.response?.data || error.message,
      );

      setProduct(null);
      setRelatedProducts([]);
      setRelatedLoading(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    getProduct();
  }, [id]);

  // Cart Quantity Sync
  useEffect(() => {
    if (!cart?.items || !product || cartUpdating) return;

    const cartItem = cart.items.find(
      (item) =>
        item.productId?._id?.toString() === product._id?.toString() &&
        item.size === (selectedSize || null),
    );

    if (cartItem) {
      setQuantity(cartItem.quantity);
    } else {
      setQuantity(0);
    }
  }, [cart, product, selectedSize, cartUpdating]);

  // Add Product
  const addProductToCart = async () => {
    if (isDisabled) {
      showToast(
        isInactive
          ? "This product is currently unavailable."
          : "This product is out of stock.",
      );
      return;
    }

    if (!user) {
      setShowLogin(true);
      return;
    }

    if (product.sizes?.length > 0 && !selectedSize) {
      showToast("Please select a size before adding to cart.");
      return;
    }

    setQuantity(1);
    setCartUpdating(true);

    try {
      const res = await addToCart({
        productId: product._id,
        quantity: 1,
        size: selectedSize || null,
      });

      if (!res?.success) {
        setQuantity(0);
        showToast(res?.message || "Unable to add product to cart.");
      }
    } catch (error) {
      setQuantity(0);
      console.log("Add to cart error:", error);
      showToast("Something went wrong. Please try again.");
    } finally {
      setCartUpdating(false);
    }
  };

  // Increase Quantity
  const increaseQuantity = async () => {
    if (isDisabled || cartUpdating) return;

    if (quantity >= product.stock) {
      showToast("Maximum available stock reached.");
      return;
    }

    setQuantity((prev) => prev + 1);
    setCartUpdating(true);

    try {
      const res = await increaseCartItem({
        productId: product._id,
        size: selectedSize || null,
      });

      if (!res?.success) {
        setQuantity((prev) => Math.max(prev - 1, 0));
        showToast(res?.message || "Unable to increase quantity.");
      }
    } catch (error) {
      setQuantity((prev) => Math.max(prev - 1, 0));
      console.log("Increase quantity error:", error);
      showToast("Something went wrong. Please try again.");
    } finally {
      setCartUpdating(false);
    }
  };

  // Decrease Quantity
  const decreaseQuantity = async () => {
    if (quantity <= 0 || cartUpdating) return;

    setQuantity((prev) => Math.max(prev - 1, 0));
    setCartUpdating(true);

    try {
      const res = await decreaseCartItem({
        productId: product._id,
        size: selectedSize || null,
      });

      if (!res?.success) {
        setQuantity((prev) => prev + 1);
        showToast(res?.message || "Unable to decrease quantity.");
      }
    } catch (error) {
      setQuantity((prev) => prev + 1);
      console.log("Decrease quantity error:", error);
      showToast("Something went wrong. Please try again.");
    } finally {
      setCartUpdating(false);
    }
  };

  const itemss = [
    {
      title: "...",
      link: null,
    },
  ];

  // Main Product Shimmer
  if (loading) {
    return (
      <div className="min-h-screen bg-mk-bg">
        <BreadCrumb items={itemss} />
        <div className="mx-auto w-full pb-10 pt-5 ">
          {/* Main Product Shimmer */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[53%_47%]">
            {/* Image Shimmer */}
            <div className="overflow-hidden rounded-2xl border border-mk-border bg-white shadow-[0_5px_20px_rgba(73,54,49,0.06)]">
              <div className="p-3 sm:p-4">
                <div className="flex flex-col gap-4 sm:flex-row">
                  {/* Thumbnails */}
                  <div className="order-2 flex gap-3 overflow-hidden sm:order-1 sm:w-19 sm:flex-col">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-17 w-17 shrink-0 animate-pulse rounded-xl bg-mk-disabled-bg"
                      />
                    ))}
                  </div>

                  {/* Main Image */}
                  <div className="order-1 flex min-h-95 flex-1 animate-pulse items-center justify-center rounded-xl bg-mk-surface sm:min-h-127">
                    <div className="flex h-56 w-56 items-center justify-center rounded-2xl sm:h-72 sm:w-72">
                      <PackageOpen
                        size={64}
                        strokeWidth={1.4}
                        className="text-mk-muted sm:size-30"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Information Shimmer */}
            <div className="overflow-hidden rounded-2xl border border-mk-border bg-mk-card p-5 shadow-[0_5px_20px_rgba(73,54,49,0.06)] sm:p-6 lg:p-7">
              <div className="animate-pulse">
                {/* Category */}
                <div className="h-6 w-24 rounded-lg bg-mk-border" />

                {/* Product name */}
                <div className="mt-4 h-7 w-4/5 rounded bg-mk-border" />
                <div className="mt-2 h-7 w-3/5 rounded bg-mk-disabled-bg" />

                {/* Brand */}
                <div className="mt-5 flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-mk-border" />
                  <div className="h-3 w-32 rounded bg-mk-disabled-bg" />
                </div>

                {/* Rating */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="h-7 w-16 rounded-lg bg-mk-border" />
                  <div className="h-3 w-28 rounded bg-mk-disabled-bg" />
                </div>

                <div className="my-5 h-px bg-mk-border" />

                {/* Price */}
                <div className="rounded-2xl border border-mk-border bg-mk-bg p-4">
                  <div className="h-8 w-28 rounded bg-mk-border" />
                  <div className="mt-3 h-3 w-40 rounded bg-mk-disabled-bg" />
                </div>

                {/* Description */}
                <div className="mt-6">
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-mk-border" />
                    <div className="h-4 w-32 rounded bg-mk-border" />
                  </div>

                  <div className="rounded-xl border border-mk-border bg-mk-bg p-4">
                    <div className="h-3 w-full rounded bg-mk-disabled-bg" />
                    <div className="mt-2 h-3 w-11/12 rounded bg-mk-disabled-bg" />
                    <div className="mt-2 h-3 w-3/4 rounded bg-mk-disabled-bg" />
                  </div>
                </div>

                {/* Stock */}
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-mk-border bg-mk-bg p-3.5">
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-mk-border" />
                  <div className="flex-1">
                    <div className="h-3 w-32 rounded bg-mk-border" />
                    <div className="mt-2 h-2.5 w-48 rounded bg-mk-disabled-bg" />
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="h-12 rounded-xl bg-mk-border" />
                  <div className="h-12 rounded-xl bg-mk-border" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Product not found
  if (!product) {
    return (
      <div className="min-h-screen bg-mk-bg">
        <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-5 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-mk-disabled-bg text-mk-disabled">
            <XCircle size={30} strokeWidth={1.6} />
          </div>

          <h1 className="mt-5 text-xl font-extrabold text-mk-ink">
            Product Not Found
          </h1>

          <p className="mt-2 text-sm leading-6 text-mk-muted">
            This product may have been removed or is no longer available.
          </p>

          <Link
            to="/"
            className="mt-5 rounded-xl bg-linear-to-r from-mk-primary-deep to-mk-primary px-5 py-2.5 text-xs font-bold text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const items = [
    {
      title: "Products",
      link: "/products",
    },
    {
      title: product.category?.categoryName,
      link: `/category/${product.category?._id}/products`,
    },
    {
      title: product.subCategory?.subCategoryName,
      link: null,
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-5 z-9999 animate-[slideIn_0.3s_ease-out] sm:right-5">
          <div className="flex max-w-xs items-center gap-3 rounded-xl border border-mk-border bg-mk-card px-4 py-3 shadow-[0_10px_30px_rgba(73,54,49,0.18)]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mk-primary-soft">
              <Info size={16} className="text-mk-accent" />
            </div>

            <p className="text-xs font-semibold text-mk-ink">{toast}</p>
          </div>
        </div>
      )}

      <BreadCrumb items={items} />

      <section className="mx-auto w-full pb-10 pt-5">
        {/* MAIN PRODUCTS */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[53%_47%]">
          {/* LEFT - IMAGES */}

          <div
            className={`self-start overflow-hidden rounded-2xl border shadow-[0_5px_20px_rgba(73,54,49,0.06)] max-sm:h-140 lg:sticky lg:top-28 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-white"}`}
          >
            <div className="p-3 sm:p-4 max-sm:h-full">
              <div className="flex flex-col gap-4 sm:flex-row max-sm:h-full max-sm:gap-3">
                {/* THUMBNAILS */}
                <div className="relative z-40 order-2 flex shrink-0 gap-3 overflow-x-auto px-1 pb-1 touch-pan-x overscroll-x-contain scrollbar-thin scrollbar-thumb-mk-border scrollbar-track-mk-primary-soft hover:scrollbar-thumb-mk-primary sm:order-1 sm:w-19 sm:flex-col sm:overflow-visible sm:px-0 sm:pb-0 max-sm:shrink-0 max-sm:[&::-webkit-scrollbar]:h-1.5 max-sm:[&::-webkit-scrollbar-track]:rounded-full max-sm:[&::-webkit-scrollbar-track]:bg-mk-primary-soft max-sm:[&::-webkit-scrollbar-thumb]:rounded-full max-sm:[&::-webkit-scrollbar-thumb]:bg-mk-border max-sm:hover:[&::-webkit-scrollbar-thumb]:bg-mk-primary">
                  {product.images?.map((image, index) => {
                    const selected = selectedImage === image;

                    return (
                      <button
                        key={index}
                        type="button"
                        onMouseEnter={() => setSelectedImage(image)}
                        onPointerDown={() => setSelectedImage(image)}
                        onClick={() => setSelectedImage(image)}
                        className={`group relative flex h-17 w-17 shrink-0 touch-manipulation select-none items-center justify-center overflow-hidden rounded-xl border p-2.5 transition-all duration-200 ${
                          isDisabled
                            ? "cursor-not-allowed border-mk-disabled-bg bg-mk-disabled-bg"
                            : selected
                              ? "border-mk-primary bg-mk-primary-soft shadow-sm ring-1 ring-mk-primary/20"
                              : "border-mk-border bg-white hover:border-mk-border hover:shadow-sm"
                        }`}
                      >
                        <img
                          src={getImageUrl(image)}
                          alt={`${product.productName} ${index + 1}`}
                          draggable="false"
                          className={`pointer-events-none h-full w-full object-contain transition-transform duration-300 ${isDisabled ? "grayscale opacity-50" : "group-hover:scale-105"}`}
                        />

                        {!isDisabled && selected && (
                          <span className="pointer-events-none absolute bottom-0.5 left-1/2 h-0.5 w-7 -translate-x-1/2 rounded-full bg-mk-primary" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* MAIN IMAGE */}
                <div
                  className={`relative order-1 flex min-h-95 flex-1 items-center justify-center overflow-hidden rounded-xl p-5 sm:min-h-127 sm:p-8 max-sm:min-h-0 max-sm:flex-1 ${isDisabled ? "bg-mk-surface" : "bg-white"}`}
                >
                  <div
                    className={`pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary/3"}`}
                  />

                  <div
                    className={`pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-accent/[0.035]"}`}
                  />

                  {selectedImage ? (
                    <img
                      src={getImageUrl(selectedImage)}
                      alt={product.productName}
                      className={`relative z-10 max-h-118 w-full object-contain transition-transform duration-500 max-sm:max-h-full ${isDisabled ? "grayscale opacity-50" : "hover:scale-[1.035]"}`}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-mk-disabled">
                      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-mk-disabled-bg">
                        <Info size={24} />
                      </div>

                      <p className="text-sm font-medium">No image available</p>
                    </div>
                  )}

                  {/* Disabled Overlay */}
                  {isDisabled && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-mk-disabled-bg/45">
                      <div className="flex items-center gap-2 rounded-xl border border-mk-border-admin bg-mk-disabled-bg/95 px-4 py-2.5 shadow-sm">
                        {isInactive ? (
                          <XCircle size={17} className="text-mk-disabled" />
                        ) : (
                          <PackageCheck
                            size={17}
                            className="text-mk-disabled"
                          />
                        )}

                        <span className="text-xs font-extrabold text-mk-disabled">
                          {disabledMessage}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Image Counter */}
                  {product.images?.length > 0 && (
                    <div className="absolute bottom-4 right-4 z-30 rounded-lg border border-mk-border bg-white px-2.5 py-1.5 text-[10px] font-bold text-mk-muted shadow-sm">
                      {product.images.findIndex(
                        (image) => image === selectedImage,
                      ) + 1}{" "}
                      / {product.images.length}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT - INFORMATION */}
          <div
            className={`overflow-hidden rounded-2xl border p-5 shadow-[0_5px_20px_rgba(73,54,49,0.06)] sm:p-6 lg:p-7 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-mk-card"}`}
          >
            {/* STATUS */}
            {isDisabled && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-mk-disabled-bg bg-mk-success-soft px-3.5 py-3">
                <AlertCircle size={17} className="shrink-0 text-mk-disabled" />

                <div>
                  <p className="text-xs font-extrabold text-mk-muted-admin">
                    {isInactive
                      ? "Product currently unavailable"
                      : "Product out of stock"}
                  </p>

                  <p className="mt-0.5 text-[10px] text-mk-disabled">
                    {isCategoryInactive
                      ? "This product belongs to an inactive category and cannot be purchased."
                      : isProductInactive
                        ? "This product is currently unavailable for purchase."
                        : "This product is temporarily out of stock."}
                  </p>
                </div>
              </div>
            )}

            {/* PRODUCT HEADER */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${isDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-primary-soft text-mk-primary-hover"}`}
                >
                  {product.category?.categoryName}
                </span>

                {product.isOffer && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-extrabold ${isDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-primary text-white"}`}
                  >
                    <Tag size={11} />
                    SPECIAL OFFER
                  </span>
                )}
              </div>

              <h1
                className={`mt-3 text-xl font-extrabold leading-7 tracking-tight sm:text-2xl lg:text-[27px] lg:leading-9 ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
              >
                {product.productName}
              </h1>
            </div>

            {/* BRAND */}
            {product.brand?.brandName && (
              <div className="mt-3 flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary-soft"}`}
                >
                  <BadgeCheck
                    size={15}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary"
                    }
                  />
                </div>

                <p
                  className={`text-xs ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  Brand:{" "}
                  <span
                    className={`font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                  >
                    {product.brand.brandName}
                  </span>
                </p>
              </div>
            )}

            {/* RATING */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold shadow-sm ${isDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-primary-hover text-white"}`}
              >
                <Star size={13} fill="currentColor" strokeWidth={2} />
                <span>{product.rating || "0.0"}</span>
              </div>

              <span
                className={`text-xs ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
              >
                Customer Rating
              </span>

              {product.soldCount > 0 && (
                <>
                  <span
                    className={`h-1 w-1 rounded-full ${isDisabled ? "bg-mk-border-admin" : "bg-mk-border-admin"}`}
                  />

                  <span
                    className={`text-xs font-medium ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                  >
                    {product.soldCount}+ sold
                  </span>
                </>
              )}
            </div>

            <div
              className={`my-5 h-px ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-border"}`}
            />

            {/* PRICE */}
            <div
              className={`rounded-2xl border p-4 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-linear-to-br from-mk-card to-mk-bg"}`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`text-2xl font-extrabold tracking-tight ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                >
                  ₹{displayPrice.toLocaleString("en-IN")}
                </span>

                {hasDiscount && (
                  <>
                    <span
                      className={`text-sm line-through ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                    >
                      ₹{product.price?.toLocaleString("en-IN")}
                    </span>

                    <span
                      className={`rounded-lg px-2 py-1 text-[10px] font-bold ${isDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-primary-hover text-white"}`}
                    >
                      {product.discount}% OFF
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2 flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${isDisabled ? "bg-mk-subtle" : "bg-mk-success"}`}
                />

                <p
                  className={`text-[11px] ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  Inclusive of all taxes
                </p>
              </div>
            </div>

            {/* DESCRIPTION */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-lg ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary-soft"}`}
                >
                  <Info
                    size={15}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary"
                    }
                  />
                </div>

                <h2
                  className={`text-sm font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                >
                  About this product
                </h2>
              </div>

              <div
                className={`rounded-xl border p-3.5 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-mk-bg"}`}
              >
                <p
                  className={`text-xs leading-5 ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  {product.description || "No description available."}
                </p>
              </div>
            </div>

            {/* SIZE */}
            {product.sizes?.length > 0 && (
              <div className="mt-6">
                <div className="mb-3">
                  <h2
                    className={`text-sm font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                  >
                    Select Size
                  </h2>

                  <p
                    className={`mt-0.5 text-[11px] ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                  >
                    Choose your preferred size
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {product.sizes.map((size) => {
                    const selected = selectedSize === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setSelectedSize(size)}
                        className={`flex h-10 min-w-14 items-center justify-center rounded-xl border px-4 text-xs font-bold transition-all duration-300 ${
                          isDisabled
                            ? "cursor-not-allowed border-mk-disabled-bg bg-mk-success-soft text-mk-subtle"
                            : selected
                              ? "border-mk-primary-hover bg-linear-to-r from-mk-primary-deep to-mk-primary text-white shadow-md shadow-mk-primary-hover/20"
                              : "border-mk-border bg-white text-mk-ink hover:border-mk-border hover:bg-mk-primary-soft hover:text-mk-primary-hover"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                {!isDisabled && !selectedSize && (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-mk-border bg-mk-bg px-3 py-2">
                    <Info size={13} className="shrink-0 text-mk-accent" />

                    <p className="text-[11px] text-mk-warning">
                      Please select a size before adding to cart.
                    </p>
                  </div>
                )}

                {!isDisabled && selectedSize && (
                  <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-mk-border bg-mk-primary-soft px-3 py-2">
                    <div className="flex h-4 w-4 items-center justify-center rounded-full bg-mk-primary-hover text-[9px] font-bold text-white">
                      ✓
                    </div>

                    <p className="text-[11px] font-medium text-mk-muted">
                      Selected Size:{" "}
                      <span className="font-bold text-mk-primary-hover">
                        {selectedSize}
                      </span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STOCK STATUS */}
            <div
              className={`mt-5 flex items-center gap-3 rounded-xl border p-3.5 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-mk-bg"}`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${isDisabled ? "bg-mk-disabled-bg" : "bg-white"}`}
              >
                {isDisabled ? (
                  <AlertCircle size={18} className="text-mk-disabled" />
                ) : (
                  <Truck
                    size={18}
                    strokeWidth={2}
                    className="text-mk-primary-hover"
                  />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={`text-xs font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                  >
                    {isInactive
                      ? "Currently unavailable"
                      : isOutOfStock
                        ? "Out of stock"
                        : "Delivery available"}
                  </p>

                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${isDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-success-soft text-mk-success"}`}
                  >
                    {isInactive
                      ? "UNAVAILABLE"
                      : isOutOfStock
                        ? "OUT OF STOCK"
                        : "AVAILABLE"}
                  </span>
                </div>

                <p
                  className={`mt-0.5 text-[11px] leading-4 ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  {isDisabled
                    ? "This product cannot be purchased right now."
                    : product.deliveryInfo ||
                      "Fast and reliable delivery available."}
                </p>
              </div>
            </div>

            {/* WARRANTY */}
            {product.warrantyType !== "No Warranty" && (
              <div
                className={`mt-3 flex items-center gap-3 rounded-xl border px-3.5 py-3 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-mk-bg"}`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${isDisabled ? "bg-mk-disabled-bg" : "bg-white"}`}
                >
                  <ShieldCheck
                    size={17}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary-deep"
                    }
                  />
                </div>

                <div>
                  <p
                    className={`text-[11px] ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                  >
                    Warranty
                  </p>

                  <p
                    className={`mt-0.5 text-xs font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                  >
                    {product.warrantyType}
                    {product.warrantyDuration &&
                      ` • ${product.warrantyDuration}`}
                  </p>
                </div>
              </div>
            )}

            {/* RETURN POLICY */}
            {product.returnPolicy && (
              <div
                className={`mt-3 flex items-center gap-3 rounded-xl border px-3.5 py-3 ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-mk-bg"}`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${isDisabled ? "bg-mk-disabled-bg" : "bg-white"}`}
                >
                  <RotateCcw
                    size={17}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary-hover"
                    }
                  />
                </div>

                <div>
                  <p
                    className={`text-[11px] ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                  >
                    Return Policy
                  </p>

                  <p
                    className={`mt-0.5 text-xs font-bold ${isDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                  >
                    {product.returnPolicy}
                  </p>
                </div>
              </div>
            )}

            {/* ACTIONS */}
            <div className="mt-10 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Continue Shopping */}
              <button
                type="button"
                onClick={() => navigate("/")}
                className="group flex h-12 w-full items-center justify-between rounded-xl border border-mk-border bg-linear-to-r from-mk-card to-mk-primary-soft px-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-mk-border hover:shadow-md"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-mk-primary-deep to-mk-primary text-white shadow-sm">
                    <ShoppingCart size={16} strokeWidth={2.2} />
                  </div>

                  <p className="truncate text-xs font-extrabold text-mk-ink">
                    Continue Shopping
                  </p>
                </div>

                <ChevronRight
                  size={16}
                  className="text-mk-primary-hover transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>

              {/* CART */}
              <div className="w-full">
                {isDisabled ? (
                  <button
                    type="button"
                    disabled
                    className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-mk-disabled-bg bg-mk-disabled-bg px-5 text-sm font-bold text-mk-disabled"
                  >
                    {isInactive ? (
                      <XCircle size={18} />
                    ) : (
                      <PackageCheck size={18} />
                    )}

                    <span>
                      {isInactive ? "Currently Unavailable" : "Out of Stock"}
                    </span>
                  </button>
                ) : quantity === 0 ? (
                  <button
                    type="button"
                    onClick={addProductToCart}
                    className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-mk-primary-deep via-mk-primary-hover to-mk-primary px-5 text-sm font-bold text-white shadow-lg shadow-mk-primary-deep/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-mk-primary-deep/25 active:scale-[0.98]"
                  >
                    <ShoppingCart
                      size={18}
                      strokeWidth={2.2}
                      className="transition-transform duration-300 group-hover:-translate-x-0.5"
                    />

                    <span>Add to cart</span>
                  </button>
                ) : (
                  <div className="flex h-12 w-full items-center overflow-hidden rounded-xl border border-mk-border bg-mk-bg shadow-sm">
                    <button
                      type="button"
                      onClick={decreaseQuantity}
                      disabled={cartUpdating}
                      className="flex h-full w-14 shrink-0 items-center justify-center border-r border-mk-border text-mk-ink transition-all duration-200 hover:bg-mk-danger-soft hover:text-mk-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {quantity === 1 ? (
                        <Trash2 size={18} strokeWidth={2.2} />
                      ) : (
                        <Minus size={19} strokeWidth={2.5} />
                      )}
                    </button>
                    <div className="flex h-full flex-1 items-center justify-center">
                      {cartUpdating ? (
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-mk-border-admin border-t-mk-primary-hover" />
                      ) : (
                        <span className="text-sm font-bold text-mk-ink">
                          {quantity} in cart
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={increaseQuantity}
                      disabled={quantity >= product.stock || cartUpdating}
                      className="flex h-full w-14 shrink-0 items-center justify-center border-l border-mk-border text-mk-ink transition-all duration-200 hover:bg-mk-danger-soft hover:text-mk-primary-hover disabled:cursor-not-allowed disabled:bg-mk-disabled-bg disabled:text-mk-subtle disabled:opacity-100"
                    >
                      <Plus size={19} strokeWidth={2.5} />
                    </button>
                  </div>
                )}

                {/* Stock */}
                <div className="mt-2 flex h-4 items-center justify-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${isDisabled ? "bg-mk-subtle" : product.stock <= 5 ? "bg-mk-accent" : "bg-mk-success"}`}
                  />

                  <p
                    className={`text-[11px] ${isDisabled ? "text-mk-subtle" : product.stock <= 5 ? "text-mk-accent" : "text-mk-muted"}`}
                  >
                    {isInactive
                      ? "Product unavailable"
                      : isOutOfStock
                        ? "No stock available"
                        : product.stock <= 5
                          ? `Only ${product.stock} items left`
                          : `${product.stock} items available`}
                  </p>
                </div>
              </div>
            </div>

            {/* BENEFITS */}
            <div
              className={`mt-5 grid grid-cols-3 overflow-hidden rounded-xl border ${isDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-border bg-white"}`}
            >
              <div className="flex flex-col items-center justify-center px-2 py-3.5 text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary-soft"}`}
                >
                  <RotateCcw
                    size={15}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary-hover"
                    }
                  />
                </div>

                <p
                  className={`mt-1.5 text-[10px] font-semibold ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  Easy Returns
                </p>
              </div>

              <div
                className={`flex flex-col items-center justify-center border-x px-2 py-3.5 text-center ${isDisabled ? "border-mk-disabled-bg" : "border-mk-border"}`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary-soft"}`}
                >
                  <ShieldCheck
                    size={15}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary-hover"
                    }
                  />
                </div>

                <p
                  className={`mt-1.5 text-[10px] font-semibold ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  Secure Payment
                </p>
              </div>

              <div className="flex flex-col items-center justify-center px-2 py-3.5 text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${isDisabled ? "bg-mk-disabled-bg" : "bg-mk-primary-soft"}`}
                >
                  <BadgeCheck
                    size={15}
                    strokeWidth={2}
                    className={
                      isDisabled ? "text-mk-subtle" : "text-mk-primary-hover"
                    }
                  />
                </div>

                <p
                  className={`mt-1.5 text-[10px] font-semibold ${isDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                >
                  Genuine Product
                </p>
              </div>
            </div>
          </div>
        </div>

        <ReviewSection product={product} />

        {/* RELATED PRODUCTS */}
        {relatedLoading && (
          <section className="mt-10 border-t border-mk-border pt-8 sm:mt-12 sm:pt-10">
            {/* Related Header Shimmer */}
            <div className="mb-5 flex items-end justify-between gap-4 animate-pulse">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                  <div className="h-1.5 w-8 rounded-full bg-mk-border" />

                  <div className="h-3 w-28 rounded bg-mk-border" />
                </div>

                <div className="h-6 w-72 max-w-full rounded bg-mk-border" />

                <div className="mt-2 h-3 w-56 rounded bg-mk-disabled-bg" />
              </div>

              <div className="h-7 w-20 shrink-0 rounded-md bg-mk-border" />
            </div>

            {/* Related Cards Shimmer */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-mk-border bg-white shadow-[0_2px_8px_rgba(73,54,49,0.05)]"
                >
                  {/* Image */}
                  <div className="flex h-44 animate-pulse items-center justify-center bg-mk-surface p-3 sm:h-48 lg:h-52"></div>

                  {/* Info */}
                  <div className="animate-pulse border-t border-mk-surface bg-mk-card px-3 py-3">
                    <div className="h-2.5 w-16 rounded bg-mk-border" />

                    <div className="mt-2 h-3.5 w-full rounded bg-mk-border" />
                    <div className="mt-1.5 h-3.5 w-4/5 rounded bg-mk-disabled-bg" />

                    <div className="mt-2.5 flex items-center gap-1.5">
                      <div className="h-4 w-10 rounded bg-mk-border" />
                      <div className="h-2.5 w-14 rounded bg-mk-disabled-bg" />
                    </div>

                    <div className="mt-2.5 h-5 w-20 rounded bg-mk-border" />

                    <div className="mt-2.5 flex items-center justify-between border-t border-mk-surface pt-2.5">
                      <div className="h-2.5 w-14 rounded bg-mk-disabled-bg" />
                      <div className="h-2.5 w-10 rounded bg-mk-border" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Products Data */}
        {!relatedLoading && relatedProducts.length > 0 && (
          <section className="mt-10 border-t border-mk-border pt-8 sm:mt-12 sm:pt-10">
            <div className="mb-4 flex items-end justify-between gap-2 sm:mb-6 sm:gap-4">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-1.5 sm:mb-2 sm:gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mk-primary-soft text-mk-primary-hover sm:h-8 sm:w-8 sm:rounded-lg">
                    <Sparkles
                      size={13}
                      strokeWidth={2}
                      className="sm:h-4 sm:w-4"
                    />
                  </span>

                  <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-mk-muted sm:text-xs sm:tracking-[0.16em]">
                    You may also like
                  </span>
                </div>

                <h2 className="truncate text-lg font-extrabold tracking-tight text-mk-ink sm:text-2xl">
                  More from{" "}
                  {product.subCategory?.subCategoryName || "Similar Products"}
                </h2>

                <p className="mt-0.5 text-[10px] text-mk-muted sm:mt-1 sm:text-sm">
                  Explore similar products you may like
                </p>
              </div>

              <span className="shrink-0 rounded-md border border-mk-border bg-mk-card px-2 py-1.5 text-[8px] font-bold text-mk-muted sm:rounded-lg sm:px-3 sm:text-xs">
                {relatedProducts.length} Products
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 xl:gap-4">
              {relatedProducts.map((item) => {
                const itemStock = Number(item.stock ?? 0);

                const itemInactive =
                  item.status?.toLowerCase() === "inactive" ||
                  item.category?.status?.toLowerCase() === "inactive";

                const itemOutOfStock = itemStock <= 0;
                const itemDisabled = itemInactive || itemOutOfStock;
                const itemLowStock = !itemDisabled && itemStock <= 5;

                const itemPrice = Number(item.price || 0);
                const itemDiscountPrice = Number(item.discountPrice || 0);

                const itemHasDiscount =
                  Number(item.discount || 0) > 0 &&
                  itemPrice > itemDiscountPrice &&
                  itemDiscountPrice > 0;

                const itemDisplayPrice = itemHasDiscount
                  ? itemDiscountPrice
                  : itemPrice;

                const card = (
                  <>
                    {/* Image */}
                    <div
                      className={`relative flex aspect-square items-center justify-center overflow-hidden p-2 sm:p-3 ${itemDisabled ? "bg-mk-disabled-bg" : "bg-white"}`}
                    >
                      {!itemDisabled && (
                        <div className="absolute -right-7 -top-7 h-20 w-20 rounded-full bg-mk-primary/5 transition-transform duration-500 group-hover:scale-150 sm:-right-8 sm:-top-8 sm:h-24 sm:w-24" />
                      )}

                      {/* Discount */}
                      {itemHasDiscount && (
                        <span
                          className={`absolute left-1.5 top-1.5 z-20 rounded-md px-1.5 py-0.5 text-[6.5px] font-extrabold shadow-sm sm:left-2.5 sm:top-2.5 sm:px-2 sm:text-[8px] ${
                            itemDisabled
                              ? "bg-linear-to-r from-mk-disabled to-mk-subtle text-white"
                              : "bg-linear-to-r from-mk-primary-deep to-mk-primary text-white"
                          }`}
                        >
                          {item.discount}% OFF
                        </span>
                      )}

                      {/* Status */}
                      {itemInactive ? (
                        <span className="absolute right-1.5 top-1.5 z-20 max-w-[65%] rounded-md border border-mk-border bg-mk-primary-soft px-1.5 py-0.5 text-[6.5px] font-bold text-mk-primary-hover sm:right-2.5 sm:top-2.5 sm:px-2 sm:text-[8px]">
                          Currently Unavailable
                        </span>
                      ) : itemOutOfStock ? (
                        <span className="absolute right-1.5 top-1.5 z-20 rounded-md border border-mk-border bg-mk-primary-soft px-1.5 py-0.5 text-[6.5px] font-bold text-mk-primary-hover sm:right-2.5 sm:top-2.5 sm:px-2 sm:text-[8px]">
                          Out of Stock
                        </span>
                      ) : itemLowStock ? (
                        <span className="absolute right-1.5 top-1.5 z-20 rounded-md bg-mk-primary-soft px-1.5 py-0.5 text-[6.5px] font-bold text-mk-accent sm:right-2.5 sm:top-2.5 sm:px-2 sm:text-[8px]">
                          Only {itemStock} left
                        </span>
                      ) : null}

                      {/* Product Image */}
                      {item.images?.length > 0 ? (
                        <img
                          src={getImageUrl(item.images[0])}
                          alt={item.productName}
                          className={`relative z-10 h-full w-full object-contain ${itemDisabled ? "grayscale opacity-45" : "transition-transform duration-500 group-hover:scale-105"}`}
                        />
                      ) : (
                        <div
                          className={`relative z-10 flex flex-col items-center gap-1 ${itemDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                        >
                          <ShoppingCart
                            size={22}
                            strokeWidth={1.5}
                            className="sm:h-6 sm:w-6"
                          />
                          <span className="text-[7px] sm:text-[8px]">
                            No Image
                          </span>
                        </div>
                      )}

                      {/* Bottom Glow */}
                      {!itemDisabled && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 bg-linear-to-t from-mk-ink/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:h-14" />
                      )}

                      {/* Offer */}
                      {item.isOffer && (
                        <span
                          className={`absolute bottom-2 left-2 z-20 flex items-center gap-1 rounded-md px-1.5 py-1 text-[7px] font-bold sm:bottom-2.5 sm:left-2.5 sm:px-2 sm:text-[8px] ${
                            itemDisabled
                              ? "bg-mk-disabled-bg text-mk-disabled"
                              : "bg-mk-primary-soft text-mk-primary-hover"
                          }`}
                        >
                          <Tag size={9} />
                          Offer
                        </span>
                      )}
                    </div>

                    {/* Product Info */}
                    <div
                      className={`border-t px-1.5 py-1.5 sm:px-2.5 sm:py-2.5 ${itemDisabled ? "border-mk-disabled-bg bg-mk-disabled-bg" : "border-mk-surface bg-mk-card transition-colors duration-300 group-hover:bg-mk-bg"}`}
                    >
                      <p
                        className={`truncate text-[6.5px] font-bold uppercase tracking-wider sm:text-[8px] ${itemDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                      >
                        {item.category?.categoryName || "Product"}
                      </p>

                      <h3
                        className={`mt-1 line-clamp-2 min-h-8 text-[10px] font-bold leading-4 sm:min-h-10 sm:text-[12px] sm:leading-5 ${itemDisabled ? "text-mk-disabled" : "text-mk-ink transition-colors duration-300 group-hover:text-mk-primary-hover"}`}
                      >
                        {item.productName}
                      </h3>

                      {/* Rating */}
                      <div className="mt-1 flex items-center gap-1 sm:mt-1.5">
                        <span
                          className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[7px] font-bold sm:px-1.5 sm:text-[8px] ${itemDisabled ? "bg-mk-disabled-bg text-mk-disabled" : "bg-mk-success text-white"}`}
                        >
                          {Number(item.rating || 0).toFixed(1)}
                          <Star
                            size={6}
                            fill="currentColor"
                            strokeWidth={2}
                            className="sm:h-1.75 sm:w-1.75"
                          />
                        </span>

                        {Number(item.soldCount || 0) > 0 && (
                          <>
                            <span
                              className={`h-0.5 w-0.5 rounded-full ${itemDisabled ? "bg-mk-border-admin" : "bg-mk-border"}`}
                            />
                            <span
                              className={`truncate text-[6.5px] font-medium sm:text-[8px] ${itemDisabled ? "text-mk-subtle" : "text-mk-muted"}`}
                            >
                              {item.soldCount}+ sold
                            </span>
                          </>
                        )}
                      </div>

                      {/* Price */}
                      <div className="mt-1 flex flex-wrap items-baseline gap-x-1 gap-y-0.5 sm:mt-1.5">
                        <span
                          className={`text-[12px] font-extrabold tracking-tight sm:text-[14px] ${itemDisabled ? "text-mk-disabled" : "text-mk-ink"}`}
                        >
                          ₹{itemDisplayPrice.toLocaleString("en-IN")}
                        </span>

                        {itemHasDiscount && (
                          <>
                            <span
                              className={`text-[7px] line-through sm:text-[9px] ${itemDisabled ? "text-mk-disabled" : "text-mk-muted"}`}
                            >
                              ₹{itemPrice.toLocaleString("en-IN")}
                            </span>

                            {!itemDisabled && (
                              <span className="text-[6.5px] font-bold text-mk-success sm:text-[8px]">
                                {item.discount}% off
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      {/* Availability */}
                      <div
                        className={`mt-1 flex items-center justify-between gap-1 border-t pt-1 sm:mt-1.5 sm:pt-1.5 ${itemDisabled ? "border-mk-disabled-bg" : "border-mk-surface"}`}
                      >
                        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
                          <span
                            className={`h-1 w-1 shrink-0 rounded-full sm:h-1.5 sm:w-1.5 ${itemDisabled ? "bg-mk-subtle" : itemLowStock ? "bg-mk-accent" : "bg-mk-success"}`}
                          />

                          <span
                            className={`truncate text-[6.5px] font-bold sm:text-[8px] ${itemDisabled ? "text-mk-disabled" : itemLowStock ? "text-mk-accent" : "text-mk-success"}`}
                          >
                            {itemInactive
                              ? "Unavailable"
                              : itemOutOfStock
                                ? "Out of Stock"
                                : itemLowStock
                                  ? "Limited Stock"
                                  : "In Stock"}
                          </span>
                        </div>

                        {!itemDisabled && (
                          <span className="flex shrink-0 items-center gap-0.5 text-[7px] font-bold text-mk-primary-hover transition-all duration-300 group-hover:gap-1 sm:text-[9px]">
                            View
                            <ChevronRight
                              size={9}
                              className="transition-transform duration-300 group-hover:translate-x-0.5 sm:h-2.5 sm:w-2.5"
                            />
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                );

                return (
                  <Link
                    key={item._id}
                    to={`/product/${item._id}`}
                    className={`group relative overflow-hidden rounded-lg border transition-all duration-300 sm:rounded-xl ${
                      itemDisabled
                        ? "border-mk-border bg-mk-card shadow-[0_2px_8px_rgba(73,54,49,0.04)] hover:border-mk-border hover:shadow-[0_8px_20px_rgba(73,54,49,0.08)]"
                        : "border-mk-border bg-mk-card shadow-[0_2px_8px_rgba(73,54,49,0.05)] hover:-translate-y-1 hover:border-mk-border hover:shadow-[0_14px_30px_rgba(73,54,49,0.13)]"
                    }`}
                  >
                    {card}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}
