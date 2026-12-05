const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProductMineKart",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserMineKart",
      required: true,
      index: true,
    },

    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrderMineKart",
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 2000,
    },

    isVerifiedPurchase: {
      type: Boolean,
      default: true,
    },

    status: {
      type: String,
      enum: ["Approved", "Hidden"],
      default: "Approved",
    },
  },
  {
    timestamps: true,
  },
);

// One review per customer per product
reviewSchema.index(
  {
    productId: 1,
    userId: 1,
  },
  {
    unique: true,
  },
);

const Review =
  mongoose.models.ReviewMineKart ||
  mongoose.model("ReviewMineKart", reviewSchema);

module.exports = Review;
