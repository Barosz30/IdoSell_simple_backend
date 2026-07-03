import "reflect-metadata";
import cron from "node-cron";
import type { Server } from "node:http";
import type { ScheduledTask } from "node-cron";
import { AppDataSource } from "./data-source";
import { createApp } from "./app";
import { env } from "./config/env";
import { syncOrdersFromIdoSell } from "./sync/syncService";

async function runSync(source: string): Promise<void> {
  try {
    await syncOrdersFromIdoSell();
  } catch (error) {
    console.error(`Sync failed (${source}):`, error);
  }
}

async function main() {
  await AppDataSource.initialize();
  console.log("Database connected, migrations applied");

  const app = createApp();
  const server: Server = app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });

  void runSync("startup");

  const cronTask: ScheduledTask = cron.schedule("*/5 * * * *", () => {
    void runSync("cron");
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    cronTask.stop();

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });

    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }

    process.exit(0);
  };

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
}

main().catch((error) => {
  console.error("Fatal startup error:", error);
  process.exit(1);
});
