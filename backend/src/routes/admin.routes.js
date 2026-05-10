import { Router } from "express";
import { authMiddleware } from "../services/auth.service.js";
import { getPool } from "../config/database.js";

const router = Router();

function ensureAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

router.get("/stats", authMiddleware, ensureAdmin, async (req, res) => {
  try {
    const pool = await getPool();
    if (!pool) {
      // Return mock data when DB not configured
      return res.json({
        totalUsers: 0,
        totalTrips: 0,
        topCities: [],
        tripsByDay: {}
      });
    }

    const request = pool.request();

    const totalUsersRes = await request.query("SELECT COUNT(*) AS cnt FROM users");
    const totalTripsRes = await request.query("SELECT COUNT(*) AS cnt FROM trips");

    const topCitiesRes = await request.query(`
      SELECT TOP 10 destination, COUNT(*) AS cnt
      FROM trips
      GROUP BY destination
      ORDER BY cnt DESC
    `);

    const tripsByDayRes = await request.query(`
      SELECT CAST(createdAt AS DATE) AS day, COUNT(*) AS cnt
      FROM trips
      GROUP BY CAST(createdAt AS DATE)
      ORDER BY day DESC
    `);

    const stats = {
      totalUsers: totalUsersRes.recordset[0]?.cnt || 0,
      totalTrips: totalTripsRes.recordset[0]?.cnt || 0,
      topCities: topCitiesRes.recordset,
      tripsByDay: tripsByDayRes.recordset
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/users", authMiddleware, ensureAdmin, async (req, res) => {
  try {
    const pool = await getPool();
    if (!pool) {
      return res.json([]);
    }

    const request = pool.request();
    const usersRes = await request.query("SELECT id, email, role, createdAt FROM users ORDER BY createdAt DESC");
    res.json(usersRes.recordset);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export { router as adminRoutes };
