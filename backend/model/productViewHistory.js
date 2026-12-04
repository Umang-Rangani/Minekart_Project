const mongoose = require("mongoose");

const productViewHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserMineKart",
      required: true,
      index: true,
    },

    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductMineKart",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

productViewHistorySchema.index({ userId: 1, createdAt: -1 });

const ProductViewHistory = mongoose.model(
  "ProductViewHistoryMineKart",
  productViewHistorySchema,
);

module.exports = ProductViewHistory;
