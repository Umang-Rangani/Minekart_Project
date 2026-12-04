const express = require("express");
const Product = require("../model/product");
const Order = require("../model/order");
const SearchHistory = require("../model/searchHistory");
const ProductViewHistory = require("../model/productViewHistory");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = 6;

    const [searches, views, orders, products] = await Promise.all([
      SearchHistory.find({ userId })
        .sort({ createdAt: -1 })
        .limit(100)
        .select("normalizedQuery createdAt")
        .lean(),

      ProductViewHistory.find({ userId })
        .populate({
          path: "productId",
          match: { status: "Active" },
          select: "category subCategory brand",
          populate: [
            { path: "category", select: "categoryName" },
            { path: "subCategory", select: "subCategoryName" },
            { path: "brand", select: "brandName" },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(100),

      Order.find({
        userId,
        orderStatus: "Delivered",
        returnStatus: {
          $nin: [
            "Requested",
            "Approved",
            "Pickup Scheduled",
            "Item Received",
            "Refund Processing",
            "Refunded",
          ],
        },
      })
        .populate({
          path: "items.productId",
          match: { status: "Active" },
          select: "category subCategory brand",
          populate: [
            { path: "category", select: "categoryName" },
            { path: "subCategory", select: "subCategoryName" },
            { path: "brand", select: "brandName" },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(100),

      Product.find({
        status: "Active",
        stock: { $gt: 0 },
      })
        .populate("category", "categoryName status")
        .populate("subCategory", "subCategoryName")
        .populate("brand", "brandName")
        .lean(),
    ]);

    const categoryScores = new Map();
    const subCategoryScores = new Map();
    const brandScores = new Map();
    const purchasedProductIds = new Set();

    const addScore = (map, id, weight) => {
      if (!id) return;

      const key = id.toString();
      map.set(key, (map.get(key) || 0) + weight);
    };

    const getSearchWeight = (date) => {
      const ageInHours =
        (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60);

      if (ageInHours <= 24) return 4;
      if (ageInHours <= 24 * 7) return 3;
      if (ageInHours <= 24 * 30) return 2;

      return 1;
    };

    const addProductInterest = (product, weight) => {
      if (!product) return;

      addScore(categoryScores, product.category?._id, weight);
      addScore(subCategoryScores, product.subCategory?._id, weight);
      addScore(brandScores, product.brand?._id, weight);
    };

    // Product views
    for (const history of views) {
      addProductInterest(history.productId, 3);
    }

    // Previous delivered purchases
    for (const order of orders) {
      for (const item of order.items) {
        const product = item.productId;

        if (!product) continue;

        purchasedProductIds.add(product._id.toString());

        const quantity = Math.max(Number(item.quantity) || 1, 1);
        const weight = 5 * Math.min(quantity, 3);

        addProductInterest(product, weight);
      }
    }

    // Search history matching for customer interests
    for (const search of searches) {
      const query = search.normalizedQuery?.trim().toLowerCase();

      if (!query) continue;

      const words = query.split(/\s+/).filter(Boolean);

      const matchedProducts = products.filter((product) => {
        const searchableText = [
          product.productName,
          product.description,
          product.category?.categoryName,
          product.subCategory?.subCategoryName,
          product.brand?.brandName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return words.every((word) => searchableText.includes(word));
      });

      const weight = getSearchWeight(search.createdAt);

      const matchedCategories = new Set();
      const matchedSubCategories = new Set();
      const matchedBrands = new Set();

      for (const product of matchedProducts) {
        const categoryId = product.category?._id?.toString();
        const subCategoryId = product.subCategory?._id?.toString();
        const brandId = product.brand?._id?.toString();

        if (categoryId && !matchedCategories.has(categoryId)) {
          matchedCategories.add(categoryId);
          addScore(categoryScores, categoryId, weight);
        }

        if (subCategoryId && !matchedSubCategories.has(subCategoryId)) {
          matchedSubCategories.add(subCategoryId);
          addScore(subCategoryScores, subCategoryId, weight);
        }

        if (brandId && !matchedBrands.has(brandId)) {
          matchedBrands.add(brandId);
          addScore(brandScores, brandId, weight);
        }
      }
    }

    // Match products with the latest search only
    const latestSearch = searches.find((search) =>
      search.normalizedQuery?.trim(),
    );

    let latestSearchProducts = [];

    if (latestSearch) {
      const query = latestSearch.normalizedQuery.trim().toLowerCase();
      const words = query.split(/\s+/).filter(Boolean);

      latestSearchProducts = products.filter((product) => {
        if (purchasedProductIds.has(product._id.toString())) {
          return false;
        }

        if (product.category && product.category.status !== "Active") {
          return false;
        }

        const searchableText = [
          product.productName,
          product.description,
          product.category?.categoryName,
          product.subCategory?.subCategoryName,
          product.brand?.brandName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return words.every((word) => searchableText.includes(word));
      });
    }

    // Sort latest search matches by interest and popularity
    latestSearchProducts.sort((a, b) => {
      const scoreA =
        (categoryScores.get(a.category?._id?.toString()) || 0) +
        (subCategoryScores.get(a.subCategory?._id?.toString()) || 0) +
        (brandScores.get(a.brand?._id?.toString()) || 0);

      const scoreB =
        (categoryScores.get(b.category?._id?.toString()) || 0) +
        (subCategoryScores.get(b.subCategory?._id?.toString()) || 0) +
        (brandScores.get(b.brand?._id?.toString()) || 0);

      return (
        scoreB - scoreA ||
        (b.soldCount || 0) - (a.soldCount || 0) ||
        (b.rating || 0) - (a.rating || 0) ||
        new Date(b.createdAt) - new Date(a.createdAt)
      );
    });

    // Recently viewed products - latest viewed first
    const recentlyViewedProducts = [];
    const viewedProductIds = new Set();

    for (const history of views) {
      const product = history.productId;

      if (!product) continue;

      const productId = product._id.toString();

      if (
        viewedProductIds.has(productId) ||
        purchasedProductIds.has(productId)
      ) {
        continue;
      }

      const fullProduct = products.find(
        (item) => item._id.toString() === productId,
      );

      if (!fullProduct) continue;

      viewedProductIds.add(productId);
      recentlyViewedProducts.push(fullProduct);
    }

    // Product recommendation scoring
    const recommendations = products
      .filter((product) => {
        if (purchasedProductIds.has(product._id.toString())) {
          return false;
        }

        if (product.category && product.category.status !== "Active") {
          return false;
        }

        return true;
      })
      .map((product) => {
        const categoryScore =
          categoryScores.get(product.category?._id?.toString()) || 0;

        const subCategoryScore =
          subCategoryScores.get(product.subCategory?._id?.toString()) || 0;

        const brandScore = brandScores.get(product.brand?._id?.toString()) || 0;

        const recommendationScore =
          categoryScore + subCategoryScore + brandScore;

        return {
          ...product,
          recommendationScore,
        };
      })
      .sort((a, b) => {
        if (b.recommendationScore !== a.recommendationScore) {
          return b.recommendationScore - a.recommendationScore;
        }

        return (
          (b.soldCount || 0) - (a.soldCount || 0) ||
          (b.rating || 0) - (a.rating || 0) ||
          new Date(b.createdAt) - new Date(a.createdAt)
        );
      });

    const hasInterests =
      categoryScores.size > 0 ||
      subCategoryScores.size > 0 ||
      brandScores.size > 0;

    const personalizedProducts = recommendations.filter(
      (product) => product.recommendationScore > 0,
    );

    const fallbackProducts = recommendations.filter(
      (product) => product.recommendationScore === 0,
    );

    // Final priority: latest search, recently viewed, personalized, popular
    const selectedProductIds = new Set();
    const data = [];

    const addProducts = (list) => {
      for (const product of list) {
        const productId = product._id.toString();

        if (selectedProductIds.has(productId)) continue;
        if (data.length >= limit) break;

        selectedProductIds.add(productId);
        data.push(product);
      }
    };

    addProducts(latestSearchProducts);
    addProducts(recentlyViewedProducts);
    addProducts(personalizedProducts);
    addProducts(fallbackProducts);

    return res.status(200).json({
      success: true,
      message: "Personalized recommendations fetched successfully",
      recommendationType: latestSearchProducts.length
        ? "search-based"
        : hasInterests
          ? "personalized"
          : "popular",
      count: data.length,
      data,
    });
  } catch (error) {
    console.error("Recommendations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch recommendations",
    });
  }
});

module.exports = router;
