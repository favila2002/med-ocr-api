const net = require("net");
const { createApp } = require("./app");
const config = require("./config");

function isPortAvailable(host, port) {
  return new Promise((resolve) => {
    const probe = net.createServer();

    probe.once("error", () => {
      resolve(false);
    });

    probe.once("listening", () => {
      probe.close(() => {
        resolve(true);
      });
    });

    probe.listen(port, host);
  });
}

function printPortInUseHelp() {
  console.error(`Port ${config.port} is already in use on ${config.host}.`);
  console.error("Another VisionApp process (or something else on this port) is probably still running.");
  console.error("");
  console.error("PowerShell — free the port:");
  console.error(
    `  Get-NetTCPConnection -LocalPort ${config.port} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`,
  );
  console.error("");
  console.error("Or use another port in .env:");
  console.error("  VISIONAPP_PORT=8082");
}

async function start() {
  const available = await isPortAvailable(config.host, config.port);

  if (!available) {
    printPortInUseHelp();
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(config.port, config.host);

  server.on("listening", () => {
    console.log("VisionApp is running");
    console.log(`  Base URL: ${config.baseUrl}`);
    console.log(`  Health:   ${config.baseUrl}/healthz`);
    console.log(`  OCR:      ${config.baseUrl}/ocr`);
    console.log("Press Ctrl+C to stop.");
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      printPortInUseHelp();
      process.exit(1);
    }

    console.error("Failed to start VisionApp:", error.message);
    process.exit(1);
  });
}

start().catch((error) => {
  console.error("Failed to start VisionApp:", error.message);
  process.exit(1);
});
