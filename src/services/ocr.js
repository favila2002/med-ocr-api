const vision = require("@google-cloud/vision");
const config = require("../config");

const imageClient = new vision.ImageAnnotatorClient(
  config.googleCloudProject ? { projectId: config.googleCloudProject } : undefined,
);

function mapVisionError(error) {
  const code = error.code ?? error.status;
  const message = error.message || "";

  if (
    message.includes("has not been used") ||
    message.includes("is disabled") ||
    message.includes("vision.googleapis.com")
  ) {
    return new Error(
      "Cloud Vision API is not enabled. Run: gcloud services enable vision.googleapis.com",
    );
  }

  if (code === 7 || code === "PERMISSION_DENIED" || code === 403) {
    return new Error(
      "Vision API access denied. Enable the Cloud Vision API and run: gcloud auth application-default login",
    );
  }

  if (code === 3 || code === "INVALID_ARGUMENT") {
    return new Error(`Invalid OCR request: ${message}`);
  }

  if (code === 8 || code === "RESOURCE_EXHAUSTED") {
    return new Error("Vision API quota exceeded. Try again later.");
  }

  if (message) {
    return new Error(`OCR failed: ${message}`);
  }

  return new Error("OCR failed.");
}

function averageConfidence(fullTextAnnotation) {
  const confidences = [];

  for (const page of fullTextAnnotation.pages || []) {
    for (const block of page.blocks || []) {
      if (typeof block.confidence === "number") {
        confidences.push(block.confidence);
      }
    }
  }

  if (confidences.length === 0) {
    return undefined;
  }

  const sum = confidences.reduce((total, value) => total + value, 0);
  return Math.round((sum / confidences.length) * 100) / 100;
}

function detectLocale(fullTextAnnotation) {
  const languages = fullTextAnnotation.pages?.[0]?.property?.detectedLanguages;

  if (!Array.isArray(languages) || languages.length === 0) {
    return undefined;
  }

  const sorted = [...languages].sort(
    (left, right) => (right.confidence || 0) - (left.confidence || 0),
  );

  return sorted[0]?.languageCode || undefined;
}

async function extractTextFromImage(imageBuffer) {
  if (!imageBuffer || imageBuffer.length === 0) {
    throw new Error("Image file is empty.");
  }

  try {
    const [result] = await imageClient.documentTextDetection({
      image: { content: imageBuffer.toString("base64") },
    });

    const annotation = result.fullTextAnnotation;
    const text = (annotation?.text || "").trim();

    if (!text) {
      return { text: "" };
    }

    const response = { text };
    const locale = detectLocale(annotation);
    const confidence = averageConfidence(annotation);

    if (locale) {
      response.locale = locale;
    }

    if (typeof confidence === "number") {
      response.confidence = confidence;
    }

    return response;
  } catch (error) {
    if (error.message === "Image file is empty.") {
      throw error;
    }

    throw mapVisionError(error);
  }
}

module.exports = { extractTextFromImage };
