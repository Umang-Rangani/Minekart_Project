import React, { useEffect, useState } from "react";
import {
  Star,
  MessageSquare,
  Pencil,
  Trash2,
  Package,
  ShoppingBag,
  X,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { axiosInstance } from "../config/axiosConfig";
import { getImageUrl } from "../utils/imageUrl";
import BreadCrumb from "./BreadCrumb";

export default function MyReviews() {
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reviewItem, setReviewItem] = useState(null);
  const [expandedReview, setExpandedReview] = useState(null);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [deleteReviewItem, setDeleteReviewItem] = useState(null);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    document.title = "My Reviews | MineKart";
  }, []);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axiosInstance.get("/review/my-reviews");

      if (res.data.success) {
        setReviews(res.data.reviews || []);
      }
    } catch (err) {
      console.error("Get My Reviews Error:", err.response?.data || err.message);
      setError("Unable to load your reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const getProductImage = (product) => {
    const images = product?.images;
    const image = Array.isArray(images) ? images[0] : images || product?.image;

    if (!image) return "";

    const imageUrl =
      typeof image === "string"
        ? image
        : image.url || image.secure_url || image.imageUrl || image.path || "";

    return imageUrl ? getImageUrl(imageUrl) : "";
  };

  const openEditPopup = (review) => {
    setReviewItem(review);
    setRating(review.rating || 5);
    setTitle(review.title || "");
    setComment(review.comment || "");
  };

  const closeEditPopup = () => {
    if (saving) return;

    setReviewItem(null);
    setRating(5);
    setTitle("");
    setComment("");
  };

  const handleUpdateReview = async () => {
    if (!reviewItem) return;

    if (comment.trim().length < 5) {
      setError("Review comment must contain at least 5 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const res = await axiosInstance.put(`/review/${reviewItem._id}`, {
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });

      if (res.data.success) {
        setReviews((prev) =>
          prev.map((review) =>
            review._id === reviewItem._id
              ? {
                  ...review,
                  rating,
                  title: title.trim(),
                  comment: comment.trim(),
                }
              : review,
          ),
        );

        setReviewItem(null);
        setRating(5);
        setTitle("");
        setComment("");
      }
    } catch (err) {
      console.error("Update Review Error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Unable to update review.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReview = (review) => {
    setDeleteReviewItem(review);
  };

  const confirmDeleteReview = async () => {
    if (!deleteReviewItem) return;

    const reviewId = deleteReviewItem._id;

    try {
      setDeletingId(reviewId);
      setError("");

      const res = await axiosInstance.delete(`/review/${reviewId}`);

      if (res.data.success) {
        setReviews((prev) => prev.filter((review) => review._id !== reviewId));

        if (expandedReview?._id === reviewId) {
          setExpandedReview(null);
        }

        setDeleteReviewItem(null);
      }
    } catch (err) {
      console.error("Delete Review Error:", err.response?.data || err.message);

      setError(err.response?.data?.message || "Unable to delete review.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-[65vh]">
      <BreadCrumb items={[{ title: "My Reviews", link: null }]} />

      <div className="mx-auto pt-4 sm:pt-5">
        {/* PAGE HEADER */}
        <div className="mb-4 flex min-h-16 items-center justify-between gap-2 overflow-hidden rounded-xl border border-mk-border bg-white px-3 shadow-[0_3px_12px_rgba(73,54,49,0.05)] sm:mb-5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-mk-primary-deep to-mk-primary text-white shadow-sm sm:h-10 sm:w-10">
              <MessageSquare size={18} />
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-xs font-extrabold text-mk-ink sm:text-sm">
                My Reviews
              </h1>

              <p className="mt-0.5 truncate text-[9px] text-mk-muted sm:text-[10px]">
                Manage your product reviews and feedback
              </p>
            </div>
          </div>
        </div>

        {/* {!loading && (
          <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-mk-primary-soft px-2.5 py-2">
            <MessageSquare size={13} className="text-mk-primary" />

            <span className="text-[10px] font-extrabold text-mk-ink">
              {reviews.length} Reviews
            </span>
          </div>
        )} */}
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="flex min-h-60 flex-col items-center justify-center gap-3">
          <LoaderCircle size={28} className="animate-spin text-mk-primary" />

          <p className="text-xs font-medium text-mk-muted">
            Loading your reviews...
          </p>
        </div>
      ) : reviews.length === 0 ? (
        /* EMPTY STATE */
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-mk-border bg-mk-primary-soft/40 px-5 py-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-mk-primary-soft">
            <MessageSquare size={25} className="text-mk-primary" />
          </div>

          <h2 className="mt-4 text-base font-extrabold text-mk-ink">
            No reviews yet
          </h2>

          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-mk-muted">
            Once you review a delivered product, your feedback will appear here.
          </p>

          <button
            type="button"
            onClick={() => navigate("/")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-mk-primary-deep to-mk-primary px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
          >
            <ShoppingBag size={14} />
            Start Shopping
          </button>
        </div>
      ) : (
        /* REVIEWS LIST */
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {reviews.map((review) => {
            const product = review.productId;
            const productImage = getProductImage(product);

            return (
              <div
                key={review._id}
                className="overflow-hidden rounded-xl border border-mk-border bg-mk-card transition hover:shadow-md"
              >
                {/* PRODUCT HEADER */}
                <div className="flex items-center gap-2.5 border-b border-mk-border bg-mk-primary-soft/40 p-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-mk-border bg-white">
                    {productImage ? (
                      <img
                        src={productImage}
                        alt={product?.productName || "Product"}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <Package size={21} className="text-mk-muted" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-mk-muted">
                      Reviewed Product
                    </p>

                    <h3 className="mt-0.5 line-clamp-2 text-xs font-extrabold text-mk-ink">
                      {product?.productName || "Product unavailable"}
                    </h3>

                    <p className="mt-0.5 text-[9px] text-mk-muted">
                      Reviewed on {formatDate(review.createdAt)}
                    </p>
                  </div>

                  <ShieldCheck
                    size={17}
                    className="shrink-0 text-mk-primary"
                    title="Verified purchase"
                  />
                </div>

                {/* REVIEW CONTENT */}
                <div className="p-3">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        size={13}
                        fill={index < review.rating ? "currentColor" : "none"}
                        className={
                          index < review.rating
                            ? "text-amber-400"
                            : "text-mk-border"
                        }
                      />
                    ))}

                    <span className="ml-1 text-[11px] font-bold text-mk-ink">
                      {review.rating}/5
                    </span>
                  </div>

                  {review.title && (
                    <h4 className="mt-2 text-xs font-extrabold text-mk-ink">
                      {review.title}
                    </h4>
                  )}

                  {/* REVIEW MESSAGE */}
                  <div className="mt-2">
                    <p className="line-clamp-3 whitespace-pre-wrap break-words text-xs leading-relaxed text-mk-muted">
                      {review.comment}
                    </p>

                    {review.comment?.length > 180 && (
                      <button
                        type="button"
                        onClick={() => setExpandedReview(review)}
                        className="mt-1 text-[11px] font-extrabold text-mk-primary-hover transition hover:underline"
                      >
                        More...
                      </button>
                    )}
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-mk-border pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditPopup(review)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-mk-border px-2.5 py-1.5 text-[11px] font-bold text-mk-ink transition hover:border-mk-primary hover:bg-mk-primary-soft hover:text-mk-primary"
                    >
                      <Pencil size={12} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteReview(review)}
                      disabled={deletingId === review._id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === review._id ? (
                        <LoaderCircle size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL REVIEW POPUP */}
      {expandedReview && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setExpandedReview(null);
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-xl bg-mk-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-mk-border px-4 py-3">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-mk-ink">
                  Your Review
                </h3>

                <p className="mt-0.5 line-clamp-1 text-[10px] text-mk-muted">
                  {expandedReview.productId?.productName || "Product"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setExpandedReview(null)}
                aria-label="Close review"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-mk-muted transition hover:bg-mk-primary-soft hover:text-mk-primary"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    size={14}
                    fill={
                      index < expandedReview.rating ? "currentColor" : "none"
                    }
                    className={
                      index < expandedReview.rating
                        ? "text-amber-400"
                        : "text-mk-border"
                    }
                  />
                ))}

                <span className="ml-1 text-[11px] font-bold text-mk-ink">
                  {expandedReview.rating}/5
                </span>
              </div>

              {expandedReview.title && (
                <h4 className="mt-3 text-sm font-extrabold text-mk-ink">
                  {expandedReview.title}
                </h4>
              )}

              <div className="mt-3 max-h-[55vh] overflow-y-auto rounded-lg bg-mk-bg p-3">
                <p className="whitespace-pre-wrap break-words text-xs leading-6 text-mk-muted">
                  {expandedReview.comment}
                </p>
              </div>

              <p className="mt-2 text-right text-[10px] text-mk-muted">
                Reviewed on {formatDate(expandedReview.createdAt)}
              </p>
            </div>

            <div className="border-t border-mk-border p-3">
              <button
                type="button"
                onClick={() => setExpandedReview(null)}
                className="w-full rounded-lg bg-linear-to-r from-mk-primary-deep to-mk-primary px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE REVIEW CONFIRMATION POPUP */}
      {deleteReviewItem && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deletingId) {
              setDeleteReviewItem(null);
            }
          }}
        >
          <div className="w-full max-w-sm overflow-hidden rounded-xl border border-mk-border bg-mk-card shadow-2xl">
            {/* HEADER */}
            <div className="flex items-center justify-between border-b border-mk-border px-4 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-mk-ink">
                  Delete Review
                </h3>
                <p className="mt-0.5 text-[10px] text-mk-muted">
                  Confirm your action
                </p>
              </div>

              <button
                type="button"
                disabled={!!deletingId}
                onClick={() => setDeleteReviewItem(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-mk-muted transition hover:bg-mk-primary-soft hover:text-mk-ink disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>

            {/* CONTENT */}
            <div className="p-4">
              {/* WARNING ICON */}
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                <Trash2 size={21} className="text-red-600" />
              </div>

              <h4 className="mt-3 text-center text-sm font-extrabold text-mk-ink">
                Are you sure?
              </h4>

              <p className="mt-1 text-center text-xs leading-relaxed text-mk-muted">
                Do you really want to delete this product review? This action
                cannot be undone.
              </p>

              {/* PRODUCT DETAILS */}
              <div className="mt-4 flex items-center gap-3 rounded-lg border border-mk-border bg-mk-primary-soft/40 p-2.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-mk-border bg-white">
                  {getProductImage(deleteReviewItem.productId) ? (
                    <img
                      src={getProductImage(deleteReviewItem.productId)}
                      alt={deleteReviewItem.productId?.productName || "Product"}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Package size={20} className="text-mk-muted" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-extrabold text-mk-ink">
                    {deleteReviewItem.productId?.productName ||
                      "Product unavailable"}
                  </p>

                  <p className="mt-1 text-[10px] text-mk-muted">
                    Reviewed on {formatDate(deleteReviewItem.createdAt)}
                  </p>

                  <div className="mt-1 flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        size={11}
                        fill={
                          index < deleteReviewItem.rating
                            ? "currentColor"
                            : "none"
                        }
                        className={
                          index < deleteReviewItem.rating
                            ? "text-amber-400"
                            : "text-mk-border"
                        }
                      />
                    ))}

                    <span className="ml-1 text-[10px] font-bold text-mk-ink">
                      {deleteReviewItem.rating}/5
                    </span>
                  </div>
                </div>
              </div>

              {/* REVIEW MESSAGE */}
              <div className="mt-3 rounded-lg border border-mk-border bg-mk-bg p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-mk-muted">
                  Your Review
                </p>

                {deleteReviewItem.title && (
                  <p className="mt-1 text-xs font-bold text-mk-ink">
                    {deleteReviewItem.title}
                  </p>
                )}

                <p className="mt-1 line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-mk-muted">
                  {deleteReviewItem.comment}
                </p>
              </div>

              {/* ACTION BUTTONS */}
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  disabled={!!deletingId}
                  onClick={() => setDeleteReviewItem(null)}
                  className="flex-1 rounded-lg border border-mk-border px-3 py-2.5 text-xs font-bold text-mk-ink transition hover:bg-mk-primary-soft disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmDeleteReview}
                  disabled={!!deletingId}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId === deleteReviewItem._id ? (
                    <>
                      <LoaderCircle size={14} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={13} />
                      Delete Review
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT REVIEW POPUP */}
      {reviewItem && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeEditPopup();
            }
          }}
        >
          <div className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-xl bg-mk-card shadow-2xl">
            {/* POPUP HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-mk-border bg-mk-card px-4 py-3">
              <div>
                <h2 className="text-sm font-extrabold text-mk-ink">
                  Edit Your Review
                </h2>

                <p className="mt-0.5 text-[10px] text-mk-muted">
                  Update your product experience.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditPopup}
                disabled={saving}
                aria-label="Close edit review"
                className="rounded-lg p-2 text-mk-muted transition hover:bg-mk-primary-soft hover:text-mk-ink disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>

            <div className="p-4">
              {/* PRODUCT INFO */}
              <div className="mb-4 flex items-center gap-3 rounded-lg border border-mk-border bg-mk-primary-soft/40 p-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-mk-border bg-white">
                  {getProductImage(reviewItem.productId) ? (
                    <img
                      src={getProductImage(reviewItem.productId)}
                      alt={reviewItem.productId?.productName || "Product"}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <Package size={19} className="text-mk-muted" />
                  )}
                </div>

                <p className="line-clamp-2 text-xs font-bold text-mk-ink">
                  {reviewItem.productId?.productName || "Product"}
                </p>
              </div>

              {/* RATING */}
              <label className="text-xs font-bold text-mk-ink">
                Your Rating
              </label>

              <div className="mt-2 flex items-center gap-1.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setRating(index + 1)}
                    className="rounded-md p-1 transition hover:scale-110"
                    aria-label={`Rate ${index + 1} stars`}
                  >
                    <Star
                      size={24}
                      fill={index < rating ? "currentColor" : "none"}
                      className={
                        index < rating ? "text-amber-400" : "text-mk-border"
                      }
                    />
                  </button>
                ))}

                <span className="ml-1 text-xs font-bold text-mk-ink">
                  {rating}/5
                </span>
              </div>

              {/* TITLE */}
              <div className="mt-4">
                <label
                  htmlFor="review-title"
                  className="text-xs font-bold text-mk-ink"
                >
                  Review Title
                  <span className="ml-1 font-normal text-mk-muted">
                    (Optional)
                  </span>
                </label>

                <input
                  id="review-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.slice(0, 100))}
                  maxLength={100}
                  placeholder="Summarize your experience"
                  className="mt-2 w-full rounded-lg border border-mk-border bg-mk-bg px-3 py-2.5 text-xs text-mk-ink outline-none transition placeholder:text-mk-muted focus:border-mk-primary focus:ring-2 focus:ring-mk-primary/10"
                />

                <p className="mt-1 text-right text-[10px] text-mk-muted">
                  {title.length}/100
                </p>
              </div>

              {/* COMMENT */}
              <div className="mt-3">
                <label
                  htmlFor="review-comment"
                  className="text-xs font-bold text-mk-ink"
                >
                  Your Review
                </label>

                <textarea
                  id="review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, 2000))}
                  maxLength={2000}
                  rows={5}
                  placeholder="Share your experience with this product..."
                  className="mt-2 w-full resize-y rounded-lg border border-mk-border bg-mk-bg px-3 py-2.5 text-xs text-mk-ink outline-none transition placeholder:text-mk-muted focus:border-mk-primary focus:ring-2 focus:ring-mk-primary/10"
                />

                <div className="mt-1 flex items-center justify-between">
                  <span
                    className={`text-[10px] ${
                      comment.trim().length < 5
                        ? "text-red-500"
                        : "text-mk-muted"
                    }`}
                  >
                    Minimum 5 characters
                  </span>

                  <span className="text-[10px] text-mk-muted">
                    {comment.length}/2000
                  </span>
                </div>
              </div>

              {/* ACTIONS */}
              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={closeEditPopup}
                  disabled={saving}
                  className="flex-1 rounded-lg border border-mk-border px-3 py-2.5 text-xs font-bold text-mk-ink transition hover:bg-mk-primary-soft disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleUpdateReview}
                  disabled={saving || comment.trim().length < 5}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-linear-to-r from-mk-primary-deep to-mk-primary px-3 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <LoaderCircle size={14} className="animate-spin" />
                  )}

                  {saving ? "Updating..." : "Update Review"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
