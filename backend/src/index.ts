import pino from "pino";
import { config } from "./config.js";
import app from "./app.js";

const logger = pino({ name: "ridehub-server" });

app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      env: config.nodeEnv,
      allowedOrigins: config.allowedOrigins,
      dbConfigured: Boolean(config.mongodbUri),
      aiConfigured: Boolean(config.geminiApiKey && config.geminiApiKey !== "your_gemini_api_key_here"),
    },
    "RideHub API Server running"
  );
});
