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

// Understand customer shopping intent
const analyzeProductIntent = async (message) => {
  const client = getGeminiClient();

  const prompt = `
You are MineKart's product search intent analyzer.

Understand the customer's actual shopping requirement.

Customer message:
"${message}"

Your task:
1. Understand what product the customer needs.
2. Identify the product category or type.
3. Generate relevant product search terms and synonyms.
4. Consider natural language, common expressions and related product names.
5. Do not restrict yourself to the exact words used by the customer.
6. Do not invent specific MineKart products.
7. Search terms must describe products the customer could reasonably want.

Examples:

Customer: "I want something for my ear"
Intent: product_search
Search terms: earbuds, earphones, headphones, bluetooth headset, airdopes

Customer: "I need something to listen to music"
Intent: product_search
Search terms: earbuds, earphones, headphones, bluetooth headset, speakers

Customer: "I want to clean my face"
Intent: product_search
Search terms: face wash, cleanser, face cleanser

Customer: "Show me a smartwatch"
Intent: product_search
Search terms: smartwatch, smart watch, digital watch

Customer: "Hello"
Intent: general_conversation
Search terms: []

Customer: "How are you?"
Intent: general_conversation
Search terms: []

Important:
- If the customer is asking for a product, use product_search.
- If the customer is having normal conversation, use general_conversation.
- Return relevant search terms even if the customer's exact wording is unusual.
- Return only valid JSON matching the requested schema.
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
        searchTerms: {
          type: "array",
          items: {
            type: "string",
          },
        },
        category: {
          type: "string",
        },
      },
      required: ["intent", "searchTerms", "category"],
    },
    maxOutputTokens: 300,
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config,
      });

      const result = JSON.parse(response.text);

      return {
        intent: result.intent,
        searchTerms: Array.isArray(result.searchTerms)
          ? result.searchTerms
              .filter((term) => typeof term === "string")
              .map((term) => term.trim().toLowerCase())
              .filter(Boolean)
              .slice(0, 10)
          : [],
        category:
          typeof result.category === "string" ? result.category.trim() : "",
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
