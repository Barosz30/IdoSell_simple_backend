import express, { NextFunction, Request, Response } from "express";
import { Order } from "./entities/Order";
import { AppDataSource } from "./data-source";
import { parseProductsCost } from "./lib/productsCost";
import { isSyncInProgress } from "./sync/syncService";

function toOrderJson(order: Order) {
  return {
    id: order.id,
    serialNumber: order.serialNumber,
    productsCost: order.productsCost,
    documents: (order.documents ?? []).map((doc) => ({
      id: doc.id,
      type: doc.type,
    })),
  };
}

async function updateOrderProductsCost(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id;
    if (typeof id !== "string") {
      return res.status(400).json({ error: "Invalid order id" });
    }
    const { productsCost } = req.body;

    if (productsCost === undefined) {
      return res.status(400).json({ error: "productsCost is required" });
    }

    let normalizedCost: string | null;

    try {
      normalizedCost = parseProductsCost(productsCost);
    } catch {
      return res.status(400).json({ error: "Invalid productsCost" });
    }

    const orderRepo = AppDataSource.getRepository(Order);

    const order = await orderRepo.findOne({
      where: { id },
      relations: { documents: true },
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    order.productsCost = normalizedCost;
    order.costManuallyEdited = true;

    await orderRepo.save(order);

    res.json(toOrderJson(order));
  } catch (error) {
    next(error);
  }
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", async (_req, res) => {
    try {
      await AppDataSource.query("SELECT 1");
      res.json({
        ok: true,
        db: true,
        syncInProgress: isSyncInProgress(),
      });
    } catch {
      res.status(503).json({ ok: false, db: false });
    }
  });

  app.get("/orders", async (_req, res, next) => {
    try {
      const orderRepo = AppDataSource.getRepository(Order);

      const orders = await orderRepo.find({
        relations: { documents: true },
        order: { serialNumber: "ASC" },
      });

      res.json(orders.map(toOrderJson));
    } catch (error) {
      next(error);
    }
  });

  app.patch("/orders/:id", updateOrderProductsCost);

  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error("Unhandled request error:", error);
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return app;
}
