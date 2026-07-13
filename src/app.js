const express = require("express");
const multer = require("multer");
const ocrRouter = require("./routes/ocr");

function createApp() {
  const app = express();

  app.use(express.json());

  app.get("/healthz", (req, res) => {
    res.json({ ok: true });
  });

  app.use("/ocr", ocrRouter);

  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({ error: "Image file is too large. Maximum size is 10 MB." });
        return;
      }

      res.status(400).json({ error: error.message });
      return;
    }

    if (error.message === "Only PNG, JPEG, and WebP images are supported.") {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error.message === "Image file is empty.") {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error.message?.startsWith("Invalid OCR request:")) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (error.message?.startsWith("Vision API access denied")) {
      res.status(502).json({ error: error.message });
      return;
    }

    if (error.message?.startsWith("Cloud Vision API is not enabled")) {
      res.status(502).json({ error: error.message });
      return;
    }

    if (error.message === "Vision API quota exceeded. Try again later.") {
      res.status(503).json({ error: error.message });
      return;
    }

    if (error.message?.startsWith("OCR failed:")) {
      console.error(error);
      res.status(502).json({ error: error.message });
      return;
    }

    if (error.message === "OCR failed.") {
      console.error(error);
      res.status(500).json({ error: error.message });
      return;
    }

    console.error(error);
    res.status(500).json({ error: "Internal server error." });
  });

  return app;
}

module.exports = { createApp };
