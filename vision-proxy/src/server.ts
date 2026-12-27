import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import express, { Request, Response } from "express";
import axios from "axios";

const app = express();
const PORT = 5001;

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const C_SHARP_GATEWAY_URL = process.env.CSHARP_GATEWAY_URL || "http://localhost:5080";

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ limit: "20mb" }));

interface ScanRequest {
  imageBase64: string;
  userId: string;
}

interface FoodItem {
  name: string;
  quantity: string;
  protein: number;
  carbs: number;
  fat: number;
}

interface ScanResponse {
  detectedFoods: FoodItem[];
  suggestedRecipe: {
    name: string;
    ingredients: string[];
    instructions: string;
    totalCost: string;
    macros: {
      protein: number;
      carbs: number;
      fat: number;
    };
  };
}

app.post("/api/vision/scan", async (req: Request<{}, {}, ScanRequest>, res: Response) => {
  const { imageBase64, userId } = req.body;

  if (!imageBase64 || !userId) {
    return res.status(400).json({ error: "Missing imageBase64 or userId" });
  }

  try {
    console.log(`[SCAN] User ${userId} uploading fridge photo...`);

    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
              {
                type: "text",
                text: `Analyze this fridge image and return ONLY valid JSON:
{
  "detectedFoods": [
    { "name": "chicken breast", "quantity": "500g", "protein": 45, "carbs": 0, "fat": 5 }
  ],
  "suggestedRecipe": {
    "name": "Chicken & Rice Bowl",
    "ingredients": ["chicken 300g", "rice 150g"],
    "instructions": "Cook rice. Grill chicken. Combine.",
    "totalCost": "$3.50",
    "macros": { "protein": 35, "carbs": 30, "fat": 4 }
  }
}`,
              },
            ],
          },
        ],
        response_format: { type: "json_object" },
      },
      {
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const content = response.data.choices[0].message.content;
    const result: ScanResponse = JSON.parse(content);

    console.log(`[SCAN] ✓ Detected ${result.detectedFoods.length} foods. Recipe: ${result.suggestedRecipe.name}`);

    res.json(result);
  } catch (error) {
    console.error("[SCAN] Vision error:", error);
    res.status(500).json({ error: "Failed to analyze image" });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", proxy: "vision", uptime: process.uptime() });
});

app.post("/api/gateway/:path", async (req, res) => {
  try {
    const targetUrl = `${C_SHARP_GATEWAY_URL}/api/${req.params.path}`;
    const response = await axios.post(targetUrl, req.body, {
      headers: req.headers,
    });
    res.json(response.data);
  } catch (error) {
    console.error("Gateway forward error:", error);
    res.status(500).json({ error: "Gateway unreachable" });
  }
});

app.listen(PORT, () => {
  console.log(`Vision proxy running on :${PORT}`);
  console.log(`OpenAI API key loaded: ${OPENAI_API_KEY.slice(0, 10)}...`);
  console.log(`C# gateway target: ${C_SHARP_GATEWAY_URL}`);
});
