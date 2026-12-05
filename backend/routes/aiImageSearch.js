const express = require("express");
const multer = require("multer");

const Product = require("../model/product");
const Category = require("../model/category");
const SubCategory = require("../model/subcategory");

const {
  generateImageEmbedding,
  classifyImage,
} = require("../services/clipImageService");

const router = express.Router();

const MIN_SIMILARITY = 0.75;

// Minimum confidence required for category fallback.
// Avoid returning unrelated products on weak classification.
const MIN_CLASSIFICATION_SCORE = 0.3;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP images are allowed"));
    }

    cb(null, true);
  },
});

const calculateCosineSimilarity = (vectorA, vectorB) => {
  if (
    !Array.isArray(vectorA) ||
    !Array.isArray(vectorB) ||
    vectorA.length !== vectorB.length ||
    vectorA.length === 0
  ) {
    return 0;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    magnitudeA += vectorA[i] * vectorA[i];
    magnitudeB += vectorB[i] * vectorB[i];
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);

  if (!denominator) return 0;

  return dotProduct / denominator;
};

const getCleanProducts = (products) => {
  return products.map((product) => {
    const {
      imageEmbedding,
      embeddingModel,
      embeddingUpdatedAt,
      ...productData
    } = product;

    return productData;
  });
};

const getCategoryFallbackProducts = async (imageBuffer) => {
  // Fetch active categories.
  const categories = await Category.find({
    status: "Active",
  }).lean();

  if (!categories.length) {
    return {
      products: [],
      matchType: "none",
      matchedLabel: null,
      confidence: 0,
    };
  }

  // Fetch active subcategories whose parent category is also active.
  const activeSubCategories = await SubCategory.find({
    status: "Active",
  })
    .populate({
      path: "category",
      match: { status: "Active" },
      select: "categoryName",
    })
    .lean();

  const validSubCategories = activeSubCategories.filter(
    (item) => item.category,
  );

  // Build candidates from BOTH categories and subcategories.
  const classificationOptions = [
    ...categories.map((category) => ({
      id: category._id,
      type: "category",
      categoryId: category._id,
      categoryName: category.categoryName,
      label: `a product from the ${category.categoryName} category`,
    })),

    ...validSubCategories.map((item) => ({
      id: item._id,
      type: "subcategory",
      categoryId: item.category._id,
      categoryName: item.category.categoryName,
      subCategoryName: item.subCategoryName,
      label: `a ${item.subCategoryName} product from the ${item.category.categoryName} category`,
    })),
  ];

  if (!classificationOptions.length) {
    return {
      products: [],
      matchType: "none",
      matchedLabel: null,
      confidence: 0,
    };
  }

  // Classify against all available taxonomy candidates.
  const classification = await classifyImage(
    imageBuffer,
    classificationOptions.map((item) => item.label),
  );

  if (!classification.length) {
    return {
      products: [],
      matchType: "none",
      matchedLabel: null,
      confidence: 0,
    };
  }

  const bestClassification = classification[0];

  const bestMatch = classificationOptions.find(
    (item) => item.label === bestClassification.label,
  );

  const confidence = Number(bestClassification.score || 0);

  console.log("AI Image Classification:", {
    label: bestClassification.label,
    type: bestMatch?.type,
    score: confidence,
  });

  // Do not return unrelated products for weak predictions.
  if (!bestMatch || confidence < MIN_CLASSIFICATION_SCORE) {
    return {
      products: [],
      matchType: "none",
      matchedLabel: bestClassification.label,
      confidence,
    };
  }

  let matchedProducts = [];

  if (bestMatch.type === "subcategory") {
    matchedProducts = await Product.find({
      status: "Active",
      subCategory: bestMatch.id,
    }).lean();

    if (matchedProducts.length > 0) {
      return {
        products: matchedProducts,
        matchType: "subcategory",
        matchedLabel: bestMatch.label,
        confidence,
      };
    }

    // Subcategory has no products.
    // Try all products from its parent category.
    matchedProducts = await Product.find({
      status: "Active",
      category: bestMatch.categoryId,
    }).lean();

    return {
      products: matchedProducts,
      matchType: "category",
      matchedLabel: bestMatch.label,
      confidence,
    };
  }

  // Category selected: include products with and without subcategories.
  matchedProducts = await Product.find({
    status: "Active",
    category: bestMatch.categoryId,
  }).lean();

  return {
    products: matchedProducts,
    matchType: "category",
    matchedLabel: bestMatch.label,
    confidence,
  };
};

router.post(
  "/",
  (req, res, next) => {
    upload.single("image")(req, res, (error) => {
      if (error) {
        if (error instanceof multer.MulterError) {
          const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

          return res.status(statusCode).json({
            success: false,
            message:
              error.code === "LIMIT_FILE_SIZE"
                ? "Image size must be less than 4MB"
                : error.message,
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload an image",
        });
      }

      // Step 1: Generate uploaded image embedding.
      const queryEmbedding = await generateImageEmbedding(req.file.buffer);

      // Step 2: Search visually similar products first.
      const products = await Product.find({
        status: "Active",
        imageEmbedding: {
          $exists: true,
          $type: "array",
          $ne: [],
        },
      }).lean();

      const matchedProducts = products
        .map((product) => {
          const similarity = calculateCosineSimilarity(
            queryEmbedding,
            product.imageEmbedding,
          );

          const {
            imageEmbedding,
            embeddingModel,
            embeddingUpdatedAt,
            ...productData
          } = product;

          return {
            ...productData,
            similarity: Number(similarity.toFixed(4)),
          };
        })
        .filter((product) => product.similarity >= MIN_SIMILARITY)
        .sort((a, b) => b.similarity - a.similarity);

      // Step 3: Return visual matches if available.
      if (matchedProducts.length > 0) {
        return res.status(200).json({
          success: true,
          count: matchedProducts.length,
          searchType: "similarity",
          message: "Matching products found",
          data: matchedProducts,
        });
      }

      // Step 4: No visual match. Classify using categories and subcategories.
      const fallbackResult = await getCategoryFallbackProducts(req.file.buffer);

      const fallbackProducts = getCleanProducts(fallbackResult.products);

      return res.status(200).json({
        success: true,
        count: fallbackProducts.length,
        searchType: fallbackResult.matchType,
        matchedCategory: fallbackResult.matchedLabel,
        confidence: fallbackResult.confidence,
        message:
          fallbackProducts.length > 0
            ? "Related category products found"
            : "No relevant products found",
        data: fallbackProducts,
      });
    } catch (error) {
      console.error("AI Image Search Error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to search products using this image",
      });
    }
  },
);

module.exports = router;
