import { Router } from "express";
import { generateItinerary } from "../services/openai.service.js";

const router = Router();

router.post("/itinerary", async (req, res) => {
  try {
    const { destination = "Paris", days = 3, budgetLevel = "medium" } = req.body;
    const plan = await generateItinerary(destination, days, budgetLevel);
    res.json({ destination, days, budgetLevel, ...plan });
  } catch (error) {
    res.status(500).json({
      error: "Failed to generate itinerary",
      details: error.message
    });
  }
});

export { router as travelRoutes };
