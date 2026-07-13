const { spawnSync } = require("child_process");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..");
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || "visionapp-502317";
const REGION = process.env.GOOGLE_CLOUD_REGION || "us-central1";
const REPOSITORY = process.env.ARTIFACT_REGISTRY_REPO || "visionapp";
const IMAGE_NAME = process.env.IMAGE_NAME || "visionapp";
const TAG = process.env.IMAGE_TAG || "latest";

const REGISTRY_HOST = `${REGION}-docker.pkg.dev`;
const FULL_IMAGE = `${REGISTRY_HOST}/${PROJECT_ID}/${REPOSITORY}/${IMAGE_NAME}:${TAG}`;

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`Publishing ${FULL_IMAGE}`);

run("gcloud", [
  "auth",
  "configure-docker",
  `${REGISTRY_HOST}`,
  "--quiet",
  "--project",
  PROJECT_ID,
]);

run("docker", ["build", "-t", FULL_IMAGE, "."]);
run("docker", ["push", FULL_IMAGE]);

console.log(`Published ${FULL_IMAGE}`);
