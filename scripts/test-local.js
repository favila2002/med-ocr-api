const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const TEST_PORT = 8765;
const TEST_HOST = "127.0.0.1";
const BASE_URL = `http://${TEST_HOST}:${TEST_PORT}`;
const ROOT_DIR = path.join(__dirname, "..");
const SAMPLES_DIR = path.join(ROOT_DIR, "samples");

const SAMPLE_FILES = [
  "intake-form.png",
  "prescription-label.png",
  "insurance-card.png",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForHealth(maxAttempts = 40) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/healthz`);
      if (response.ok) {
        return response;
      }
    } catch {
      // not ready yet
    }

    await sleep(250);
  }

  throw new Error(`Server did not become ready at ${BASE_URL}/healthz`);
}

async function assertHealth() {
  const response = await fetch(`${BASE_URL}/healthz`);
  const body = await response.json();

  if (response.status !== 200) {
    throw new Error(`Expected health status 200, got ${response.status}`);
  }

  if (body.ok !== true) {
    throw new Error(`Expected health body { ok: true }, got ${JSON.stringify(body)}`);
  }

  console.log("PASS health check");
}

async function assertMissingFileValidation() {
  const response = await fetch(`${BASE_URL}/ocr`, { method: "POST" });
  const body = await response.json();

  if (response.status !== 400) {
    throw new Error(`Expected missing-file status 400, got ${response.status}`);
  }

  if (!body.error) {
    throw new Error("Expected missing-file error message.");
  }

  console.log("PASS ocr validation (missing file)");
}

async function assertUnsupportedTypeValidation() {
  const formData = new FormData();
  formData.append("image", new Blob(["not-an-image"], { type: "text/plain" }), "notes.txt");

  const response = await fetch(`${BASE_URL}/ocr`, {
    method: "POST",
    body: formData,
  });
  const body = await response.json();

  if (response.status !== 400) {
    throw new Error(`Expected unsupported-type status 400, got ${response.status}`);
  }

  if (!body.error) {
    throw new Error("Expected unsupported-type error message.");
  }

  console.log("PASS ocr validation (unsupported type)");
}

async function assertOcrSample(filename) {
  const samplePath = path.join(SAMPLES_DIR, filename);

  if (!fs.existsSync(samplePath)) {
    console.log(`SKIP ocr test (${filename} not found)`);
    return;
  }

  const formData = new FormData();
  formData.append("image", new Blob([fs.readFileSync(samplePath)]), filename);

  const response = await fetch(`${BASE_URL}/ocr`, {
    method: "POST",
    body: formData,
  });
  const body = await response.json();

  if (response.status !== 200) {
    throw new Error(`Expected OCR status 200 for ${filename}, got ${response.status}: ${JSON.stringify(body)}`);
  }

  if (typeof body.text !== "string" || body.text.trim().length === 0) {
    throw new Error(`Expected non-empty text for ${filename}, got ${JSON.stringify(body)}`);
  }

  const preview = body.text.replace(/\s+/g, " ").slice(0, 80);
  console.log(`PASS ocr ${filename} (${preview}${body.text.length > 80 ? "..." : ""})`);
}

async function main() {
  const server = spawn(process.execPath, ["src/server.js"], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      VISIONAPP_PORT: String(TEST_PORT),
      VISIONAPP_HOST: TEST_HOST,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let serverOutput = "";

  server.stdout.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  server.stderr.on("data", (chunk) => {
    serverOutput += chunk.toString();
  });

  try {
    await waitForHealth();
    await assertHealth();
    await assertMissingFileValidation();
    await assertUnsupportedTypeValidation();

    for (const filename of SAMPLE_FILES) {
      await assertOcrSample(filename);
    }

    console.log(`All local checks passed at ${BASE_URL}`);
  } catch (error) {
    if (serverOutput.trim()) {
      console.error("Server output:");
      console.error(serverOutput.trim());
    }

    throw error;
  } finally {
    server.kill();
  }
}

main().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
