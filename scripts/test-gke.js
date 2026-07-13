const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const SAMPLES_DIR = path.join(ROOT_DIR, "samples");
const NAMESPACE = process.env.VISIONAPP_NAMESPACE || "visionapp";
const SERVICE = process.env.VISIONAPP_SERVICE || "visionapp";

const SAMPLE_FILES = [
  "intake-form.png",
  "prescription-label.png",
  "insurance-card.png",
];

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: ROOT_DIR,
    encoding: "utf8",
    shell: process.platform === "win32",
    ...options,
  });

  if (result.status !== 0) {
    const output = `${result.stdout || ""}${result.stderr || ""}`.trim();
    throw new Error(`${command} ${args.join(" ")} failed${output ? `: ${output}` : ""}`);
  }

  return result.stdout.trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForUrl(url, maxAttempts = 40) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return response;
      }
    } catch {
      // lb / pods still warming up
    }

    await sleep(3000);
  }

  throw new Error(`Service did not become ready at ${url}`);
}

async function assertHealth(baseUrl) {
  const response = await fetch(`${baseUrl}/healthz`);
  const body = await response.json();

  if (response.status !== 200 || body.ok !== true) {
    throw new Error(`Health check failed: ${JSON.stringify(body)}`);
  }

  console.log("PASS GKE health check");
}

async function assertOcrSample(baseUrl, filename) {
  const samplePath = path.join(SAMPLES_DIR, filename);

  if (!fs.existsSync(samplePath)) {
    throw new Error(`Sample image not found: ${samplePath}`);
  }

  const formData = new FormData();
  formData.append("image", new Blob([fs.readFileSync(samplePath)]), filename);

  const response = await fetch(`${baseUrl}/ocr`, {
    method: "POST",
    body: formData,
  });
  const body = await response.json();

  if (response.status !== 200 || typeof body.text !== "string" || body.text.trim().length === 0) {
    throw new Error(`GKE OCR failed for ${filename}: ${JSON.stringify(body)}`);
  }

  const preview = body.text.replace(/\s+/g, " ").slice(0, 80);
  console.log(`PASS GKE OCR ${filename} (${preview}${body.text.length > 80 ? "..." : ""})`);
}

async function main() {
  run("gcloud", [
    "container",
    "clusters",
    "get-credentials",
    process.env.GKE_CLUSTER_NAME || "visionapp",
    "--region",
    process.env.GOOGLE_CLOUD_REGION || "us-central1",
    "--project",
    process.env.GOOGLE_CLOUD_PROJECT || "visionapp-502317",
  ]);

  const externalIp = run("kubectl", [
    "get",
    "service",
    SERVICE,
    "-n",
    NAMESPACE,
    "-o",
    "jsonpath={.status.loadBalancer.ingress[0].ip}",
  ]);

  if (!externalIp) {
    throw new Error("LoadBalancer external IP is not ready yet.");
  }

  const baseUrl = `http://${externalIp}`;
  console.log(`Testing VisionApp at ${baseUrl}`);

  await waitForUrl(`${baseUrl}/healthz`);
  await assertHealth(baseUrl);

  for (const filename of SAMPLE_FILES) {
    await assertOcrSample(baseUrl, filename);
  }

  console.log(`All GKE checks passed at ${baseUrl}`);
}

main().catch((error) => {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
});
