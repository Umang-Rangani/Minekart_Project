const express = require("express");
const jwt = require("jsonwebtoken");

const Product = require("../model/product");
const Category = require("../model/category");
const SubCategory = require("../model/subcategory");
const Brand = require("../model/brand");
const Order = require("../model/order");

const { chatWithAI, analyzeProductIntent } = require("../services/aiService");

const router = express.Router();

// Optional Authentication
const optionalAuth = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      req.user = null;
      return next();
    }

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    req.user = null;
    next();
  }
};

// Escape regex special characters
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Search keywords fallback
const getSearchKeywords = (message) => {
  const stopWords = [
    "i",
    "me",
    "my",
    "we",
    "our",
    "you",
    "your",
    "the",
    "a",
    "an",
    "is",
    "are",
    "am",
    "was",
    "were",
    "be",
    "been",
    "being",
    "do",
    "does",
    "did",
    "can",
    "could",
    "would",
    "should",
    "what",
    "which",
    "who",
    "where",
    "when",
    "why",
    "how",
    "show",
    "find",
    "search",
    "give",
    "get",
    "want",
    "need",
    "looking",
    "for",
    "please",
    "some",
    "any",
    "more",
    "to",
    "of",
    "in",
    "on",
    "at",
    "with",
    "and",
    "or",
    "this",
    "that",
    "these",
    "those",
    "it",
    "its",
    "best",
    "good",
    "new",
    "available",
    "product",
    "products",
    "buy",
    "purchase",
    "recommend",
    "recommendation",
    "suggest",
    "under",
    "below",
    "above",
    "between",
    "price",
    "cost",
  ];

  return [
    ...new Set(
      message
        .toLowerCase()
        .replace(/[^\w\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 1 && !stopWords.includes(word)),
    ),
  ].slice(0, 8);
};

// General conversation detection
const isGeneralMessage = (message) => {
  const text = message.trim().toLowerCase();

  const patterns = [
    /^(hi|hello|hey|hii|heyy|good morning|good afternoon|good evening)[!. ]*$/,
    /^(thanks|thank you|thankyou|ok|okay|bye|goodbye)[!. ]*$/,
    /^(how are you|how are you doing)[?!. ]*$/,
    /^(who are you|what are you|what can you do)[?!. ]*$/,
    /^(help|help me|what is minekart)[?!. ]*$/,
    /^(what is your name|tell me about yourself)[?!. ]*$/,
  ];

  return patterns.some((pattern) => pattern.test(text));
};

// Order-related question detection
const isOrderQuery = (message) => {
  return /\b(my order|my orders|order history|recent order|recent orders|last order|previous order|purchase history|my purchase|my purchases|track order|track my order|order status|order details|delivery status|payment status|return status|cancelled order|cancel order|shipped|delivered|out for delivery|refund status|MNK-\d{2}-\d+)\b/i.test(
    message,
  );
};

// Product search detection
const isProductQuery = (message) => {
  if (isGeneralMessage(message) || isOrderQuery(message)) {
    return false;
  }

  const productIntent =
    /\b(show|find|search|recommend|suggest|buy|purchase|looking for|want to buy|need|price|cost|under|below|compare|product|products|available|shop|shopping)\b/i;

  if (productIntent.test(message)) return true;

  return getSearchKeywords(message).length > 0;
};

// Create regex conditions
const createSearchConditions = (fields, terms) => {
  return terms.flatMap((term) => {
    const regex = new RegExp(escapeRegex(term), "i");

    return fields.map((field) => ({
      [field]: regex,
    }));
  });
};

// AI-powered product search

const getRelevantProducts = async (message) => {
  try {
    const text = message.toLowerCase();

    // Strict ear-related product search
    const isEarQuery =
      /\b(ear|ears|earbud|earbuds|earphone|earphones|headphone|headphones|headset|headsets|airpods|airdopes)\b/i.test(
        text,
      );

    if (isEarQuery) {
      const audioRegex =
        /\b(earbuds?|earphones?|headphones?|headsets?|airpods?|airdopes?|tws)\b/i;

      const [categories, subCategories] = await Promise.all([
        Category.find({
          status: "Active",
          $or: [{ categoryName: audioRegex }, { description: audioRegex }],
        })
          .select("_id")
          .lean(),

        SubCategory.find({
          status: "Active",
          $or: [{ subCategoryName: audioRegex }, { description: audioRegex }],
        })
          .select("_id")
          .lean(),
      ]);

      const conditions = [{ productName: audioRegex }];

      if (categories.length) {
        conditions.push({
          category: {
            $in: categories.map((item) => item._id),
          },
        });
      }

      if (subCategories.length) {
        conditions.push({
          subCategory: {
            $in: subCategories.map((item) => item._id),
          },
        });
      }

      const products = await Product.find({
        status: "Active",
        $or: conditions,
      })
        .populate({
          path: "category",
          match: { status: "Active" },
          select: "categoryName",
        })
        .populate({
          path: "brand",
          match: { status: "Active" },
          select: "brandName",
        })
        .populate({
          path: "subCategory",
          match: { status: "Active" },
          select: "subCategoryName",
        })
        .sort({ createdAt: -1 })
        .limit(8)
        .lean();

      return products
        .filter((product) => {
          if (!product.category) return false;

          // Final strict verification:
          // Product name, category or subcategory must be audio-related.
          return (
            audioRegex.test(product.productName || "") ||
            audioRegex.test(product.category.categoryName || "") ||
            audioRegex.test(product.subCategory?.subCategoryName || "")
          );
        })
        .map((product) => {
          const sellingPrice =
            product.discount > 0 && product.discountPrice > 0
              ? product.discountPrice
              : product.price;

          return {
            _id: product._id.toString(),
            name: product.productName,
            description: product.description || "",
            images: product.images || [],
            category: product.category?.categoryName || "",
            subCategory: product.subCategory?.subCategoryName || "",
            brand: product.brand?.brandName || "",
            sizes: product.sizes || [],
            price: product.price,
            originalPrice: product.price,
            sellingPrice,
            discount: product.discount || 0,
            rating: product.rating || 0,
            stock: product.stock || 0,
            availability: product.stock > 0,
            warranty: product.warranty || "",
            warrantyDuration: product.warrantyDuration || "",
            warrantyType: product.warrantyType || "No Warranty",
            returnPolicy: product.returnPolicy || "",
            deliveryInfo: product.deliveryInfo || "",
          };
        });
    }

    // Existing AI-powered search for other product queries
    let searchTerms = [];
    let categoryTerm = "";

    const intentResult = await analyzeProductIntent(message);

    if (intentResult?.intent === "general_conversation") {
      return [];
    }

    searchTerms = Array.isArray(intentResult?.searchTerms)
      ? intentResult.searchTerms
      : [];

    categoryTerm =
      typeof intentResult?.category === "string"
        ? intentResult.category.trim()
        : "";

    const originalKeywords = getSearchKeywords(message);

    const terms = [
      ...new Set(
        [...searchTerms, categoryTerm, ...originalKeywords]
          .filter((term) => typeof term === "string" && term.trim().length > 1)
          .map((term) => term.trim().toLowerCase()),
      ),
    ].slice(0, 15);

    if (!terms.length) return [];

    const categoryConditions = createSearchConditions(
      ["categoryName", "description"],
      terms,
    );

    const subCategoryConditions = createSearchConditions(
      ["subCategoryName", "description"],
      terms,
    );

    const brandConditions = createSearchConditions(
      ["brandName", "description"],
      terms,
    );

    const [categories, subCategories, brands] = await Promise.all([
      Category.find({
        status: "Active",
        $or: categoryConditions,
      })
        .select("_id")
        .lean(),

      SubCategory.find({
        status: "Active",
        $or: subCategoryConditions,
      })
        .select("_id")
        .lean(),

      Brand.find({
        status: "Active",
        $or: brandConditions,
      })
        .select("_id")
        .lean(),
    ]);

    const productConditions = createSearchConditions(
      ["productName", "description"],
      terms,
    );

    if (categories.length) {
      productConditions.push({
        category: { $in: categories.map((item) => item._id) },
      });
    }

    if (subCategories.length) {
      productConditions.push({
        subCategory: {
          $in: subCategories.map((item) => item._id),
        },
      });
    }

    if (brands.length) {
      productConditions.push({
        brand: { $in: brands.map((item) => item._id) },
      });
    }

    const products = await Product.find({
      status: "Active",
      $or: productConditions,
    })
      .populate({
        path: "category",
        match: { status: "Active" },
        select: "categoryName",
      })
      .populate({
        path: "brand",
        match: { status: "Active" },
        select: "brandName",
      })
      .populate({
        path: "subCategory",
        match: { status: "Active" },
        select: "subCategoryName",
      })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    return products
      .filter((product) => product.category)
      .map((product) => {
        const sellingPrice =
          product.discount > 0 && product.discountPrice > 0
            ? product.discountPrice
            : product.price;

        return {
          _id: product._id.toString(),
          name: product.productName,
          description: product.description || "",
          images: product.images || [],
          category: product.category?.categoryName || "",
          subCategory: product.subCategory?.subCategoryName || "",
          brand: product.brand?.brandName || "",
          sizes: product.sizes || [],
          price: product.price,
          originalPrice: product.price,
          sellingPrice,
          discount: product.discount || 0,
          rating: product.rating || 0,
          stock: product.stock || 0,
          availability: product.stock > 0,
          warranty: product.warranty || "",
          warrantyDuration: product.warrantyDuration || "",
          warrantyType: product.warrantyType || "No Warranty",
          returnPolicy: product.returnPolicy || "",
          deliveryInfo: product.deliveryInfo || "",
        };
      });
  } catch (error) {
    console.error("Relevant Products Search Error:", error);
    throw error;
  }
};

// Fetch only the logged-in customer's orders
const getMyOrders = async (userId, message) => {
  const orderIdMatch = message.match(/MNK-\d{2}-\d+/i);

  const query = { userId };

  if (orderIdMatch) {
    query.orderId = orderIdMatch[0].toUpperCase();

    const order = await Order.findOne(query).lean();

    return order ? [order] : [];
  }

  return Order.find(query).sort({ createdAt: -1 }).limit(10).lean();
};

// Safe order data for AI
const prepareOrderData = (orders) => {
  return orders.map((order) => ({
    orderId: order.orderId,
    orderDate: order.createdAt,
    items: (order.items || []).map((item) => ({
      productName: item.productName,
      quantity: item.quantity,
      size: item.size || null,
      price: item.price,
      discountPrice: item.discountPrice,
      totalPrice: item.totalPrice,
    })),
    subtotal: order.subtotal,
    deliveryCharge: order.deliveryCharge,
    tax: order.tax,
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    cancellationReason: order.cancellationReason,
    returnStatus: order.returnStatus,
    returnReason: order.returnReason,
    refundAmount: order.refundAmount,
    refundedAt: order.refundedAt,
  }));
};

// POST /ai/chat
router.post("/chat", optionalAuth, async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (message.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 1000 characters.",
      });
    }

    const userMessage = message.trim();

    const orderIntent = isOrderQuery(userMessage);
    const productIntent = isProductQuery(userMessage);

    // Guest cannot access personal order history
    if (orderIntent && !req.user?.userId) {
      return res.status(200).json({
        success: true,
        reply:
          "Please log in to your MineKart account so I can securely help you with your order history and order status. 🔐",
        products: [],
      });
    }

    // Fetch verified database information
    const products = productIntent
      ? await getRelevantProducts(userMessage)
      : [];

    const orders = orderIntent
      ? await getMyOrders(req.user.userId, userMessage)
      : [];

    const verifiedOrders = prepareOrderData(orders);

    const input = [
      {
        role: "user",
        content: `
Customer question:
${userMessage}

Verified products from MineKart database:
${JSON.stringify(products)}

Verified orders belonging ONLY to the authenticated customer:
${JSON.stringify(verifiedOrders)}

Instructions:
1. You are MineKart's friendly AI shopping assistant.
2. Answer naturally, clearly and helpfully.
3. Recommend products only from the verified product data.
4. Never invent product names, prices, discounts, ratings or stock.
5. Use sellingPrice as the current selling price.
6. For order questions, use only the verified order data above.
7. Never invent an order ID, order date, order item, amount, payment status or order status.
8. If no matching order is found, politely say that no matching order was found in this account.
9. If the customer asks about their latest order, use the most recent order.
10. Explain orderStatus and paymentStatus separately.
11. If the customer asks about a specific order ID, answer only about that order.
12. Never reveal another customer's information.
13. Never reveal private shipping address, phone number, JWT, payment credentials, Razorpay IDs or signatures.
14. Do not claim that an order was cancelled, returned, refunded or modified unless verified data confirms it.
15. For general greetings, respond normally.
16. Do not claim that an order was placed or a payment was completed by this chatbot.
17. If no verified products are provided, do not invent or recommend products.
18. Keep responses concise and friendly.
        `.trim(),
      },
    ];

    const reply = await chatWithAI(input);

    return res.status(200).json({
      success: true,
      reply: reply || "Sorry, I could not generate a response.",
      products,
    });
  } catch (error) {
    console.error("AI Chatbot Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again.",
    });
  }
});

module.exports = router;
