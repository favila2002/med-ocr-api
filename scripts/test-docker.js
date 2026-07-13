const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const IMAGE_NAME = "visionapp:local";
const CONTAINER_NAME = "visionapp-local-test";
const HOST = "127.0.0.1";
const HOST_PORT = 18080;
const CONTAINER_PORT = 8080;
const BASE_URL = `http://${HOST}:${HOST_PORT}`;
const SAMPLES_DIR = path.join(ROOT_DIR, "samples");

const SAMPLE_FILES = [
  "intake-form.png",
  "prescription-label.png",
  "insurance-card.png",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    shell: false,
    ...options,
  });

  if (result.status !== 0) {
    const output = `${result.stdout || ""}${result.stderr || ""}`.trim();
    throw new Error(`${command} ${args.join(" ")} failed${output ? `: ${output}` : ""}`);
  }

  return result.stdout.trim();
}

function getCredentialsPath() {
  if (process.platform === "win32") {
    return path.join(process.env.APPDATA || "", "gcloud", "application_default_credentials.json");
  }

  return path.join(os.homedir(), ".config", "gcloud", "application_default_credentials.json");
}

function dockerPath(hostPath) {
  if (process.platform === "win32") {
    return hostPath.replace(/\\/g, "/");
  }

  return hostPath;
}

async function waitForHealth(maxAttempts = 40) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}/healthz`);
      if (response.ok) {
        return;
      }
    } catch {
      // container still coming up
    }

    await sleep(500);
  }

  throw new Error(`Container did not become ready at ${BASE_URL}/healthz`);
}

async function assertHealth() {
  const response = await fetch(`${BASE_URL}/healthz`);
  const body = await response.json();

  if (response.status !== 200 || body.ok !== true) {
    throw new Error(`Health check failed: ${JSON.stringify(body)}`);
  }

  console.log("PASS container health check");
}

async function assertOcrSample(filename) {
  const samplePath = path.join(SAMPLES_DIR, filename);

  if (!fs.existsSync(samplePath)) {
    console.log(`SKIP container OCR test (${filename} not found)`);
    return;
  }

  const credentialsPath = getCredentialsPath();
  if (!fs.existsSync(credentialsPath)) {
    console.log(`SKIP container OCR test for ${filename} (ADC credentials file not found)`);
    return;
  }

  const formData = new FormData();
  formData.append("image", new Blob([fs.readFileSync(samplePath)]), filename);

  const response = await fetch(`${BASE_URL}/ocr`, {
    method: "POST",
    body: formData,
  });
  const body = await response.json();

  if (response.status !== 200 || typeof body.text !== "string" || body.text.trim().length === 0) {
    throw new Error(`Container OCR failed for ${filename}: ${JSON.stringify(body)}`);
  }

  const preview = body.text.replace(/\s+/g, " ").slice(0, 80);
  console.log(`PASS container OCR ${filename} (${preview}${body.text.length > 80 ? "..." : ""})`);
}

function cleanupContainer() {
  spawnSync("docker", ["rm", "-f", CONTAINER_NAME], {
    cwd: ROOT_DIR,
    stdio: "ignore",
  });
}

async function main() {
  cleanupContainer();

  console.log("Building Docker image...");
  run("docker", ["build", "-t", IMAGE_NAME, "."]);

  const credentialsPath = getCredentialsPath();
  const projectId = process.env.GOOGLE_CLOUD_PROJECT || "";
  const dockerArgs = [
    "run",
    "-d",
    "--name",
    CONTAINER_NAME,
    "-p",
    `${HOST_PORT}:${CONTAINER_PORT}`,
    "-e",
    "VISIONAPP_HOST=0.0.0.0",
    "-e",
    `VISIONAPP_PORT=${CONTAINER_PORT}`,
  ];

  if (projectId) {
    dockerArgs.push("-e", `GOOGLE_CLOUD_PROJECT=${projectId}`);
  }

  if (fs.existsSync(credentialsPath)) {
    dockerArgs.push(
      "-e",
      "GOOGLE_APPLICATION_CREDENTIALS=/secrets/application_default_credentials.json",
      "-v",
      `${dockerPath(credentialsPath)}:/secrets/application_default_credentials.json:ro`,
    );
  }

  dockerArgs.push(IMAGE_NAME);

  console.log("Starting container...");
  run("docker", dockerArgs);

  try {
    await waitForHealth();
    await assertHealth();

    for (const filename of SAMPLE_FILES) {
      await assertOcrSample(filename);
    }

    console.log(`All Docker checks passed at ${BASE_URL}`);
  } finally {
    cleanupContainer();
  }
}

main().catch((error) => {
  cleanupContainer();
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
