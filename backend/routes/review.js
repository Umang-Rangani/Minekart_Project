const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const Review = require("../model/review");
const Product = require("../model/product");
const Order = require("../model/order");
const { analyzeCustomerReviews } = require("../services/aiService");
const { requirePermission } = require("../middleware/permissionMiddleware");
const { SECTION_KEYS, ACTIONS } = require("../constants/permission");

// Recalculate product rating and review count
const updateProductRating = async (productId) => {
  const result = await Review.aggregate([
    {
      $match: {
        productId: new mongoose.Types.ObjectId(productId),
        status: "Approved",
      },
    },
    {
      $group: {
        _id: "$productId",
        averageRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const rating = result.length ? Number(result[0].averageRating.toFixed(1)) : 0;

  const reviewCount = result.length ? result[0].totalReviews : 0;

  await Product.findByIdAndUpdate(productId, {
    $set: {
      rating,
      reviewCount,
    },
  });
};

// Get reviews for a product
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const reviews = await Review.find({
      productId,
      status: "Approved",
    })
      .populate("userId", "name profilePhoto")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Get product reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch reviews",
    });
  }
});

// Add review (verified delivered purchase only)
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { productId, rating, title, comment } = req.body;
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (
      typeof comment !== "string" ||
      comment.trim().length < 5 ||
      comment.trim().length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message: "Review must contain 5 to 2000 characters",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const existingReview = await Review.findOne({
      productId,
      userId,
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    const eligibleOrder = await Order.findOne({
      userId,
      orderStatus: "Delivered",
      "items.productId": productId,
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
    }).select("_id");

    if (!eligibleOrder) {
      return res.status(403).json({
        success: false,
        message: "You can review only products from delivered orders",
      });
    }

    const review = await Review.create({
      productId,
      userId,
      orderId: eligibleOrder._id,
      rating: numericRating,
      title: typeof title === "string" ? title.trim().slice(0, 100) : "",
      comment: comment.trim(),
      isVerifiedPurchase: true,
    });

    await updateProductRating(productId);

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    console.error("Create review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit review",
    });
  }
});

// Get logged-in customer's reviews
router.get("/my-reviews", authMiddleware, async (req, res) => {
  try {
    const reviews = await Review.find({
      userId: req.user.userId,
    })
      .populate("productId", "productName images slug")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Get my reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your reviews",
    });
  }
});

// Admin-only AI Review Analysis
router.post(
  "/ai-analysis",
  authMiddleware,
  requirePermission(
    SECTION_KEYS.ReviewAnalysis,
    ACTIONS.ReviewAnalysis.ANALYZE,
  ),
  async (req, res) => {
    try {
      const totalReviews = await Review.countDocuments({
        status: "Approved",
      });

      if (totalReviews === 0) {
        return res.status(404).json({
          success: false,
          message: "No approved reviews available for analysis",
        });
      }

      // Analyze latest 200 approved reviews to control AI token usage
      const reviews = await Review.find({
        status: "Approved",
      })
        .populate("productId", "productName")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      const formattedReviews = reviews.map((review) => ({
        productName: review.productId?.productName || "Unknown Product",
        rating: review.rating,
        title: review.title || "",
        comment: review.comment,
      }));

      const analysis = await analyzeCustomerReviews(formattedReviews);

      return res.status(200).json({
        success: true,
        message: "AI review analysis generated successfully",
        totalReviews,
        analyzedReviews: formattedReviews.length,
        analysis,
      });
    } catch (error) {
      console.error("AI Review Analysis error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to generate AI review analysis",
      });
    }
  },
);

// Admin-only Product-wise AI Review Analysis
router.post(
  "/ai-analysis/product/:productId",
  authMiddleware,
  requirePermission(
    SECTION_KEYS.ReviewAnalysis,
    ACTIONS.ReviewAnalysis.ANALYZE,
  ),
  async (req, res) => {
    try {
      const { productId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID",
        });
      }

      const product = await Product.findById(productId).select("productName");

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      const totalReviews = await Review.countDocuments({
        productId,
        status: "Approved",
      });

      if (totalReviews === 0) {
        return res.status(404).json({
          success: false,
          message: "No approved reviews available for this product",
        });
      }

      // Analyze latest 200 approved reviews of selected product
      const reviews = await Review.find({
        productId,
        status: "Approved",
      })
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

      const formattedReviews = reviews.map((review) => ({
        productName: product.productName || "Unknown Product",
        rating: review.rating,
        title: review.title || "",
        comment: review.comment,
      }));

      const analysis = await analyzeCustomerReviews(formattedReviews);

      return res.status(200).json({
        success: true,
        message: "Product review analysis generated successfully",
        product: {
          _id: product._id,
          productName: product.productName,
        },
        totalReviews,
        analyzedReviews: formattedReviews.length,
        analysis,
      });
    } catch (error) {
      console.error("Product AI Review Analysis error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to generate product review analysis",
      });
    }
  },
);

// Edit own review
router.put("/:reviewId", authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, title, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findOne({
      _id: reviewId,
      userId: req.user.userId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);

      if (
        !Number.isInteger(numericRating) ||
        numericRating < 1 ||
        numericRating > 5
      ) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 1 and 5",
        });
      }

      review.rating = numericRating;
    }

    if (title !== undefined) {
      if (typeof title !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid review title",
        });
      }

      review.title = title.trim().slice(0, 100);
    }

    if (comment !== undefined) {
      if (
        typeof comment !== "string" ||
        comment.trim().length < 5 ||
        comment.trim().length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: "Review must contain 5 to 2000 characters",
        });
      }

      review.comment = comment.trim();
    }

    await review.save();

    await updateProductRating(review.productId);

    return res.status(200).json({
      success: true,
      message: "Review updated successfully",
      review,
    });
  } catch (error) {
    console.error("Update review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update review",
    });
  }
});

// Delete own review
router.delete("/:reviewId", authMiddleware, async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findOneAndDelete({
      _id: reviewId,
      userId: req.user.userId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    await updateProductRating(review.productId);

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete review",
    });
  }
});

module.exports = router;
