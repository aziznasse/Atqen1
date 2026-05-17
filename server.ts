import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
// @ts-ignore
// dynamic import for pdf-parse to support CommonJS default export in ESM
// will be loaded inside the route handler
import multer from "multer";
import { GoogleGenAI } from "@google/genai";
dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});




const upload = multer({ storage: multer.memoryStorage() });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API Route: PDF Text Extraction
  app.post("/api/admin/extract-text", upload.single("file"), async (req: any, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    try {
      const pdfLib: any = await import("pdf-parse");
      const parsePdf = pdfLib && pdfLib.default ? pdfLib.default : pdfLib;
      const data = await parsePdf(req.file.buffer);
      res.json({ text: data.text });
    } catch (error) {
      console.error("PDF Extraction Error:", error);
      res.status(500).json({ error: "Failed to extract text from PDF" });
    }
  });





















  // API Route: YouTube Search Proxy
  app.get("/api/youtube/search", async (req, res) => {
    const { q } = req.query;
    const apiKey = process.env.YOUTUBE_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "YouTube API key not configured" });
    }

    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=5&q=${q}&type=video&key=${apiKey}`
      );
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch from YouTube" });
    }
  });

  // API Route: WhatsApp Notification (Simplified/Mock for demo if key missing)
  app.post("/api/whatsapp/notify", async (req, res) => {
    const { phone, message } = req.body;
    const apiKey = process.env.WHATSAPP_API_KEY;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!apiKey || !phoneId) {
      console.log(`[MOCK WHATSAPP] To: ${phone}, Msg: ${message}`);
      return res.json({ success: true, mock: true });
    }

    try {
      const response = await fetch(
        `https://graph.facebook.com/v17.0/${phoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: message },
          }),
        }
      );
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to send WhatsApp message" });
    }
  });




app.post("/api/generate-exam", async (req, res) => {

  try {

    const { subject, grade } = req.body;

    const prompt = `
أنت منشئ اختبارات وزارية يمنية احترافي.أنت API فقط.

ممنوع كتابة أي شرح أو مقدمة أو كلام إضافي.

أعد JSON صالح فقط.

أنشئ اختبارًا لمادة: ${subject}

المرحلة:
${grade}

الشروط:
- 20 أسئلة
- اختيار من متعدد
-     يحتوي أسئلة ذكية وليست عامة أو تافهة ويعتمد على المنهج العلمي الحقيقي و اذا كان رياضيات  جيب اسئلة تفاضل وتكامل وجبر
- كل سؤال يحتوي 4 خيارات
- الإجابة الصحيحة تكون رقم

صيغة JSON المطلوبة فقط:

{
  "title": "اسم الاختبار",
  "durationMinutes": 10,
  "questions": [
    {
      "id": "1",
      "text": "السؤال",
      "options": ["أ", "ب", "ج", "د"],
      "correctAnswer": 0
    }
  ]
}

ممنوع أي كلام خارج JSON.
`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {

      method: "POST",

      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({

        model: "openai/gpt-4o-mini",

        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],

      }),

    });

    const data = await response.json();

    const text =
      data.choices?.[0]?.message?.content || "";

    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const exam = JSON.parse(cleaned);

    res.json(exam);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "AI generation failed"
    });

  }

});



















  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}























startServer();
