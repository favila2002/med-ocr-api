const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env");

if (fs.existsSync(envPath)) {
  require("dotenv").config({ path: envPath, quiet: true });
}

function parsePort(value, fallback) {
  const port = Number.parseInt(String(value), 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return fallback;
  }

  return port;
}

const DEFAULT_PORT = 8080;
const DEFAULT_HOST = "127.0.0.1";

const port = parsePort(process.env.VISIONAPP_PORT ?? process.env.PORT, DEFAULT_PORT);
const host = process.env.VISIONAPP_HOST ?? process.env.HOST ?? DEFAULT_HOST;

module.exports = {
  port,
  host,
  baseUrl: `http://${host}:${port}`,
  googleCloudProject: process.env.GOOGLE_CLOUD_PROJECT || "",
};
