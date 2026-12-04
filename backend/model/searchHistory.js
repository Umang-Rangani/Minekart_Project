const mongoose = require("mongoose");

const searchHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserMineKart",
      required: true,
      index: true,
    },

    query: {
      type: String,
      required: true,
      trim: true,
    },

    normalizedQuery: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
  },
  {
    timestamps: true,
  },
);

searchHistorySchema.index({ userId: 1, createdAt: -1 });

const SearchHistory = mongoose.model(
  "SearchHistoryMineKart",
  searchHistorySchema,
);

module.exports = SearchHistory;
