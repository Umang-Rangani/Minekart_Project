// ! ai

const { GoogleGenAI } = require("@google/genai");

let gemini = null;

const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured");
  }

  if (!gemini) {
    gemini = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  return gemini;
};

const wait = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

const MODEL_NAME = "gemini-3.5-flash-lite";


// Understand customer shopping intent for AI Smart Search
const analyzeProductIntent = async (message) => {
  const client = getGeminiClient();

  const prompt = `
You are MineKart's AI shopping search analyzer.

Analyze the customer's shopping request and identify the PRIMARY product type.

Customer message:
${JSON.stringify(message)}

MineKart category catalog:
- Fashion
- Shoes
- Mobiles
- Laptops
- Audio & Video
- Watches
- Beauty and Grooming
- Sports

MineKart subcategory catalog:
- Smart watches (Watches)
- Face Wash (Beauty and Grooming)
- Earphones (Audio & Video)
- Fitness (Sports)
- Cricket (Sports)
- Student Laptop (Laptops)
- Smartphones (Mobiles)
- Sports Shoes (Shoes)
- Women Shoes (Shoes)
- Men Shoes (Shoes)
- Women (Fashion)
- Men (Fashion)

Return:
1. intent: product_search or general_conversation
2. category: exact category name from the catalog, otherwise empty string.
3. subCategory: exact subcategory name from the catalog, otherwise empty string.
4. productType: primary product/model being searched.
5. minPrice: minimum budget, otherwise 0.
6. maxPrice: maximum budget, otherwise 0.
7. sort: relevance, price_low, price_high or rating.

Important rules:
- Identify only the primary product type. Never return unrelated synonyms.
- "mobile", "mobiles", "smartphone" => category Mobiles, subCategory Smartphones.
- "earphone", "earphones", "earbuds", "headphones" => category Audio & Video, subCategory Earphones.
- "laptop" => category Laptops. Use Student Laptop only when the customer specifically asks for a student laptop.
- "smart watch", "smartwatch" => category Watches, subCategory Smart watches.
- Never select Audio & Video for a mobile search.
- Never select Mobiles for an earphone search.
- category and subCategory must match the catalog exactly.
- If a product type cannot be mapped confidently, leave category and subCategory empty.
- productType should contain the main product or specific model, not a list of synonyms.
- "under 2000", "below 2000", "less than 2000" means maxPrice 2000.
- "above 500", "more than 500" means minPrice 500.
- "between 500 and 2000" means minPrice 500 and maxPrice 2000.
- "cheapest" means price_low.
- "most expensive" means price_high.
- "best rated" means rating.
- For normal greetings or conversation, use general_conversation.
- If no price filter is specified, use 0.
- Default sort is relevance.
- Return only valid JSON.
`;

  const config = {
    responseMimeType: "application/json",
    responseJsonSchema: {
      type: "object",
      properties: {
        intent: {
          type: "string",
          enum: ["product_search", "general_conversation"],
        },
        category: {
          type: "string",
          enum: [
            "",
            "Fashion",
            "Shoes",
            "Mobiles",
            "Laptops",
            "Audio & Video",
            "Watches",
            "Beauty and Grooming",
            "Sports",
          ],
        },
        subCategory: {
          type: "string",
          enum: [
            "",
            "Smart watches",
            "Face Wash",
            "Earphones",
            "Fitness",
            "Cricket",
            "Student Laptop",
            "Smartphones",
            "Sports Shoes",
            "Women Shoes",
            "Men Shoes",
            "Women",
            "Men",
          ],
        },
        productType: {
          type: "string",
        },
        minPrice: {
          type: "number",
        },
        maxPrice: {
          type: "number",
        },
        sort: {
          type: "string",
          enum: ["relevance", "price_low", "price_high", "rating"],
        },
      },
      required: [
        "intent",
        "category",
        "subCategory",
        "productType",
        "minPrice",
        "maxPrice",
        "sort",
      ],
    },
    maxOutputTokens: 400,
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config,
      });

      const result = JSON.parse(response.text);

      const validPrice = (value) => {
        const number = Number(value);
        return Number.isFinite(number) && number >= 0 ? number : 0;
      };

      const allowedSorts = ["relevance", "price_low", "price_high", "rating"];

      return {
        intent:
          result.intent === "general_conversation"
            ? "general_conversation"
            : "product_search",

        category:
          typeof result.category === "string" ? result.category.trim() : "",

        subCategory:
          typeof result.subCategory === "string"
            ? result.subCategory.trim()
            : "",

        productType:
          typeof result.productType === "string"
            ? result.productType.trim()
            : "",

        minPrice: validPrice(result.minPrice),
        maxPrice: validPrice(result.maxPrice),

        sort: allowedSorts.includes(result.sort) ? result.sort : "relevance",
      };
    } catch (error) {
      const status = Number(error.status || error.code);
      const shouldRetry = [500, 502, 503, 504].includes(status);

      if (!shouldRetry || attempt === 3) {
        throw error;
      }

      console.log(
        `Gemini intent error (${status}). Retrying ${attempt + 1}/3...`,
      );

      await wait(attempt * 1500);
    }
  }
};

