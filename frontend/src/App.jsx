import { useEffect, useMemo, useState } from "react";
import {
  addTripActivity,
  addTripCity,
  addTripNote,
  clearAuthToken,
  createTrip,
  deleteTripActivity,
  deleteTripCity,
  deleteTripNote,
  getHealth,
  generateItinerary,
  getAuthToken,
  getTrip,
  getTrips,
  login,
  searchTripActivities,
  searchTripCities,
  signup,
  updateTripNote
} from "./services/api.js";
import AdminDashboard from "./components/AdminDashboard.jsx";
import Dashboard from "./components/Dashboard.jsx";
import CreateTrip from "./components/CreateTrip.jsx";
import MyTrips from "./components/MyTrips.jsx";

const BUDGET_PROFILES = {
  budget: { stay: 60, meals: 30, transport: 20, activities: 20 },
  medium: { stay: 120, meals: 60, transport: 40, activities: 50 },
  luxury: { stay: 250, meals: 150, transport: 100, activities: 150 }
};

const FEATURE_SECTIONS = [
  {
    title: "Account access",
    eyebrow: "Authentication",
    summary: "Sign up, log in, and validate sessions before touching any trip data.",
    routes: ["POST /api/auth/signup", "POST /api/auth/login", "POST /api/auth/verify"],
    ui: ["Login form", "Signup toggle", "Session restore"]
  },
  {
    title: "Trip workspace",
    eyebrow: "Trips",
    summary: "Create trips, load the trip list, and open a single trip workspace.",
    routes: ["POST /api/trips", "GET /api/trips", "GET /api/trips/:tripId"],
    ui: ["Trip creator", "Trip cards", "Trip detail view"]
  },
  {
    title: "City planning",
    eyebrow: "Destination building",
    summary: "Search cities, add destinations, and remove stops from the trip plan.",
    routes: ["GET /api/trips/:tripId/cities/search", "POST /api/trips/:tripId/cities", "DELETE /api/trips/:tripId/cities/:cityId"],
    ui: ["City search panel", "Selected cities", "Filters"]
  },
  {
    title: "Activity planner",
    eyebrow: "Experiences",
    summary: "Search activities, assign them to trip days, and remove them when plans change.",
    routes: ["GET /api/trips/:tripId/activities/search", "POST /api/trips/:tripId/activities", "DELETE /api/trips/:tripId/activities/:activityId"],
    ui: ["Activity search", "Day picker", "Selected activities"]
  },
  {
    title: "Itinerary generation",
    eyebrow: "AI planning",
    summary: "Generate an AI itinerary from the current trip or use the standalone travel route.",
    routes: ["POST /api/trips/:tripId/generate-itinerary", "POST /api/travel/itinerary"],
    ui: ["Generate AI itinerary", "List view", "Calendar view"]
  },
  {
    title: "Trip journal",
    eyebrow: "Notes",
    summary: "Capture reminders, stop details, and trip notes with edit and delete actions.",
    routes: ["POST /api/trips/:tripId/notes", "PUT /api/trips/:tripId/notes/:noteId", "DELETE /api/trips/:tripId/notes/:noteId"],
    ui: ["Note editor", "Saved notes", "Edit mode"]
  },
  {
    title: "Admin console",
    eyebrow: "Operations",
    summary: "Inspect platform totals and recent users from the admin dashboard.",
    routes: ["GET /api/admin/stats", "GET /api/admin/users"],
    ui: ["Admin dashboard", "Usage stats", "Recent users"]
  }
];

function parseUserFromToken(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return { email: payload.email, isAdmin: !!payload.isAdmin };
  } catch {
    return { email: "user", isAdmin: false };
  }
}

