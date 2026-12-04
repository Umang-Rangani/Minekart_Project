import { useState } from "react";
import {
  Bot,
  X,
  Send,
  Sparkles,
  User,
  RotateCcw,
  ShoppingBag,
  Plus,
  Minus,
  Star,
} from "lucide-react";
import { axiosInstance, API_BASE_URL } from "../config/axiosConfig";
import { useCart } from "../context/CartProvider";
import { useUser } from "../context/userProvider";
import toast from "react-hot-toast";

const getProductImageUrl = (imagePath) => {
  if (!imagePath) return "";

  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  const baseURL = API_BASE_URL.replace(/\/api\/?$/, "").replace(/\/$/, "");

  return `${baseURL}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
};

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price || 0);

const renderMessage = (content = "") =>
  content
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, index) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={index}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    );

// Product Card
function ProductCard({ product, user, setShowLogin, addToCart }) {
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("");
  const [adding, setAdding] = useState(false);

  const stock = Number(product.stock) || 0;
  const sellingPrice = Number(product.sellingPrice ?? product.price) || 0;
  const originalPrice = Number(product.originalPrice ?? product.price) || 0;
  const hasDiscount =
    Number(product.discount) > 0 && originalPrice > sellingPrice;

  const handleAddToCart = async () => {
    if (product.sizes?.length > 0 && !selectedSize) {
      toast.error("Please select a size first");
      return;
    }

    if (!user) {
      setShowLogin(true);
      return;
    }

    if (stock < 1) {
      toast.error("This product is currently out of stock");
      return;
    }

    setAdding(true);

    try {
      const result = await addToCart({
        productId: product._id,
        quantity,
        size: selectedSize || null,
      });

      if (!result?.success) {
        toast.error(result?.message || "Unable to add product to cart");
      }
    } catch (error) {
      toast.error("Unable to add product to cart");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-mk-border bg-mk-card shadow-sm">
      <div className="flex gap-3 p-3">
        {/* Product Image */}
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-mk-bg">
          {product.images?.[0] ? (
            <img
              src={getProductImageUrl(product.images[0])}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-mk-muted">
              <ShoppingBag size={28} />
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="min-w-0 flex-1">
          <h4 className="line-clamp-2 text-xs font-bold leading-relaxed text-mk-ink">
            {product.name}
          </h4>

          {product.brand && (
            <p className="mt-1 truncate text-[10px] text-mk-muted">
              {product.brand}
            </p>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-extrabold text-mk-primary-hover">
              {formatPrice(sellingPrice)}
            </span>

            {hasDiscount && (
              <>
                <span className="text-[10px] text-mk-muted line-through">
                  {formatPrice(originalPrice)}
                </span>
                <span className="rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-red-700">
                  {product.discount}% OFF
                </span>
              </>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2">
            {Number(product.rating) > 0 && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-mk-muted">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {Number(product.rating).toFixed(1)}
              </span>
            )}

            <span
              className={`text-[10px] font-semibold ${
                stock > 0 ? "text-green-700" : "text-red-600"
              }`}
            >
              {stock > 0 ? `${stock} in stock` : "Out of stock"}
            </span>
          </div>
        </div>
      </div>

      {/* Size Selection */}
      {product.sizes?.length > 0 && (
        <div className="border-t border-mk-border px-3 py-2.5">
          <p className="mb-2 text-[10px] font-bold text-mk-ink">Select Size</p>

          <div className="flex flex-wrap gap-1.5">
            {product.sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`min-w-8 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                  selectedSize === size
                    ? "border-mk-primary bg-mk-primary text-white"
                    : "border-mk-border bg-mk-bg text-mk-ink hover:border-mk-primary"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quantity and Add to Cart */}
      <div className="flex items-center justify-between gap-2 border-t border-mk-border bg-mk-bg px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold text-mk-muted">Qty</span>

          <div className="flex items-center overflow-hidden rounded-lg border border-mk-border bg-mk-card">
            <button
              type="button"
              disabled={quantity <= 1 || stock < 1}
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
              aria-label="Decrease quantity"
              className="flex h-7 w-7 items-center justify-center text-mk-ink transition hover:bg-mk-primary-soft disabled:opacity-30"
            >
              <Minus size={12} />
            </button>

            <span className="min-w-6 text-center text-[11px] font-bold text-mk-ink">
              {quantity}
            </span>

            <button
              type="button"
              disabled={quantity >= stock}
              onClick={() => setQuantity((prev) => Math.min(stock, prev + 1))}
              aria-label="Increase quantity"
              className="flex h-7 w-7 items-center justify-center text-mk-ink transition hover:bg-mk-primary-soft disabled:opacity-30"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={stock < 1 || adding}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-mk-primary to-mk-primary-hover px-3 py-2 text-[10px] font-bold text-white transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingBag size={13} />
          {adding ? "Adding..." : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! Welcome to MineKart. 👋\n\nI am your AI shopping assistant. I can help you discover products, compare prices and find the right product for you.",
      products: [],
    },
  ]);
  const [loading, setLoading] = useState(false);

  const { addToCart } = useCart();
  const { user, setShowLogin } = useUser();

  const handleSend = async (e) => {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: trimmedMessage,
      },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const { data } = await axiosInstance.post("/ai/chat", {
        message: trimmedMessage,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "Sorry, I could not generate a response.",
          products: Array.isArray(data.products) ? data.products : [],
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error.response?.data?.message ||
            "Something went wrong. Please try again.",
          products: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (loading) return;

    setMessages([
      {
        role: "assistant",
        content:
          "Hello! Welcome to MineKart. 👋\n\nHow can I help you with your shopping today?",
        products: [],
      },
    ]);

    setMessage("");
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open MineKart AI"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-mk-primary to-mk-primary-hover text-white shadow-xl shadow-mk-primary/30 transition-all duration-300 hover:scale-110 sm:bottom-7 sm:right-7 sm:h-16 sm:w-16"
        >
          <Bot size={29} strokeWidth={1.8} />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-mk-bg bg-green-500" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[min(680px,calc(100dvh-32px))] w-[calc(100vw-32px)] max-w-[390px] flex-col overflow-hidden rounded-2xl border border-mk-border bg-mk-card shadow-2xl shadow-black/20 sm:bottom-7 sm:right-7">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-mk-primary to-mk-primary-hover px-4 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/15">
                <Bot size={23} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold tracking-wide">
                  MineKart AI
                </h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-white/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                  Your personal shopping assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                disabled={loading}
                title="New conversation"
                aria-label="New conversation"
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="rounded-lg p-2 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>
          </div>

          {/* Welcome Strip */}
          <div className="border-b border-mk-border bg-mk-primary-soft px-4 py-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-mk-primary-hover">
              <Sparkles size={14} />
              Smart shopping starts here
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-mk-bg px-3 py-4 sm:px-4">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex items-start gap-2 ${
                  item.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    item.role === "user"
                      ? "bg-mk-primary text-white"
                      : "border border-mk-border bg-mk-primary-soft text-mk-primary-hover"
                  }`}
                >
                  {item.role === "user" ? (
                    <User size={16} />
                  ) : (
                    <Bot size={17} />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div
                    className={`w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl px-3.5 py-3 text-xs leading-relaxed ${
                      item.role === "user"
                        ? "ml-auto rounded-tr-sm bg-mk-primary text-white"
                        : "rounded-tl-sm border border-mk-border bg-mk-card text-mk-ink shadow-sm"
                    }`}
                  >
                    {renderMessage(item.content)}
                  </div>

                  {/* Product Cards */}
                  {item.role === "assistant" && item.products?.length > 0 && (
                    <div className="space-y-2">
                      <p className="px-1 text-[10px] font-bold text-mk-muted">
                        {item.products.length} matching product
                        {item.products.length > 1 ? "s" : ""}
                      </p>

                      {item.products.map((product) => (
                        <ProductCard
                          key={product._id}
                          product={product}
                          user={user}
                          setShowLogin={setShowLogin}
                          addToCart={addToCart}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-mk-border bg-mk-primary-soft text-mk-primary-hover">
                  <Bot size={17} />
                </div>

                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-mk-border bg-mk-card px-4 py-3">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-mk-primary" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-mk-primary [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-mk-primary [animation-delay:300ms]" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="border-t border-mk-border bg-mk-card p-3 sm:p-4"
          >
            <div className="flex items-center gap-2 rounded-xl border border-mk-border bg-mk-bg p-1.5 pl-3 transition focus-within:border-mk-primary focus-within:ring-2 focus-within:ring-mk-primary/10">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask anything about products..."
                maxLength={1000}
                disabled={loading}
                className="min-w-0 flex-1 bg-transparent py-2 text-xs text-mk-ink outline-none placeholder:text-mk-muted disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!message.trim() || loading}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-mk-primary to-mk-primary-hover text-white transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send size={16} />
              </button>
            </div>

            <p className="mt-2 text-center text-[9px] font-medium text-mk-muted">
              Powered by MineKart AI · Verify product details before purchase
            </p>
          </form>
        </div>
      )}
    </>
  );
}
