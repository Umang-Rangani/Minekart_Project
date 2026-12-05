const fs = require("fs/promises");
const path = require("path");

const MODEL_NAME = "Xenova/clip-vit-base-patch32";

let extractorPromise = null;
let classifierPromise = null;

// Image embedding pipeline
const getExtractor = async () => {
  if (!extractorPromise) {
    extractorPromise = import("@huggingface/transformers")
      .then(({ pipeline }) => pipeline("image-feature-extraction", MODEL_NAME))
      .catch((error) => {
        extractorPromise = null;
        throw error;
      });
  }

  return extractorPromise;
};

// Zero-shot image classification pipeline
const getClassifier = async () => {
  if (!classifierPromise) {
    classifierPromise = import("@huggingface/transformers")
      .then(({ pipeline }) =>
        pipeline("zero-shot-image-classification", MODEL_NAME),
      )
      .catch((error) => {
        classifierPromise = null;
        throw error;
      });
  }

  return classifierPromise;
};

// Convert image source into RawImage
const getRawImage = async (imageSource) => {
  const { RawImage } = await import("@huggingface/transformers");

  let buffer;
  let contentType = "image/jpeg";

  if (Buffer.isBuffer(imageSource)) {
    buffer = imageSource;
  } else if (
    typeof imageSource === "string" &&
    /^https?:\/\//i.test(imageSource)
  ) {
    const response = await fetch(imageSource);

    if (!response.ok) {
      throw new Error(`Unable to download image: ${response.status}`);
    }

    buffer = Buffer.from(await response.arrayBuffer());
    contentType = response.headers.get("content-type") || contentType;
  } else if (typeof imageSource === "string") {
    const publicDirectory = path.resolve(__dirname, "../public");

    const relativePath = imageSource.replace(/^\/+/, "").replace(/\\/g, "/");

    const imagePath = path.resolve(publicDirectory, relativePath);

    const resolvedPath = path.relative(publicDirectory, imagePath);

    if (resolvedPath.startsWith("..") || path.isAbsolute(resolvedPath)) {
      throw new Error("Invalid image path");
    }

    buffer = await fs.readFile(imagePath);

    const extension = path.extname(imagePath).toLowerCase();

    const mimeTypes = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
    };

    contentType = mimeTypes[extension] || contentType;
  } else {
    throw new Error("Invalid image source");
  }

  const blob = new Blob([buffer], {
    type: contentType,
  });

  return RawImage.fromBlob(blob);
};

// Generate 512-dimensional CLIP embedding
const generateImageEmbedding = async (imageSource) => {
  if (!imageSource) {
    throw new Error("Image source is required");
  }

  const extractor = await getExtractor();
  const image = await getRawImage(imageSource);

  const output = await extractor(image, {
    pooling: "mean",
    normalize: true,
  });

  const embedding = Array.from(output.data);

  if (embedding.length !== 512 || !embedding.every(Number.isFinite)) {
    throw new Error("Invalid CLIP image embedding");
  }

  return embedding;
};

// Classify uploaded image against category/subcategory labels
const classifyImage = async (imageSource, candidateLabels) => {
  if (!imageSource) {
    throw new Error("Image source is required");
  }

  if (!Array.isArray(candidateLabels) || candidateLabels.length === 0) {
    throw new Error("Candidate labels are required");
  }

  const labels = [
    ...new Set(
      candidateLabels
        .filter((label) => typeof label === "string")
        .map((label) => label.trim())
        .filter(Boolean),
    ),
  ];

  if (labels.length === 0) {
    throw new Error("No valid candidate labels provided");
  }

  const classifier = await getClassifier();
  const image = await getRawImage(imageSource);

  const results = await classifier(image, labels);

  return results
    .filter(
      (result) =>
        result &&
        typeof result.label === "string" &&
        Number.isFinite(result.score),
    )
    .sort((a, b) => b.score - a.score);
};

module.exports = {
  generateImageEmbedding,
  classifyImage,
  MODEL_NAME,
};