function formatTimestamp(value) {
  if (!value) {
    return "Just now";
  }

  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function formatCurrency(value) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function FeatureHub({ health, onRefreshConnection }) {
  const isOnline = health.status === "ok";

  return (
    <section className="feature-hub content-panel">
      <div className="section-heading feature-hub-heading">
        <div>
          <p className="eyebrow">Routes & Connection</p>
          <h2>All features at a glance</h2>
          <p className="section-copy">
            This panel maps the backend routes to the UI surfaces that use them and shows whether the backend is reachable.
          </p>
        </div>
        <button type="button" className="secondary-btn" onClick={onRefreshConnection}>
          Refresh connection
        </button>
      </div>

      <div className="feature-status-card">
        <div>
          <p className="eyebrow">Backend</p>
          <h3>{health.service || "traveloop-backend"}</h3>
          <p className="section-copy">
            {isOnline ? "The API is reachable and responding to health checks." : "The backend is not responding right now."}
          </p>
          <p className="section-copy">Database: {health.database || "unknown"}</p>
        </div>
        <div className={`status-pill ${isOnline ? "status-online" : "status-offline"}`}>
          {isOnline ? "Connected" : "Offline"}
        </div>
      </div>

      <div className="feature-grid">
        {FEATURE_SECTIONS.map((section) => (
          <article key={section.title} className="feature-card">
            <p className="eyebrow">{section.eyebrow}</p>
            <h3>{section.title}</h3>
            <p className="section-copy">{section.summary}</p>
            <div className="route-chip-list">
              {section.routes.map((route) => (
                <span key={route} className="route-chip">{route}</span>
              ))}
            </div>
            <div className="ui-chip-list">
              {section.ui.map((item) => (
                <span key={item} className="ui-chip">{item}</span>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function sortNotes(notes = []) {
  return [...notes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

function sortActivities(activities = []) {
  return [...activities].sort((a, b) => {
    if ((a.dayNumber || 0) !== (b.dayNumber || 0)) {
      return (a.dayNumber || 0) - (b.dayNumber || 0);
    }

    return new Date(b.addedAt) - new Date(a.addedAt);
  });
}

function sortCities(cities = []) {
  return [...cities].sort((a, b) => new Date(a.addedAt) - new Date(b.addedAt));
}

function getBudgetProfile(level) {
  return BUDGET_PROFILES[level] || BUDGET_PROFILES.medium;
}

function getBudgetSummary(trip) {
  const profile = getBudgetProfile(trip.budgetLevel);
  const days = Math.max(Number(trip.days) || 1, 1);
  const itineraryBudget = trip.itinerary?.budgetEstimate || {};
  const selectedActivities = trip.activities || [];

  const stayTotal = itineraryBudget.hotel ?? profile.stay * days;
  const mealsTotal = itineraryBudget.food ?? profile.meals * days;
  const transportTotal = itineraryBudget.transport ?? profile.transport * days;
  const plannedActivitiesTarget = itineraryBudget.activities ?? profile.activities * days;
  const selectedActivitiesTotal = selectedActivities.reduce(
    (sum, activity) => sum + (Number(activity.estimatedCost) || 0),
    0
  );

  const total = stayTotal + mealsTotal + transportTotal + selectedActivitiesTotal;
  const targetTotal = stayTotal + mealsTotal + transportTotal + plannedActivitiesTarget;
  const averagePerDay = total / days;

  const baseDailyCost = (stayTotal + mealsTotal + transportTotal) / days;
  const dailyActivityTarget = plannedActivitiesTarget / days;
  const dailyEntries = Array.from({ length: days }, (_, index) => {
    const dayNumber = index + 1;
    const activityCost = selectedActivities
      .filter((activity) => Number(activity.dayNumber) === dayNumber)
      .reduce((sum, activity) => sum + (Number(activity.estimatedCost) || 0), 0);

    return {
      dayNumber,
      total: baseDailyCost + activityCost,
      target: baseDailyCost + dailyActivityTarget,
      overBudgetBy: Math.max(baseDailyCost + activityCost - (baseDailyCost + dailyActivityTarget), 0)
    };
  });

  return {
    total,
    targetTotal,
    averagePerDay,
    plannedActivitiesTarget,
    categories: [
      { key: "stay", label: "Stay", value: stayTotal, color: "#0f766e" },
      { key: "meals", label: "Meals", value: mealsTotal, color: "#ea580c" },
      { key: "transport", label: "Transport", value: transportTotal, color: "#2563eb" },
      { key: "activities", label: "Activities", value: selectedActivitiesTotal, color: "#7c3aed" }
    ],
    dailyEntries,
    overBudgetDays: dailyEntries.filter((entry) => entry.overBudgetBy > 0)
  };
}

function getCityNameForDay(trip, dayNumber) {
  const itineraryDay = trip.itinerary?.dayPlans?.find((day) => day.dayNumber === dayNumber);
  if (itineraryDay?.cityName) {
    return itineraryDay.cityName;
  }

  const cities = sortCities(trip.cities || []);
  if (cities.length === 0) {
    return trip.destination;
  }

  return cities[(dayNumber - 1) % cities.length].name;
}

function getMergedDayPlans(trip) {
  const itineraryDays = trip.itinerary?.dayPlans || [];
  const activities = sortActivities(trip.activities || []);

  return Array.from({ length: trip.days || 0 }, (_, index) => {
    const dayNumber = index + 1;
    const itineraryDay = itineraryDays.find((day) => day.dayNumber === dayNumber);
    const cityName = itineraryDay?.cityName || getCityNameForDay(trip, dayNumber);
    const blocks = [
      ...((itineraryDay?.items || []).map((item, itemIndex) => ({
        id: `itinerary-${dayNumber}-${itemIndex}`,
        time: item.time,
        title: item.title,
        description: item.description,
        cost: item.cost,
        type: item.type,
        source: "itinerary"
      }))),
      ...activities
        .filter((activity) => Number(activity.dayNumber) === dayNumber)
        .map((activity) => ({
          id: activity.id,
          time: "17:30",
          title: activity.name,
          description: activity.description,
          cost: Number(activity.estimatedCost) || 0,
          type: activity.type,
          source: "activity"
        }))
    ].sort((a, b) => a.time.localeCompare(b.time));

    return {
      dayNumber,
      cityName,
      country: itineraryDay?.country || "",
      headline: itineraryDay?.headline || `Explore ${cityName}`,
      totalEstimatedCost: blocks.reduce((sum, block) => sum + (Number(block.cost) || 0), 0),
      blocks
    };
  });
}

function LoginForm({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isSignup) {
        await signup(email, password);
      } else {
        await login(email, password);
      }
      onLoginSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-form">
      <h2>{isSignup ? "Sign Up" : "Login"}</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={handleSubmit}>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={loading}>
          {loading ? "Loading..." : isSignup ? "Sign Up" : "Login"}
        </button>
      </form>
      <p>
        {isSignup ? "Have an account?" : "Don't have an account?"}{" "}
        <button type="button" className="link-btn" onClick={() => setIsSignup(!isSignup)}>
          {isSignup ? "Login" : "Sign Up"}
        </button>
      </p>
    </div>
  );
}

function TripCreator({ onTripCreated }) {
  const [tripName, setTripName] = useState("My Trip");
  const [destination, setDestination] = useState("Paris");
  const [days, setDays] = useState(3);
  const [budgetLevel, setBudgetLevel] = useState("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    setLoading(true);
    setError("");

    try {
      const trip = await createTrip(tripName, destination, days, budgetLevel);
      onTripCreated(trip);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="trip-creator">
      <h3>Create New Trip</h3>
      {error && <p className="error">{error}</p>}
      <input placeholder="Trip Name" value={tripName} onChange={(e) => setTripName(e.target.value)} />
      <input placeholder="Destination" value={destination} onChange={(e) => setDestination(e.target.value)} />
      <input type="number" placeholder="Days" min="1" value={days} onChange={(e) => setDays(Number(e.target.value))} />
      <select value={budgetLevel} onChange={(e) => setBudgetLevel(e.target.value)}>
        <option value="budget">Budget</option>
        <option value="medium">Medium</option>
        <option value="luxury">Luxury</option>
      </select>
      <button onClick={handleCreate} disabled={loading}>
        {loading ? "Creating..." : "Create Trip"}
      </button>
    </div>
  );
}

function CitySearchPanel({ trip, onTripUpdated, onError }) {
  const [filters, setFilters] = useState({ q: "", country: "all", region: "all" });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCities() {
      setLoading(true);
      try {
        const data = await searchTripCities(trip.id, filters);
        if (!cancelled) {
          setResults(data);
        }
      } catch (err) {
        if (!cancelled) {
          onError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCities();
    return () => {
      cancelled = true;
    };
  }, [filters, onError, trip.id]);

  async function handleAddCity(city) {
    setBusyId(city.id);
    onError("");
    try {
      const updatedTrip = await addTripCity(trip.id, city);
      onTripUpdated(updatedTrip);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function handleRemoveCity(cityId) {
    setBusyId(cityId);
    onError("");
    try {
      const updatedTrip = await deleteTripCity(trip.id, cityId);
      onTripUpdated(updatedTrip);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusyId("");
    }
  }

  const selectedCities = sortCities(trip.cities || []);

  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">City Search</p>
          <h3>Find Cities To Add</h3>
        </div>
        <p className="section-copy">Search by city, then narrow by country or region before adding it to the trip flow.</p>
      </div>

      <div className="city-search-controls">
        <input
          placeholder="Search cities, countries, or regions"
          value={filters.q}
          onChange={(e) => setFilters((current) => ({ ...current, q: e.target.value }))}
        />
        <select value={filters.country} onChange={(e) => setFilters((current) => ({ ...current, country: e.target.value }))}>
          <option value="all">All Countries</option>
          <option value="France">France</option>
          <option value="Italy">Italy</option>
          <option value="Spain">Spain</option>
          <option value="Japan">Japan</option>
          <option value="Thailand">Thailand</option>
          <option value="United States">United States</option>
        </select>
        <select value={filters.region} onChange={(e) => setFilters((current) => ({ ...current, region: e.target.value }))}>
          <option value="all">All Regions</option>
          <option value="Europe">Europe</option>
          <option value="Asia">Asia</option>
          <option value="North America">North America</option>
          <option value="Middle East">Middle East</option>
        </select>
      </div>

      {loading ? (
        <p>Searching cities...</p>
      ) : (
        <div className="city-results">
          {results.map((city) => (
            <article key={city.id} className="city-card">
              <img src={city.imageUrl} alt={city.name} className="city-image" />
              <div className="city-card-body">
                <div className="city-card-top">
                  <div>
                    <h4>{city.name}</h4>
                    <p>{city.country} • {city.region}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === city.id || city.alreadyAdded}
                    onClick={() => handleAddCity(city)}
                  >
                    {city.alreadyAdded ? "Added" : busyId === city.id ? "Adding..." : "Add to Trip"}
                  </button>
                </div>
                <p>{city.summary}</p>
                <div className="city-metrics">
                  <span>Cost Index {city.costIndex}</span>
                  <span>Popularity {city.popularity}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="selected-cities">
        <div className="section-heading compact">
          <div><h3>Trip Cities</h3></div>
          <p className="section-copy">{selectedCities.length} selected</p>
        </div>
        {selectedCities.length === 0 ? (
          <div className="notes-empty">
            <p>No extra cities yet. Add one or more cities to shape a multi-city itinerary.</p>
          </div>
        ) : (
          <div className="selected-city-list">
            {selectedCities.map((city) => (
              <div key={city.id} className="selected-city-chip">
                <div>
                  <strong>{city.name}</strong>
                  <span>{city.country}</span>
                </div>
                <button
                  type="button"
                  className="danger-btn"
                  disabled={busyId === city.id}
                  onClick={() => handleRemoveCity(city.id)}
                >
                  {busyId === city.id ? "Removing..." : "Remove"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ActivitySearchPanel({ trip, onTripUpdated, onError }) {
  const [filters, setFilters] = useState({ type: "all", cost: "all", duration: "all" });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyActivityId, setBusyActivityId] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      setLoading(true);
      try {
        const data = await searchTripActivities(trip.id, filters);
        if (!cancelled) {
          setResults(data);
        }
      } catch (err) {
        if (!cancelled) {
          onError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadActivities();
    return () => {
      cancelled = true;
    };
  }, [filters, onError, trip.id]);

  async function handleAddActivity(activity, dayNumber, stopLabel) {
    setBusyActivityId(activity.id);
    onError("");
    try {
      const updatedTrip = await addTripActivity(trip.id, {
        sourceId: activity.id,
        name: activity.name,
        type: activity.type,
        description: activity.description,
        estimatedCost: activity.estimatedCost,
        costLevel: activity.costLevel,
        durationHours: activity.durationHours,
        imageUrl: activity.imageUrl,
        dayNumber,
        stopLabel
      });
      onTripUpdated(updatedTrip);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusyActivityId("");
    }
  }

  async function handleRemoveActivity(activityId) {
    setBusyActivityId(activityId);
    onError("");
    try {
      const updatedTrip = await deleteTripActivity(trip.id, activityId);
      onTripUpdated(updatedTrip);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusyActivityId("");
    }
  }

  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Activity Search</p>
          <h3>Browse Things To Do</h3>
        </div>
        <p className="section-copy">Filter by interest, cost, or duration and add experiences to the right day.</p>
      </div>

      <div className="activity-filters">
        <select value={filters.type} onChange={(e) => setFilters((current) => ({ ...current, type: e.target.value }))}>
          <option value="all">All Types</option>
          <option value="sightseeing">Sightseeing</option>
          <option value="food">Food</option>
          <option value="adventure">Adventure</option>
          <option value="culture">Culture</option>
          <option value="nature">Nature</option>
          <option value="shopping">Shopping</option>
          <option value="relaxation">Relaxation</option>
          <option value="entertainment">Entertainment</option>
        </select>
        <select value={filters.cost} onChange={(e) => setFilters((current) => ({ ...current, cost: e.target.value }))}>
          <option value="all">All Costs</option>
          <option value="free">Free / Very Low</option>
          <option value="budget">Budget</option>
          <option value="midrange">Midrange</option>
          <option value="premium">Premium</option>
        </select>
        <select value={filters.duration} onChange={(e) => setFilters((current) => ({ ...current, duration: e.target.value }))}>
          <option value="all">All Durations</option>
          <option value="short">Up to 2 hours</option>
          <option value="medium">2 to 4 hours</option>
          <option value="long">More than 4 hours</option>
        </select>
      </div>

      {loading ? (
        <p>Loading activity ideas...</p>
      ) : (
        <div className="activity-results">
          {results.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              days={trip.days}
              loading={busyActivityId === activity.id}
              onAdd={handleAddActivity}
            />
          ))}
        </div>
      )}

      <div className="selected-activities">
        <div className="section-heading compact">
          <div><h3>Selected Activities</h3></div>
          <p className="section-copy">{(trip.activities || []).length} added to this trip</p>
        </div>
        {(trip.activities || []).length === 0 ? (
          <div className="notes-empty">
            <p>No activities added yet. Pick a result above to start enriching the itinerary.</p>
          </div>
        ) : (
          <div className="selected-activity-list">
            {sortActivities(trip.activities).map((activity) => (
              <article key={activity.id} className="selected-activity-card">
                <div>
                  <p className="activity-day-tag">Day {activity.dayNumber}{activity.stopLabel ? ` • ${activity.stopLabel}` : ""}</p>
                  <h4>{activity.name}</h4>
                  <p>{activity.description}</p>
                </div>
                <div className="selected-activity-meta">
                  <span>{activity.type}</span>
                  <span>{activity.durationHours}h</span>
                  <span>{formatCurrency(activity.estimatedCost)}</span>
                  <button type="button" className="danger-btn" disabled={busyActivityId === activity.id} onClick={() => handleRemoveActivity(activity.id)}>
                    {busyActivityId === activity.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ActivityCard({ activity, days, loading, onAdd }) {
  const [dayNumber, setDayNumber] = useState(1);
  const [stopLabel, setStopLabel] = useState("");

  return (
    <article className="activity-card">
      <img src={activity.imageUrl} alt={activity.name} className="activity-image" />
      <div className="activity-card-body">
        <div className="activity-card-header">
          <div>
            <span className={`activity-type-pill activity-type-${activity.type}`}>{activity.type}</span>
            <h4>{activity.name}</h4>
          </div>
          <div className="activity-price">{formatCurrency(activity.estimatedCost)}</div>
        </div>
        <p>{activity.description}</p>
        <div className="activity-tags">
          <span>{activity.costLevel}</span>
          <span>{activity.durationHours} hours</span>
        </div>
        <div className="activity-add-row">
          <select value={dayNumber} onChange={(e) => setDayNumber(Number(e.target.value))}>
            {Array.from({ length: days }, (_, index) => (
              <option key={index + 1} value={index + 1}>Day {index + 1}</option>
            ))}
          </select>
          <input placeholder="Optional stop or area" value={stopLabel} onChange={(e) => setStopLabel(e.target.value)} />
          <button type="button" onClick={() => onAdd(activity, dayNumber, stopLabel)} disabled={loading}>
            {loading ? "Adding..." : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}

function ItineraryViewPanel({ trip }) {
  const [viewMode, setViewMode] = useState("list");
  const dayPlans = useMemo(() => getMergedDayPlans(trip), [trip]);
  const cityGroups = useMemo(() => {
    const groups = [];
    dayPlans.forEach((day) => {
      const current = groups[groups.length - 1];
      if (current && current.cityName === day.cityName) {
        current.days.push(day);
      } else {
        groups.push({ cityName: day.cityName, country: day.country, days: [day] });
      }
    });
    return groups;
  }, [dayPlans]);

  return (
    <section className="content-panel itinerary-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Itinerary View</p>
          <h3>Completed Trip Plan</h3>
        </div>
        <div className="view-toggle">
          <button type="button" className={viewMode === "list" ? "toggle-active" : ""} onClick={() => setViewMode("list")}>
            List
          </button>
          <button type="button" className={viewMode === "calendar" ? "toggle-active" : ""} onClick={() => setViewMode("calendar")}>
            Calendar
          </button>
        </div>
      </div>

      {!trip.itinerary ? (
        <div className="notes-empty">
          <p>Generate the itinerary to see a structured day-by-day timeline with city headers, time slots, and costs.</p>
        </div>
      ) : viewMode === "list" ? (
        <div className="itinerary-groups">
          {cityGroups.map((group) => (
            <section key={group.cityName} className="itinerary-city-group">
              <div className="itinerary-city-header">
                <div>
                  <h4>{group.cityName}</h4>
                  <p>{group.country || "Planned stop"}</p>
                </div>
                <span>{group.days.length} day{group.days.length > 1 ? "s" : ""}</span>
              </div>
              <div className="itinerary-days-list">
                {group.days.map((day) => (
                  <article key={day.dayNumber} className="itinerary-day-card">
                    <div className="itinerary-day-top">
                      <div>
                        <p className="day-label">Day {day.dayNumber}</p>
                        <h5>{day.headline}</h5>
                      </div>
                      <strong>{formatCurrency(day.totalEstimatedCost)}</strong>
                    </div>
                    <div className="timeline-blocks">
                      {day.blocks.map((block) => (
                        <div key={block.id} className={`timeline-block timeline-${block.source}`}>
                          <span className="timeline-time">{block.time}</span>
                          <div className="timeline-copy">
                            <strong>{block.title}</strong>
                            <p>{block.description}</p>
                          </div>
                          <span className="timeline-cost">{formatCurrency(block.cost)}</span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="calendar-grid">
          {dayPlans.map((day) => (
            <article key={day.dayNumber} className="calendar-day-card">
              <div className="calendar-day-header">
                <div>
                  <p className="day-label">Day {day.dayNumber}</p>
                  <h4>{day.cityName}</h4>
                </div>
                <strong>{formatCurrency(day.totalEstimatedCost)}</strong>
              </div>
              <p className="calendar-headline">{day.headline}</p>
              <div className="calendar-block-list">
                {day.blocks.map((block) => (
                  <div key={block.id} className="calendar-block">
                    <span>{block.time}</span>
                    <div>
                      <strong>{block.title}</strong>
                      <small>{formatCurrency(block.cost)}</small>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function BudgetDashboard({ trip }) {
  const summary = getBudgetSummary(trip);
  const total = summary.categories.reduce((sum, category) => sum + category.value, 0);
  const segments = [];
  let currentStop = 0;

  summary.categories.forEach((category) => {
    const percent = total === 0 ? 0 : (category.value / total) * 100;
    const nextStop = currentStop + percent;
    segments.push(`${category.color} ${currentStop}% ${nextStop}%`);
    currentStop = nextStop;
  });

  return (
    <section className="content-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Budget & Costs</p>
          <h3>Trip Budget Breakdown</h3>
        </div>
        <p className="section-copy">Stay on top of totals, category mix, and days that are trending above the plan.</p>
      </div>

      <div className="budget-summary-grid">
        <div className="budget-summary-card emphasis">
          <span>Estimated Total</span>
          <strong>{formatCurrency(summary.total)}</strong>
          <small>Target: {formatCurrency(summary.targetTotal)}</small>
        </div>
        <div className="budget-summary-card">
          <span>Average Per Day</span>
          <strong>{formatCurrency(summary.averagePerDay)}</strong>
          <small>{trip.days} day trip</small>
        </div>
        <div className="budget-summary-card">
          <span>Activity Spend</span>
          <strong>{formatCurrency(summary.categories.find((item) => item.key === "activities")?.value)}</strong>
          <small>Planned: {formatCurrency(summary.plannedActivitiesTarget)}</small>
        </div>
        <div className="budget-summary-card">
          <span>Over Budget Days</span>
          <strong>{summary.overBudgetDays.length}</strong>
          <small>{summary.overBudgetDays.length ? "Needs attention" : "On track"}</small>
        </div>
      </div>

      <div className="budget-pie-card">
        <div className="budget-pie" style={{ background: `conic-gradient(${segments.join(", ")})` }} />
        <div className="budget-legend">
          {summary.categories.map((category) => (
            <div key={category.key} className="budget-legend-row">
              <span className="budget-dot" style={{ backgroundColor: category.color }} />
              <span>{category.label}</span>
              <strong>{formatCurrency(category.value)}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="daily-budget-card">
        <h4>Daily Cost Trend</h4>
        <div className="daily-budget-list">
          {summary.dailyEntries.map((entry) => {
            const maxValue = Math.max(entry.total, entry.target, 1);
            return (
              <div key={entry.dayNumber} className={`daily-budget-row ${entry.overBudgetBy > 0 ? "over" : ""}`}>
                <div className="daily-budget-copy">
                  <strong>Day {entry.dayNumber}</strong>
                  <span>Total {formatCurrency(entry.total)} / Target {formatCurrency(entry.target)}</span>
                </div>
                <div className="daily-budget-graph">
                  <div className="daily-budget-track">
                    <div className="daily-budget-fill target" style={{ width: `${(entry.target / maxValue) * 100}%` }} />
                    <div className="daily-budget-fill actual" style={{ width: `${(entry.total / maxValue) * 100}%` }} />
                  </div>
                </div>
                <div className="daily-budget-status">
                  {entry.overBudgetBy > 0 ? `+${formatCurrency(entry.overBudgetBy)}` : "On target"}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function NoteEditor({ form, loading, onChange, onCancel, onSubmit, isEditing }) {
  return (
    <div className="notes-editor">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Trip Journal</p>
          <h3>{isEditing ? "Edit Note" : "Trip Notes & Journal"}</h3>
        </div>
        {isEditing && <button type="button" className="secondary-btn" onClick={onCancel}>Cancel Edit</button>}
      </div>
      <div className="notes-form-grid">
        <select value={form.scopeType} onChange={(e) => onChange("scopeType", e.target.value)}>
          <option value="trip">Trip Note</option>
          <option value="day">Day Reminder</option>
          <option value="stop">Stop Detail</option>
        </select>
        <input placeholder="Day 2, Hotel check-in, Airport pickup..." value={form.scopeLabel} onChange={(e) => onChange("scopeLabel", e.target.value)} />
      </div>
      <textarea
        rows="5"
        placeholder="Add hotel check-in info, local contacts, directions, reminders, or anything you want to remember for this trip."
        value={form.content}
        onChange={(e) => onChange("content", e.target.value)}
      />
      <button onClick={onSubmit} disabled={loading}>
        {loading ? "Saving..." : isEditing ? "Update Note" : "Save Note"}
      </button>
    </div>
  );
}

function NotesList({ notes, onEdit, onDelete, busyNoteId }) {
  if (!notes.length) {
    return <div className="notes-empty"><p>No notes yet. Add trip reminders, contacts, or day-by-day details here.</p></div>;
  }

  return (
    <div className="notes-list">
      {notes.map((note) => (
        <article key={note.id} className="note-card">
          <div className="note-card-header">
            <div>
              <span className={`note-badge note-badge-${note.scopeType}`}>{note.scopeType}</span>
              {note.scopeLabel && <h4>{note.scopeLabel}</h4>}
            </div>
            <div className="note-actions">
              <button type="button" className="secondary-btn" onClick={() => onEdit(note)}>Edit</button>
              <button type="button" className="danger-btn" disabled={busyNoteId === note.id} onClick={() => onDelete(note)}>
                {busyNoteId === note.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
          <p className="note-content">{note.content}</p>
          <p className="note-timestamp">Created {formatTimestamp(note.createdAt)} | Updated {formatTimestamp(note.updatedAt)}</p>
        </article>
      ))}
    </div>
  );
}

function TripDetail({ trip, onGenerateItinerary, onTripUpdated, onBack }) {
  const [itineraryLoading, setItineraryLoading] = useState(false);
  const [noteLoading, setNoteLoading] = useState(false);
  const [busyNoteId, setBusyNoteId] = useState("");
  const [error, setError] = useState("");
  const [noteForm, setNoteForm] = useState({ id: "", scopeType: "trip", scopeLabel: "", content: "" });

  const sortedNotes = sortNotes(trip.notes || []);
  const isEditing = Boolean(noteForm.id);

  function updateForm(field, value) {
    setNoteForm((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setNoteForm({ id: "", scopeType: "trip", scopeLabel: "", content: "" });
  }

  async function handleGenerate() {
    setItineraryLoading(true);
    setError("");
    try {
      await onGenerateItinerary(trip.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setItineraryLoading(false);
    }
  }

  async function handleSaveNote() {
    setNoteLoading(true);
    setError("");
    try {
      const payload = {
        scopeType: noteForm.scopeType,
        scopeLabel: noteForm.scopeLabel,
        content: noteForm.content
      };

      const updatedTrip = noteForm.id
        ? await updateTripNote(trip.id, noteForm.id, payload)
        : await addTripNote(trip.id, payload);

      onTripUpdated(updatedTrip);
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setNoteLoading(false);
    }
  }

  async function handleDeleteNote(note) {
    setBusyNoteId(note.id);
    setError("");
    try {
      const updatedTrip = await deleteTripNote(trip.id, note.id);
      onTripUpdated(updatedTrip);
      if (noteForm.id === note.id) {
        resetForm();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyNoteId("");
    }
  }

  function handleEditNote(note) {
    setNoteForm({
      id: note.id,
      scopeType: note.scopeType || "trip",
      scopeLabel: note.scopeLabel || "",
      content: note.content || ""
    });
  }

  return (
    <div className="trip-detail">
      <button onClick={onBack} className="back-btn">← Back</button>
      <div className="trip-detail-hero">
        <div>
          <p className="eyebrow">Trip Workspace</p>
          <h2>{trip.tripName}</h2>
          <p className="section-copy">Search cities, shape the itinerary, and review the trip in both structured list and calendar views.</p>
        </div>
        <button onClick={handleGenerate} disabled={itineraryLoading}>
          {itineraryLoading ? "Generating..." : "Generate AI Itinerary"}
        </button>
      </div>

      <div className="trip-meta">
        <p><strong>Destination:</strong> {trip.destination}</p>
        <p><strong>Days:</strong> {trip.days}</p>
        <p><strong>Budget:</strong> {trip.budgetLevel}</p>
        <p><strong>Cities:</strong> {(trip.cities || []).length || 1}</p>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="planner-grid">
        <CitySearchPanel trip={trip} onTripUpdated={onTripUpdated} onError={setError} />
        <ActivitySearchPanel trip={trip} onTripUpdated={onTripUpdated} onError={setError} />
      </div>

      <div className="planner-grid secondary">
        <ItineraryViewPanel trip={trip} />
        <BudgetDashboard trip={trip} />
      </div>

      <div className="notes-layout">
        <NoteEditor form={noteForm} loading={noteLoading} onChange={updateForm} onCancel={resetForm} onSubmit={handleSaveNote} isEditing={isEditing} />
        <section className="notes-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Trip Journal</p>
              <h3>Saved Notes</h3>
            </div>
            <p className="section-copy">Sorted by the latest update so your freshest reminders stay on top.</p>
          </div>
          <NotesList notes={sortedNotes} onEdit={handleEditNote} onDelete={handleDeleteNote} busyNoteId={busyNoteId} />
        </section>
      </div>
    </div>
  );
}

export function App() {
  const [user, setUser] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [currentView, setCurrentView] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState({ status: "checking", service: "traveloop-backend" });

  async function refreshConnection() {
    try {
      const data = await getHealth();
      setHealth({
        ...data,
        status: data.status || "ok",
        service: data.service || "traveloop-backend"
      });
    } catch (err) {
      setHealth({
        status: "offline",
        service: "traveloop-backend",
        error: err.message
      });
    }
  }

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      setUser(parseUserFromToken(token));
      loadTrips();
    }
    refreshConnection();
  }, []);

  async function loadTrips() {
    setLoading(true);
    try {
      const data = await getTrips();
      setTrips(data);
    } catch (err) {
      console.error("Failed to load trips:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin() {
    const token = getAuthToken();
    if (!token) {
      return;
    }
    setUser(parseUserFromToken(token));
    await loadTrips();
  }

  function syncTripState(updatedTrip) {
    setSelectedTrip(updatedTrip);
    setTrips((current) => current.map((trip) => (trip.id === updatedTrip.id ? updatedTrip : trip)));
  }

  function handleTripCreated(trip) {
    setTrips((current) => [trip, ...current]);
  }

  async function handleGenerateItinerary(tripId) {
    const updated = await generateItinerary(tripId);
    syncTripState(updated);
  }

  async function handleSelectTrip(tripId) {
    try {
      const trip = await getTrip(tripId);
      setSelectedTrip(trip);
      setCurrentView("trip");
    } catch (err) {
      console.error("Failed to load trip:", err);
    }
  }

  async function handleCreateTrip(payload, meta) {
    // payload: { tripName, destination, days }
    const created = await createTrip(payload.tripName, payload.destination, payload.days, payload.budgetLevel || "medium");

    // attach meta locally (dates, description, cover)
    const enriched = { ...created, startDate: meta.startDate, endDate: meta.endDate, description: meta.description, cover: meta.cover };
    setTrips((current) => [enriched, ...current]);
    setSelectedTrip(enriched);
    setCurrentView("trip");
    return enriched;
  }

  async function handleDeleteTrip(tripId) {
    await deleteTrip(tripId);
    setTrips((current) => current.filter((t) => t.id !== tripId));
    if (selectedTrip?.id === tripId) {
      setSelectedTrip(null);
      setCurrentView("dashboard");
    }
  }

  if (!user) {
    return (
      <main className="container">
        <div className="header">
          <h1>Traveloop AI</h1>
          <div className={`status-pill ${health.status === "ok" ? "status-online" : "status-offline"}`}>
            {health.status === "ok" ? "Backend connected" : "Backend offline"}
          </div>
        </div>
        <FeatureHub health={health} onRefreshConnection={refreshConnection} />
        <LoginForm onLoginSuccess={handleLogin} />
      </main>
    );
  }

  if (selectedTrip?.adminView) {
    return (
      <main className="container">
        <button onClick={() => setSelectedTrip(null)} className="back-btn">← Back</button>
        <AdminDashboard />
      </main>
    );
  }

  if (selectedTrip) {
    return (
      <main className="container">
        <TripDetail trip={selectedTrip} onGenerateItinerary={handleGenerateItinerary} onTripUpdated={syncTripState} onBack={() => setSelectedTrip(null)} />
      </main>
    );
  }

  return (
    <main className="container">
      <div className="header">
        <h1>Traveloop AI</h1>
        <div className="header-actions">
          <button type="button" className="secondary-btn" onClick={refreshConnection}>
            {health.status === "ok" ? "Connection ok" : "Check connection"}
          </button>
          <button className="secondary-btn" onClick={() => setCurrentView("dashboard")}>Dashboard</button>
          <button className="secondary-btn" onClick={() => setCurrentView("list")}>My Trips</button>
          {user.isAdmin && <button onClick={() => setSelectedTrip({ adminView: true })} className="secondary-btn">Admin Dashboard</button>}
          <button
            onClick={() => {
              clearAuthToken();
              setUser(null);
              setTrips([]);
            }}
            className="logout-btn"
          >
            Logout
          </button>
        </div>
      </div>

      <FeatureHub health={health} onRefreshConnection={refreshConnection} />
      {currentView === "dashboard" && <Dashboard trips={trips} onCreateOpen={() => setCurrentView("create")} onViewTrip={handleSelectTrip} />}
      {currentView === "create" && <CreateTrip onCancel={() => setCurrentView("dashboard")} onCreate={handleCreateTrip} />}
      {currentView === "list" && <MyTrips trips={trips} onView={handleSelectTrip} onEdit={(id) => alert("Edit not implemented") } onDelete={handleDeleteTrip} />}

      <h2>Your Trips</h2>
      {loading ? (
        <p>Loading trips...</p>
      ) : trips.length === 0 ? (
        <p>No trips yet. Create one to get started!</p>
      ) : (
        <div className="trips-grid">
          {trips.map((trip) => (
            <div key={trip.id} className="trip-card">
              <h3>{trip.tripName}</h3>
              <p>{trip.destination}</p>
              <p>{trip.days} days</p>
              <p>{(trip.cities || []).length || 1} cities in plan</p>
              <p>{(trip.activities || []).length} activities selected</p>
              <button onClick={() => handleSelectTrip(trip.id)}>View</button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
