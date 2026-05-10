import { Router } from "express";
import { authMiddleware } from "../services/auth.service.js";
import {
  generateActivityRecommendations,
  generateItinerary,
  searchCities
} from "../services/openai.service.js";
import {
  createTrip,
  getTripsForUser,
  getTripById,
  updateTrip
} from "../services/database.service.js";

const router = Router();

function sortNotesByUpdatedAt(notes) {
  return [...notes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

function sortActivitiesByDay(activities) {
  return [...activities].sort((a, b) => {
    if ((a.dayNumber || 0) !== (b.dayNumber || 0)) {
      return (a.dayNumber || 0) - (b.dayNumber || 0);
    }

    return new Date(b.addedAt) - new Date(a.addedAt);
  });
}

function sortCities(cities) {
  return [...cities].sort((a, b) => new Date(a.addedAt) - new Date(b.addedAt));
}

// Protect all trip routes with auth middleware
router.use(authMiddleware);

router.post("/", async (req, res) => {
  try {
    const { tripName, destination, days, budgetLevel } = req.body;
    const userId = req.user.userId;
    
    if (!tripName || !destination || !days) {
      return res.status(400).json({ error: "tripName, destination, and days required" });
    }
    
    const trip = await createTrip(userId, tripName, destination, days, budgetLevel || "medium");
    res.status(201).json(trip);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const trips = await getTripsForUser(userId);
    res.json(trips);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:tripId", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    
    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    
    res.json(trip);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:tripId/generate-itinerary", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    
    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }
    
    const itinerary = await generateItinerary(
      trip.destination,
      trip.days,
      trip.budgetLevel,
      trip.cities || []
    );
    const updated = await updateTrip(tripId, userId, { itinerary });
    
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:tripId/cities/search", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    const { q = "", country = "all", region = "all" } = req.query;

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const results = await searchCities(q, { country, region });
    const selectedIds = new Set((trip.cities || []).map((city) => city.id));

    res.json(
      results.map((city) => ({
        ...city,
        alreadyAdded: selectedIds.has(city.id)
      }))
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:tripId/cities", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    const { id, name, country, region, costIndex, popularity, summary, imageUrl } = req.body;

    if (!id || !name || !country) {
      return res.status(400).json({ error: "City id, name, and country are required" });
    }

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    if ((trip.cities || []).some((city) => city.id === id)) {
      return res.status(409).json({ error: "City already added to this trip" });
    }

    const selectedCity = {
      id,
      name,
      country,
      region: region || "",
      costIndex: Number(costIndex) || 0,
      popularity: Number(popularity) || 0,
      summary: summary || "",
      imageUrl: imageUrl || "",
      addedAt: new Date().toISOString()
    };

    const updated = await updateTrip(tripId, userId, {
      cities: sortCities([...(trip.cities || []), selectedCity])
    });

    res.status(201).json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:tripId/cities/:cityId", async (req, res) => {
  try {
    const { tripId, cityId } = req.params;
    const userId = req.user.userId;

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const currentCities = trip.cities || [];
    const updatedCities = currentCities.filter((city) => city.id !== cityId);

    if (updatedCities.length === currentCities.length) {
      return res.status(404).json({ error: "City not found" });
    }

    const updated = await updateTrip(tripId, userId, {
      cities: sortCities(updatedCities)
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:tripId/activities/search", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    const {
      type = "all",
      cost = "all",
      duration = "all"
    } = req.query;

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const interests = type !== "all" ? [type] : [];
    let results = await generateActivityRecommendations(trip.destination, interests);

    if (type !== "all") {
      results = results.filter((activity) => activity.type === type);
    }

    if (cost !== "all") {
      results = results.filter((activity) => activity.costLevel === cost);
    }

    if (duration !== "all") {
      results = results.filter((activity) => {
        if (duration === "short") return activity.durationHours <= 2;
        if (duration === "medium") return activity.durationHours > 2 && activity.durationHours <= 4;
        if (duration === "long") return activity.durationHours > 4;
        return true;
      });
    }

    const existingKeys = new Set((trip.activities || []).map((activity) => activity.sourceId));
    const rankedResults = results
      .sort((a, b) => b.score - a.score || a.estimatedCost - b.estimatedCost)
      .map((activity) => ({
        ...activity,
        alreadyAdded: existingKeys.has(activity.id)
      }));

    res.json(rankedResults);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:tripId/activities", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    const {
      sourceId,
      name,
      type,
      description,
      estimatedCost,
      costLevel,
      durationHours,
      imageUrl,
      dayNumber = 1,
      stopLabel = ""
    } = req.body;

    if (!name || !type) {
      return res.status(400).json({ error: "Activity name and type are required" });
    }

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const normalizedDay = Number(dayNumber);
    if (!Number.isInteger(normalizedDay) || normalizedDay < 1 || normalizedDay > trip.days) {
      return res.status(400).json({ error: "dayNumber must be within the trip range" });
    }

    const selectedActivity = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      sourceId: sourceId || null,
      name,
      type,
      description: description || "",
      estimatedCost: Number(estimatedCost) || 0,
      costLevel: costLevel || "budget",
      durationHours: Number(durationHours) || 1,
      imageUrl: imageUrl || "",
      dayNumber: normalizedDay,
      stopLabel: stopLabel.trim(),
      addedAt: new Date().toISOString()
    };

    const updated = await updateTrip(tripId, userId, {
      activities: sortActivitiesByDay([...(trip.activities || []), selectedActivity])
    });

    res.status(201).json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:tripId/activities/:activityId", async (req, res) => {
  try {
    const { tripId, activityId } = req.params;
    const userId = req.user.userId;

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const existingActivities = trip.activities || [];
    const updatedActivities = existingActivities.filter((activity) => activity.id !== activityId);

    if (updatedActivities.length === existingActivities.length) {
      return res.status(404).json({ error: "Activity not found" });
    }

    const updated = await updateTrip(tripId, userId, {
      activities: sortActivitiesByDay(updatedActivities)
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:tripId/notes", async (req, res) => {
  try {
    const { tripId } = req.params;
    const userId = req.user.userId;
    const { content, scopeType = "trip", scopeLabel = "" } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Note content is required" });
    }

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const timestamp = new Date().toISOString();
    const newNote = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      content: content.trim(),
      scopeType,
      scopeLabel: scopeLabel.trim(),
      createdAt: timestamp,
      updatedAt: timestamp
    };

    const updated = await updateTrip(tripId, userId, {
      notes: sortNotesByUpdatedAt([...(trip.notes || []), newNote])
    });

    res.status(201).json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:tripId/notes/:noteId", async (req, res) => {
  try {
    const { tripId, noteId } = req.params;
    const userId = req.user.userId;
    const { content, scopeType = "trip", scopeLabel = "" } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Note content is required" });
    }

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const currentNote = (trip.notes || []).find((note) => note.id === noteId);
    if (!currentNote) {
      return res.status(404).json({ error: "Note not found" });
    }

    const updatedNotes = (trip.notes || []).map((note) =>
      note.id === noteId
        ? {
            ...note,
            content: content.trim(),
            scopeType,
            scopeLabel: scopeLabel.trim(),
            updatedAt: new Date().toISOString()
          }
        : note
    );

    const updated = await updateTrip(tripId, userId, {
      notes: sortNotesByUpdatedAt(updatedNotes)
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:tripId/notes/:noteId", async (req, res) => {
  try {
    const { tripId, noteId } = req.params;
    const userId = req.user.userId;

    const trip = await getTripById(tripId, userId);
    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    const existingNotes = trip.notes || [];
    const updatedNotes = existingNotes.filter((note) => note.id !== noteId);

    if (updatedNotes.length === existingNotes.length) {
      return res.status(404).json({ error: "Note not found" });
    }

    const updated = await updateTrip(tripId, userId, {
      notes: sortNotesByUpdatedAt(updatedNotes)
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export { router as tripRoutes };
