const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const Product = require("../model/product");
const ProductViewHistory = require("../model/productViewHistory");
const authMiddleware = require("../middleware/authMiddleware");

// Save logged-in customer's product view
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { productId } = req.body;
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      status: "Active",
    }).select("_id");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const history = await ProductViewHistory.create({
      userId,
      productId,
    });

    return res.status(201).json({
      success: true,
      message: "Product view tracked successfully",
      data: history,
    });
  } catch (error) {
    console.error("Product View History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to track product view",
    });
  }
});

// Get logged-in customer's viewed products
router.get("/", authMiddleware, async (req, res) => {
  try {
    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
      100,
    );

    const history = await ProductViewHistory.find({
      userId: req.user.userId,
    })
      .populate({
        path: "productId",
        match: { status: "Active" },
        select:
          "productName images price discount discountPrice category subCategory brand rating stock",
        populate: [
          { path: "category", select: "categoryName" },
          { path: "subCategory", select: "subCategoryName" },
          { path: "brand", select: "brandName brandLogo" },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(limit);

    const viewedProducts = history
      .filter((item) => item.productId)
      .map((item) => ({
        ...item.productId.toObject(),
        viewedAt: item.createdAt,
      }));

    return res.status(200).json({
      success: true,
      count: viewedProducts.length,
      data: viewedProducts,
    });
  } catch (error) {
    console.error("Get Product View History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch viewed products",
    });
  }
});

module.exports = router;
