const express = require("express");

const router = express.Router();

const SearchHistory = require("../model/searchHistory");
const ProductViewHistory = require("../model/productViewHistory");
const Order = require("../model/order");
const Product = require("../model/product");
const authMiddleware = require("../middleware/authMiddleware");

const addInterest = (map, id, name, weight) => {
  if (!id || !name) return;

  const key = id.toString();

  if (!map.has(key)) {
    map.set(key, {
      id: key,
      name,
      score: 0,
      activityCount: 0,
    });
  }

  const interest = map.get(key);

  interest.score += weight;
  interest.activityCount += 1;
};

// Search recency weight
const getSearchWeight = (searchedAt) => {
  const now = Date.now();
  const searchTime = new Date(searchedAt).getTime();

  const ageInHours = (now - searchTime) / (1000 * 60 * 60);

  if (ageInHours <= 24) return 4;
  if (ageInHours <= 24 * 7) return 3;
  if (ageInHours <= 24 * 30) return 2;

  return 1;
};

// Match search query with product information
const isSearchMatch = (query, product) => {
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

  const searchWords = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  if (!searchWords.length) return false;

  return searchWords.every((word) => searchableText.includes(word));
};

router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const [searchHistory, viewHistory, orders, activeProducts] =
      await Promise.all([
        SearchHistory.find({ userId })
          .sort({ createdAt: -1 })
          .limit(100)
          .select("normalizedQuery createdAt"),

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

        Product.find({ status: "Active" })
          .select("productName description category subCategory brand")
          .populate([
            { path: "category", select: "categoryName" },
            { path: "subCategory", select: "subCategoryName" },
            { path: "brand", select: "brandName" },
          ])
          .limit(2000)
          .lean(),
      ]);

    const categoryMap = new Map();
    const subCategoryMap = new Map();
    const brandMap = new Map();

    // Product view interests: weight 3
    for (const history of viewHistory) {
      const product = history.productId;

      if (!product) continue;

      addInterest(
        categoryMap,
        product.category?._id,
        product.category?.categoryName,
        3,
      );

      addInterest(
        subCategoryMap,
        product.subCategory?._id,
        product.subCategory?.subCategoryName,
        3,
      );

      addInterest(brandMap, product.brand?._id, product.brand?.brandName, 3);
    }

    // Purchase interests: weight 5
    for (const order of orders) {
      for (const item of order.items) {
        const product = item.productId;

        if (!product) continue;

        const quantity = Math.max(Number(item.quantity) || 1, 1);
        const weight = 5 * Math.min(quantity, 3);

        addInterest(
          categoryMap,
          product.category?._id,
          product.category?.categoryName,
          weight,
        );

        addInterest(
          subCategoryMap,
          product.subCategory?._id,
          product.subCategory?.subCategoryName,
          weight,
        );

        addInterest(
          brandMap,
          product.brand?._id,
          product.brand?.brandName,
          weight,
        );
      }
    }

    // Search-based interests with recency weighting
    const searchKeywords = [];

    for (const search of searchHistory) {
      const query = search.normalizedQuery?.trim().toLowerCase();

      if (!query) continue;

      const weight = getSearchWeight(search.createdAt);

      const matchedProducts = activeProducts.filter((product) =>
        isSearchMatch(query, product),
      );

      // Avoid counting the same category/brand multiple times
      // for one search event.
      const matchedCategories = new Set();
      const matchedSubCategories = new Set();
      const matchedBrands = new Set();

      for (const product of matchedProducts) {
        const categoryId = product.category?._id?.toString();
        const subCategoryId = product.subCategory?._id?.toString();
        const brandId = product.brand?._id?.toString();

        if (categoryId && !matchedCategories.has(categoryId)) {
          matchedCategories.add(categoryId);

          addInterest(
            categoryMap,
            categoryId,
            product.category?.categoryName,
            weight,
          );
        }

        if (subCategoryId && !matchedSubCategories.has(subCategoryId)) {
          matchedSubCategories.add(subCategoryId);

          addInterest(
            subCategoryMap,
            subCategoryId,
            product.subCategory?.subCategoryName,
            weight,
          );
        }

        if (brandId && !matchedBrands.has(brandId)) {
          matchedBrands.add(brandId);

          addInterest(brandMap, brandId, product.brand?.brandName, weight);
        }
      }

      searchKeywords.push({
        query,
        searchedAt: search.createdAt,
        weight,
        matchedProducts: matchedProducts.length,
      });
    }

    const sortInterests = (map) =>
      Array.from(map.values()).sort((a, b) => b.score - a.score);

    return res.status(200).json({
      success: true,
      message: "Customer interests calculated successfully",

      data: {
        categories: sortInterests(categoryMap),
        subCategories: sortInterests(subCategoryMap),
        brands: sortInterests(brandMap),

        searchKeywords,

        activitySummary: {
          totalSearches: searchKeywords.length,

          totalProductViews: viewHistory.filter((item) => item.productId)
            .length,

          totalPurchasedProducts: orders.reduce(
            (total, order) =>
              total + order.items.filter((item) => item.productId).length,
            0,
          ),

          totalActiveProductsAnalyzed: activeProducts.length,
        },
      },
    });
  } catch (error) {
    console.error("Customer Interests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to calculate customer interests",
    });
  }
});

module.exports = router;
