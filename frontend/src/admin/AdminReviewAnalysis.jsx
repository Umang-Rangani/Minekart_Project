import React, { useEffect, useState } from "react";
import {
  BrainCircuit,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  MessageSquareWarning,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  BarChart3,
  MessageSquareText,
  TrendingUp,
  MinusCircle,
  LoaderCircle,
  Star,
  Package,
  Search,
} from "lucide-react";
import { axiosInstance } from "../config/axiosConfig";
import AdminBreadCrumb from "./AdminBreadCrumb";

export default function AdminReviewAnalysis() {
  // Overall Analysis
  const [analysis, setAnalysis] = useState(null);
  const [totalReviews, setTotalReviews] = useState(0);
  const [analyzedReviews, setAnalyzedReviews] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Product-wise Analysis
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productAnalysis, setProductAnalysis] = useState(null);
  const [productTotalReviews, setProductTotalReviews] = useState(0);
  const [productAnalyzedReviews, setProductAnalyzedReviews] = useState(0);
  const [productLoading, setProductLoading] = useState(false);
  const [productError, setProductError] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [productDropdownOpen, setProductDropdownOpen] = useState(false);

  const items = [{ title: "Review Analysis", link: null }];

  // Fetch All Products
  const getProducts = async () => {
    try {
      setProductsLoading(true);

      const res = await axiosInstance.get("/product");

      setProducts(res.data?.data || []);
    } catch (err) {
      console.error("Get Products Error:", err);

      setProductError(
        err.response?.data?.message || "Unable to load products.",
      );
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    getProducts();
  }, []);

  // Overall AI Analysis
  const generateAnalysis = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await axiosInstance.post("/review/ai-analysis");

      if (res.data?.success) {
        setAnalysis(res.data.analysis);
        setTotalReviews(res.data.totalReviews || 0);
        setAnalyzedReviews(res.data.analyzedReviews || 0);
      } else {
        setError(res.data?.message || "Failed to generate review analysis");
      }
    } catch (err) {
      console.error("AI Review Analysis Error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to generate AI review analysis. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Product-wise AI Analysis
  const generateProductAnalysis = async () => {
    if (!selectedProductId) {
      setProductError("Please select a product first.");
      return;
    }

    try {
      setProductLoading(true);
      setProductError("");

      const res = await axiosInstance.post(
        `/review/ai-analysis/product/${selectedProductId}`,
      );

      if (res.data?.success) {
        setProductAnalysis(res.data.analysis);
        setProductTotalReviews(res.data.totalReviews || 0);
        setProductAnalyzedReviews(res.data.analyzedReviews || 0);
      } else {
        setProductError(
          res.data?.message || "Failed to generate product review analysis",
        );
        setProductAnalysis(null);
      }
    } catch (err) {
      console.error("Product AI Review Analysis Error:", err);

      setProductError(
        err.response?.data?.message ||
          "Unable to generate product review analysis. Please try again.",
      );
      setProductAnalysis(null);
    } finally {
      setProductLoading(false);
    }
  };

  // Reset Product Analysis When Product Changes
  const handleProductChange = (product) => {
    setSelectedProductId(product._id);
    setProductSearch(product.productName);
    setProductDropdownOpen(false);
    setProductAnalysis(null);
    setProductTotalReviews(0);
    setProductAnalyzedReviews(0);
    setProductError("");
  };

  const filteredProducts = products.filter((product) =>
    product.productName?.toLowerCase().includes(productSearch.toLowerCase()),
  );

  const selectedProduct = products.find(
    (product) => product._id === selectedProductId,
  );

  const AnalysisCard = ({
    title,
    subtitle,
    icon: Icon,
    children,
    iconStyle = "bg-mk-surface text-mk-admin",
  }) => (
    <div className="rounded-2xl border border-mk-border-admin bg-white shadow-[0_4px_18px_rgba(63,58,53,0.05)]">
      <div className="flex items-center gap-3 border-b border-mk-surface px-5 py-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-sm font-extrabold text-mk-ink-admin">{title}</h2>

          {subtitle && (
            <p className="mt-1 text-[11px] font-medium text-mk-subtle">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>
    </div>
  );

  const FeedbackList = ({ items, emptyMessage }) =>
    Array.isArray(items) && items.length > 0 ? (
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li
            key={index}
            className="flex items-start gap-3 rounded-xl border border-mk-surface bg-mk-bg p-3.5"
          >
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-mk-admin" />

            <p className="text-xs font-medium leading-6 text-mk-muted-admin">
              {item}
            </p>
          </li>
        ))}
      </ul>
    ) : (
      <div className="rounded-xl bg-mk-bg p-5 text-center">
        <p className="text-xs font-semibold text-mk-subtle">{emptyMessage}</p>
      </div>
    );

  // Reusable Analysis Result
  const renderAnalysisResult = (
    result,
    resultTotalReviews,
    resultAnalyzedReviews,
    scopeLabel,
  ) => {
    if (!result) return null;

    const sentiment = result.overallSentiment || "Neutral";

    const sentimentStyles = {
      Positive: "bg-mk-success-soft text-mk-success",
      Negative: "bg-mk-primary-soft text-mk-danger",
      Neutral: "bg-mk-surface text-mk-admin",
      Mixed: "bg-mk-bg text-mk-warning",
    };

    const breakdown = result.sentimentBreakdown || {};

    const sentimentItems = [
      {
        label: "Positive",
        value: Number(breakdown.positive || 0),
        color: "bg-mk-success",
        textColor: "text-mk-success",
        icon: ThumbsUp,
      },
      {
        label: "Negative",
        value: Number(breakdown.negative || 0),
        color: "bg-mk-danger",
        textColor: "text-mk-danger",
        icon: ThumbsDown,
      },
      {
        label: "Neutral",
        value: Number(breakdown.neutral || 0),
        color: "bg-mk-subtle",
        textColor: "text-mk-admin",
        icon: MinusCircle,
      },
    ];

    const sentimentTotal = sentimentItems.reduce(
      (sum, item) => sum + item.value,
      0,
    );

    const getPercentage = (value) => {
      if (!sentimentTotal) return 0;
      return Math.round((value / sentimentTotal) * 100);
    };

    return (
      <div className="space-y-5">
        {/* Result Label */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg bg-mk-surface px-3 py-2 text-[11px] font-bold text-mk-admin">
            <Sparkles size={14} />
            {scopeLabel}
          </span>

          <span className="text-[10px] font-medium text-mk-subtle">
            AI analysis completed
          </span>
        </div>

        {/* Overview */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-mk-border-admin bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mk-subtle">
                Total Approved Reviews
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mk-surface text-mk-admin">
                <MessageSquareText size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-extrabold text-mk-ink-admin">
              {resultTotalReviews.toLocaleString("en-IN")}
            </p>

            <p className="mt-1 text-[11px] font-medium text-mk-subtle">
              Available customer reviews
            </p>
          </div>

          <div className="rounded-2xl border border-mk-border-admin bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mk-subtle">
                Reviews Analyzed
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mk-primary-soft text-mk-danger">
                <BarChart3 size={19} />
              </div>
            </div>

            <p className="mt-3 text-3xl font-extrabold text-mk-ink-admin">
              {resultAnalyzedReviews.toLocaleString("en-IN")}
            </p>

            <p className="mt-1 text-[11px] font-medium text-mk-subtle">
              Latest reviews processed by AI
            </p>
          </div>

          <div className="rounded-2xl border border-mk-border-admin bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mk-subtle">
                Overall Sentiment
              </p>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mk-bg text-mk-warning">
                <TrendingUp size={19} />
              </div>
            </div>

            <div className="mt-3">
              <span
                className={`inline-flex rounded-full px-4 py-2 text-sm font-extrabold ${sentimentStyles[sentiment] || sentimentStyles.Neutral}`}
              >
                {sentiment}
              </span>
            </div>

            <p className="mt-2 text-[11px] font-medium text-mk-subtle">
              AI assessment of customer feedback
            </p>
          </div>
        </div>

        {/* Sentiment Breakdown */}
        <AnalysisCard
          title="Sentiment Breakdown"
          subtitle="Distribution of analyzed customer reviews"
          icon={BarChart3}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {sentimentItems.map((item) => {
              const Icon = item.icon;
              const percentage = getPercentage(item.value);

              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-mk-surface bg-mk-bg p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon size={17} className={item.textColor} />

                      <span className="text-xs font-bold text-mk-admin">
                        {item.label}
                      </span>
                    </div>

                    <span
                      className={`text-sm font-extrabold ${item.textColor}`}
                    >
                      {percentage}%
                    </span>
                  </div>

                  <p className="mt-3 text-2xl font-extrabold text-mk-ink-admin">
                    {item.value.toLocaleString("en-IN")}
                  </p>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-mk-border-admin">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-4 text-[10px] font-medium text-mk-disabled">
            Sentiment counts are based on AI classification of the analyzed
            reviews.
          </p>
        </AnalysisCard>

        {/* Positive + Negative */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <AnalysisCard
            title="Positive Feedback"
            subtitle="What customers appreciate about products"
            icon={ThumbsUp}
            iconStyle="bg-mk-success-soft text-mk-success"
          >
            <FeedbackList
              items={result.positiveFeedback}
              emptyMessage="No significant positive feedback identified."
            />
          </AnalysisCard>

          <AnalysisCard
            title="Negative Feedback"
            subtitle="Areas where customers are dissatisfied"
            icon={ThumbsDown}
            iconStyle="bg-mk-primary-soft text-mk-danger"
          >
            <FeedbackList
              items={result.negativeFeedback}
              emptyMessage="No significant negative feedback identified."
            />
          </AnalysisCard>
        </div>

        {/* Complaints */}
        <AnalysisCard
          title="Common Complaints"
          subtitle="Repeated problems identified in customer reviews"
          icon={MessageSquareWarning}
          iconStyle="bg-mk-bg text-mk-warning"
        >
          <FeedbackList
            items={result.commonComplaints}
            emptyMessage="No repeated complaints identified in the analyzed reviews."
          />
        </AnalysisCard>

        {/* Summary */}
        <AnalysisCard
          title="AI Summary"
          subtitle="Overall understanding of customer experience"
          icon={Sparkles}
          iconStyle="bg-mk-primary-soft text-mk-danger"
        >
          <div className="rounded-xl bg-mk-bg-admin p-5">
            <p className="text-sm font-medium leading-7 text-mk-muted-admin">
              {result.summary || "No summary available."}
            </p>
          </div>
        </AnalysisCard>

        {/* Recommendations */}
        <AnalysisCard
          title="AI Recommendations"
          subtitle="Practical suggestions to improve products and customer experience"
          icon={Lightbulb}
          iconStyle="bg-mk-bg text-mk-warning"
        >
          <FeedbackList
            items={result.recommendations}
            emptyMessage="No recommendations available."
          />
        </AnalysisCard>

        {/* Footer */}
        <div className="flex flex-col justify-between gap-2 rounded-xl border border-mk-border-admin bg-white px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Star size={15} className="text-mk-warning" />

            <p className="text-[11px] font-semibold text-mk-muted-admin">
              Analysis generated using MineKart AI
            </p>
          </div>

          <p className="text-[10px] font-medium text-mk-disabled">
            Based on {resultAnalyzedReviews} latest approved reviews
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen space-y-6 bg-mk-bg-admin">
      <div className="mx-auto max-w-[1600px]">
        {/* Header */}
        <div className="flex flex-col justify-between gap-3 pb-6 sm:flex-row sm:items-center">
          <AdminBreadCrumb items={items} />

          <button
            type="button"
            onClick={generateAnalysis}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-mk-admin px-3 py-2 text-[11px] font-bold text-white shadow-sm transition-all duration-300 hover:bg-mk-ink-admin disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            {loading ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : analysis ? (
              <RefreshCw size={13} />
            ) : (
              <Sparkles size={13} />
            )}

            {loading
              ? "Analyzing..."
              : analysis
                ? "Regenerate Overall"
                : "Generate Overall Analysis"}
          </button>
        </div>

        {/* Overall Error */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-mk-danger/20 bg-white p-4 shadow-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mk-primary-soft text-mk-danger">
              <AlertTriangle size={18} />
            </div>

            <div className="flex-1">
              <p className="text-xs font-extrabold text-mk-ink-admin">
                Overall analysis unavailable
              </p>

              <p className="mt-1 text-xs leading-5 text-mk-muted">{error}</p>
            </div>

            <button
              type="button"
              onClick={generateAnalysis}
              disabled={loading}
              className="shrink-0 text-xs font-bold text-mk-admin hover:text-mk-ink-admin"
            >
              Retry
            </button>
          </div>
        )}

        {/* Product-wise Analysis Selector */}
        <div className="mb-6 rounded-2xl border border-mk-border-admin bg-white p-5 shadow-[0_4px_18px_rgba(63,58,53,0.05)]">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mk-surface text-mk-admin">
              <Package size={21} />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-mk-ink-admin">
                Product-wise Review Analysis
              </h2>

              <p className="mt-1 text-[11px] leading-5 text-mk-subtle">
                Select a product to analyze only its approved customer reviews.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full flex-1">
              <label
                htmlFor="review-product"
                className="mb-2 block text-xs font-bold text-mk-muted-admin"
              >
                Select Product
              </label>

              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mk-subtle"
                />

                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setSelectedProductId("");
                    setProductAnalysis(null);
                    setProductTotalReviews(0);
                    setProductAnalyzedReviews(0);
                    setProductError("");
                    setProductDropdownOpen(true);
                  }}
                  onFocus={() => setProductDropdownOpen(true)}
                  onBlur={() => {
                    setTimeout(() => setProductDropdownOpen(false), 150);
                  }}
                  disabled={productsLoading || productLoading}
                  placeholder={
                    productsLoading
                      ? "Loading products..."
                      : "Search product..."
                  }
                  autoComplete="off"
                  className="h-11 w-full rounded-xl border border-mk-border-admin bg-mk-bg-admin pl-10 pr-4 text-xs font-semibold text-mk-ink-admin outline-none transition placeholder:text-mk-subtle focus:border-mk-admin focus:ring-2 focus:ring-mk-border-admin disabled:cursor-not-allowed disabled:opacity-60"
                />

                {productDropdownOpen && !productsLoading && (
                  <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-60 overflow-y-auto rounded-xl border border-mk-border-admin bg-white p-1 shadow-xl">
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((product) => (
                        <button
                          key={product._id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleProductChange(product)}
                          className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-xs font-semibold transition hover:bg-mk-surface ${
                            selectedProductId === product._id
                              ? "bg-mk-surface text-mk-admin"
                              : "text-mk-ink-admin"
                          }`}
                        >
                          <Package
                            size={15}
                            className="mr-2 shrink-0 text-mk-subtle"
                          />
                          <span className="truncate">
                            {product.productName}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-5 text-center text-xs font-medium text-mk-subtle">
                        No products found
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={generateProductAnalysis}
              disabled={!selectedProductId || productLoading || productsLoading}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-mk-admin px-5 text-xs font-bold text-white shadow-sm transition hover:bg-mk-ink-admin disabled:cursor-not-allowed disabled:opacity-50"
            >
              {productLoading ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : productAnalysis ? (
                <RefreshCw size={15} />
              ) : (
                <Sparkles size={15} />
              )}

              {productLoading
                ? "Analyzing..."
                : productAnalysis
                  ? "Regenerate Analysis"
                  : "Analyze Product"}
            </button>
          </div>

          {/* Product Error */}
          {productError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-mk-danger/20 bg-mk-primary-soft p-3">
              <AlertTriangle
                size={15}
                className="mt-0.5 shrink-0 text-mk-danger"
              />

              <p className="text-xs font-medium leading-5 text-mk-danger">
                {productError}
              </p>
            </div>
          )}

          {/* Product Loading */}
          {productLoading && (
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-mk-bg-admin p-4">
              <LoaderCircle size={19} className="animate-spin text-mk-admin" />

              <div>
                <p className="text-xs font-bold text-mk-ink-admin">
                  Analyzing selected product reviews
                </p>

                <p className="mt-1 text-[10px] text-mk-subtle">
                  AI is identifying feedback, sentiment and common complaints...
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Product-wise Result */}
        {productAnalysis && !productLoading && (
          <div className="mb-8 space-y-4">
            <div className="flex items-center gap-2">
              <Package size={18} className="text-mk-admin" />

              <h2 className="text-base font-extrabold text-mk-ink-admin">
                Product Analysis Result
              </h2>
            </div>

            {renderAnalysisResult(
              productAnalysis,
              productTotalReviews,
              productAnalyzedReviews,
              "Product-wise Analysis",
            )}
          </div>
        )}

        {/* Overall Initial State */}
        {!analysis && !loading && !error && (
          <div className="rounded-2xl border border-mk-border-admin bg-white px-5 py-16 text-center shadow-[0_4px_18px_rgba(63,58,53,0.05)]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-mk-surface text-mk-admin">
              <BrainCircuit size={32} />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-mk-ink-admin">
              Customer Feedback Insights
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-mk-subtle">
              Generate an AI-powered analysis of approved customer reviews.
              Discover what customers appreciate, identify common problems and
              get practical recommendations to improve MineKart.
            </p>

            <button
              type="button"
              onClick={generateAnalysis}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-mk-admin px-6 py-3 text-xs font-bold text-white transition-all duration-300 hover:bg-mk-ink-admin"
            >
              <Sparkles size={16} />
              Generate AI Analysis
            </button>
          </div>
        )}

        {/* Overall Loading */}
        {loading && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-mk-border-admin bg-white p-8 text-center shadow-sm">
              <LoaderCircle
                size={34}
                className="mx-auto animate-spin text-mk-admin"
              />

              <h2 className="mt-4 text-sm font-extrabold text-mk-ink-admin">
                AI is analyzing customer reviews
              </h2>

              <p className="mt-2 text-xs text-mk-subtle">
                Identifying customer sentiment, feedback and common
                complaints...
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-48 animate-pulse rounded-2xl bg-white"
                />
              ))}
            </div>
          </div>
        )}

        {/* Overall Analysis Result */}
        {analysis && !loading && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <BrainCircuit size={18} className="text-mk-admin" />

              <h2 className="text-base font-extrabold text-mk-ink-admin">
                Overall Analysis Result
              </h2>
            </div>

            {renderAnalysisResult(
              analysis,
              totalReviews,
              analyzedReviews,
              "Overall Analysis",
            )}
          </div>
        )}
      </div>
    </div>
  );
}
