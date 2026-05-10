import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { authRoutes } from "./routes/auth.routes.js";
import { travelRoutes } from "./routes/travel.routes.js";
import { tripRoutes } from "./routes/trips.routes.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { getPool, initializeSchema } from "./config/database.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/health", async (_req, res) => {
  const hasConnectionString = Boolean(process.env.AZURE_SQL_CONNECTION_STRING);
  let database = "not configured";

  if (hasConnectionString) {
    const pool = await getPool();
    database = pool ? "connected" : "unavailable";
  }

  res.json({
    status: "ok",
    service: "traveloop-backend",
    database
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/travel", travelRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/admin", adminRoutes);

// Initialize database on startup
(async () => {
  try {
    await initializeSchema();
    console.log("Database initialized");
  } catch (error) {
    console.error("Database initialization error:", error.message);
  }
})();

app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
