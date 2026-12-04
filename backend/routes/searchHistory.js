const express = require("express");
const router = express.Router();

const SearchHistory = require("../model/searchHistory");
const authMiddleware = require("../middleware/authMiddleware");

// Save search history
router.post("/", authMiddleware, async (req, res) => {
  try {
    const query = String(req.body.query || "").trim();

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    if (query.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Search query cannot exceed 200 characters",
      });
    }

    const searchHistory = await SearchHistory.create({
      userId: req.user.userId,
      query,
      normalizedQuery: query.toLowerCase(),
    });

    return res.status(201).json({
      success: true,
      message: "Search history saved successfully",
      searchHistory,
    });
  } catch (error) {
    console.error("Save Search History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save search history",
    });
  }
});

// Get logged-in user's search history
router.get("/", authMiddleware, async (req, res) => {
  try {
    const limit = Math.min(
      Math.max(Number.parseInt(req.query.limit, 10) || 20, 1),
      100,
    );

    const searchHistory = await SearchHistory.find({
      userId: req.user.userId,
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .select("query createdAt");

    return res.status(200).json({
      success: true,
      searchHistory,
    });
  } catch (error) {
    console.error("Get Search History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch search history",
    });
  }
});

module.exports = router;
