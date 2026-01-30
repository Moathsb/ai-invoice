import express from "express";
import multer from "multer";
import cors from "cors";
import fs from "fs";
import dotenv from "dotenv";
import vision from "@google-cloud/vision";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());

const upload = multer({ dest: "uploads/" });
const visionClient = new vision.ImageAnnotatorClient();
const openai = new OpenAI({ apiKey: process.env.OPENAI_KEY });

app.post("/scan-invoice", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;

    const [result] = await visionClient.textDetection(filePath);
    const text = result.fullTextAnnotation.text;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "Extract full invoice data (Arabic & English). Return JSON only."
        },
        { role: "user", content: text }
      ]
    });

    fs.unlinkSync(filePath);

    res.json(JSON.parse(completion.choices[0].message.content));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log("Invoice AI running on port 3000");
});
