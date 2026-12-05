import React, { useEffect, useState } from "react";
import { Star, MessageSquare, ShieldCheck } from "lucide-react";
import { axiosInstance } from "../config/axiosConfig";
import { getImageUrl } from "../utils/imageUrl";

export default function ReviewSection({ product }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedReviews, setExpandedReviews] = useState([]);

  const averageRating = Number(product?.rating || 0);

  useEffect(() => {
    const getReviews = async () => {
      try {
        setLoading(true);

        const response = await axiosInstance.get(
          `/review/product/${product._id}`,
        );

        setReviews(response.data?.reviews || []);
      } catch (error) {
        console.error(
          "Get reviews error:",
          error.response?.data || error.message,
        );

        setReviews([]);
      } finally {
        setLoading(false);
      }
    };

    if (product?._id) {
      getReviews();
    }
  }, [product?._id]);

  if (loading || reviews.length === 0) {
    return null;
  }

  const toggleReview = (reviewId) => {
    setExpandedReviews((prev) =>
      prev.includes(reviewId)
        ? prev.filter((id) => id !== reviewId)
        : [...prev, reviewId],
    );
  };

  const renderStars = (value, size = 11) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          fill={star <= value ? "currentColor" : "none"}
          className={star <= value ? "text-mk-accent" : "text-mk-border-admin"}
        />
      ))}
    </div>
  );

  return (
    <section className="mt-7 border-t border-mk-border pt-6 sm:mt-9 sm:pt-7">
      {/* HEADER */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-1.5">
            <MessageSquare size={13} className="text-mk-primary-hover" />

            <span className="text-[9px] font-bold uppercase tracking-wider text-mk-muted">
              Customer Feedback
            </span>
          </div>

          <h2 className="text-base font-extrabold text-mk-ink sm:text-lg">
            Customer Reviews
          </h2>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-mk-border bg-mk-card px-3 py-2">
          <div>
            <p className="text-lg font-extrabold leading-none text-mk-ink">
              {averageRating.toFixed(1)}
            </p>

            <div className="mt-1">
              {renderStars(Math.round(averageRating), 10)}
            </div>
          </div>

          <div className="h-7 w-px bg-mk-border" />

          <div>
            <p className="text-xs font-bold text-mk-ink">{reviews.length}</p>
            <p className="text-[9px] text-mk-muted">Reviews</p>
          </div>
        </div>
      </div>

      {/* REVIEW GRID */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review) => {
          const reviewer = review.userId || {};
          const isExpanded = expandedReviews.includes(review._id);
          const isLong = (review.comment || "").length > 160;

          return (
            <article
              key={review._id}
              className="flex min-w-0 flex-col rounded-lg border border-mk-border bg-mk-card p-3 transition hover:border-mk-accent/50 hover:shadow-sm"
            >
              {/* USER INFO */}
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-mk-border bg-mk-primary-soft text-xs font-bold text-mk-primary-hover">
                  {reviewer.profilePhoto ? (
                    <img
                      src={getImageUrl(reviewer.profilePhoto)}
                      alt={reviewer.name || "Customer"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (reviewer.name || "C").charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-bold text-mk-ink">
                    {reviewer.name || "Customer"}
                  </p>

                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    {renderStars(review.rating, 10)}

                    <span className="flex items-center gap-0.5 text-[8px] font-semibold text-mk-success">
                      <ShieldCheck size={9} />
                      Verified
                    </span>
                  </div>
                </div>

                <span className="shrink-0 text-[8px] text-mk-muted">
                  {new Date(review.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "2-digit",
                  })}
                </span>
              </div>

              {/* REVIEW CONTENT */}
              <div className="mt-2 flex-1">
                {review.title && (
                  <h4 className="mb-1 line-clamp-1 text-[11px] font-bold text-mk-ink">
                    {review.title}
                  </h4>
                )}

                <p
                  className={`whitespace-pre-wrap break-words text-[10px] leading-[1.45rem] text-mk-muted ${
                    isExpanded ? "" : "line-clamp-3"
                  }`}
                >
                  {review.comment}
                </p>

                {isLong && (
                  <button
                    type="button"
                    onClick={() => toggleReview(review._id)}
                    className="mt-1 text-[10px] font-bold text-mk-primary-hover transition hover:text-mk-primary"
                  >
                    {isExpanded ? "Less" : "More..."}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