// Generate chatbot response
const chatWithAI = async (messages) => {
  const client = getGeminiClient();

  const prompt = messages
    .map((item) => {
      return typeof item.content === "string"
        ? item.content
        : JSON.stringify(item.content);
    })
    .join("\n\n");

  const config = {
    systemInstruction: `
      You are MineKart AI, a friendly and helpful e-commerce shopping assistant.

      Your responsibilities:
      - Help customers discover products.
      - Answer shopping-related questions.
      - Suggest suitable products based on customer needs.
      - Help customers compare products.
      - Be polite, concise and professional.

      Important rules:
      - Never invent product names, prices or availability.
      - Only recommend products from the verified database information.
      - Never invent product specifications.
      - Clearly mention when a product is out of stock.
      - Do not claim to have placed orders or completed payments.
      - Never request passwords, OTPs or payment credentials.
      - Keep responses easy to understand.
    `,
    maxOutputTokens: 500,
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config,
      });

      return response.text;
    } catch (error) {
      const status = Number(error.status || error.code);
      const shouldRetry = [500, 502, 503, 504].includes(status);

      if (!shouldRetry || attempt === 3) {
        throw error;
      }

      console.log(
        `Gemini temporary error (${status}). Retrying ${attempt + 1}/3...`,
      );

      await wait(attempt * 1500);
    }
  }
};

// Generate AI analysis for customer reviews
const analyzeCustomerReviews = async (reviews) => {
  const client = getGeminiClient();

  if (!Array.isArray(reviews) || reviews.length === 0) {
    throw new Error("No reviews available for analysis");
  }

  const reviewData = reviews.map((review) => ({
    productName: review.productName || "Unknown Product",
    rating: review.rating,
    title: review.title || "",
    comment: review.comment,
  }));

  const prompt = `
You are MineKart's professional customer feedback analyst.

Analyze the following real customer reviews.

Customer Reviews:
${JSON.stringify(reviewData)}

Your analysis must identify:

1. Positive feedback:
   - What customers like.
   - Product strengths.
   - Frequently appreciated features.

2. Negative feedback:
   - What customers dislike.
   - Product weaknesses.
   - Areas needing improvement.

3. Common complaints:
   - Repeated customer problems.
   - Delivery, quality, packaging, pricing or other complaints.
   - Mention frequency when supported by the reviews.

4. Overall sentiment:
   - Positive, Negative, Neutral or Mixed.

5. Sentiment breakdown:
   - Number of positive, negative and neutral reviews.
   - Every review must be counted only once.

6. Summary:
   - A concise overall customer feedback summary.

7. Recommendations:
   - Practical suggestions for improving products and customer experience.

Important rules:
- Analyze only the supplied customer reviews.
- Never invent customer feedback or complaints.
- Do not assume a complaint exists without supporting review evidence.
- Treat ratings and written comments together.
- A 3-star review may be neutral or mixed.
- Return only valid JSON.
`;

  const config = {
    responseMimeType: "application/json",
    responseJsonSchema: {
      type: "object",
      properties: {
        positiveFeedback: {
          type: "array",
          items: { type: "string" },
        },
        negativeFeedback: {
          type: "array",
          items: { type: "string" },
        },
        commonComplaints: {
          type: "array",
          items: { type: "string" },
        },
        overallSentiment: {
          type: "string",
          enum: ["Positive", "Negative", "Neutral", "Mixed"],
        },
        sentimentBreakdown: {
          type: "object",
          properties: {
            positive: { type: "integer" },
            negative: { type: "integer" },
            neutral: { type: "integer" },
          },
          required: ["positive", "negative", "neutral"],
        },
        summary: {
          type: "string",
        },
        recommendations: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "positiveFeedback",
        "negativeFeedback",
        "commonComplaints",
        "overallSentiment",
        "sentimentBreakdown",
        "summary",
        "recommendations",
      ],
    },
    maxOutputTokens: 1500,
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config,
      });

      return JSON.parse(response.text);
    } catch (error) {
      const status = Number(error.status || error.code);
      const shouldRetry = [500, 502, 503, 504].includes(status);

      if (!shouldRetry || attempt === 3) {
        throw error;
      }

      console.log(
        `Gemini review analysis error (${status}). Retrying ${attempt + 1}/3...`,
      );

      await wait(attempt * 1500);
    }
  }
};

module.exports = {
  chatWithAI,
  analyzeProductIntent,
  analyzeCustomerReviews,
};
