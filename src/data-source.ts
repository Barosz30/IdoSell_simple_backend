import { DataSource } from "typeorm";
import { env } from "./config/env";
import { Order } from "./entities/Order";
import { Document } from "./entities/Document";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.db.host,
  port: env.db.port,
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  synchronize: false,
  migrationsRun: true,
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  entities: [Order, Document],
});
