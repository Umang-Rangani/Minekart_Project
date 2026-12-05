require("dotenv").config();

const connectDB = require("../utils/db");
const Product = require("../model/product");

const {
  generateImageEmbedding,
  MODEL_NAME,
} = require("../services/clipImageService");

const BATCH_SIZE = 2;

const backfillImageEmbeddings = async () => {
  try {
    await connectDB();

    const totalProducts = await Product.countDocuments();

    console.log(`\nTotal Products: ${totalProducts}`);

    const products = await Product.find({
      $or: [
        { imageEmbedding: { $exists: false } },
        { imageEmbedding: { $size: 0 } },
      ],
    }).select("_id productName images");

    console.log(`Products requiring embeddings: ${products.length}\n`);

    if (products.length === 0) {
      console.log("All products already have embeddings.");
      return;
    }

    let successCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < products.length; i += BATCH_SIZE) {
      const batch = products.slice(i, i + BATCH_SIZE);

      console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1}...`);

      for (const product of batch) {
        try {
          const imagePath = product.images?.[0];

          if (!imagePath) {
            console.log(`SKIPPED: ${product.productName} - No product image`);
            skippedCount++;
            continue;
          }

          console.log(`Generating: ${product.productName}`);

          const embedding = await generateImageEmbedding(imagePath);

          await Product.updateOne(
            { _id: product._id },
            {
              $set: {
                imageEmbedding: embedding,
                embeddingModel: MODEL_NAME,
                embeddingUpdatedAt: new Date(),
              },
            },
          );

          successCount++;

          console.log(
            `SUCCESS: ${product.productName} - ${embedding.length} dimensions`,
          );
        } catch (error) {
          failedCount++;

          console.error(`FAILED: ${product.productName} - ${error.message}`);
        }
      }

      console.log("");
    }

    console.log("========== BACKFILL SUMMARY ==========");
    console.log(`Total Products: ${totalProducts}`);
    console.log(`Processed Successfully: ${successCount}`);
    console.log(`Failed: ${failedCount}`);
    console.log(`Skipped: ${skippedCount}`);
    console.log("======================================");
  } catch (error) {
    console.error("Backfill Error:", error);
    process.exitCode = 1;
  } finally {
    const mongoose = require("mongoose");

    await mongoose.disconnect();
    console.log("\nMongoDB disconnected.");
  }
};

backfillImageEmbeddings();
