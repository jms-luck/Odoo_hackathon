// Azure OpenAI integration - fallback to mock responses for now
// To enable real Azure OpenAI, install @azure/openai and update this service

const CITY_CATALOG = [
  { id: "paris-fr", name: "Paris", country: "France", region: "Europe", costIndex: 84, popularity: 98, summary: "Classic boulevards, museums, pastries, and riverfront evenings." },
  { id: "rome-it", name: "Rome", country: "Italy", region: "Europe", costIndex: 76, popularity: 95, summary: "Ancient landmarks, lively piazzas, and rich food culture." },
  { id: "barcelona-es", name: "Barcelona", country: "Spain", region: "Europe", costIndex: 73, popularity: 92, summary: "Beach energy, architecture, tapas, and late-night street life." },
  { id: "amsterdam-nl", name: "Amsterdam", country: "Netherlands", region: "Europe", costIndex: 80, popularity: 90, summary: "Canals, cycling, modern cafes, and compact walkable neighborhoods." },
  { id: "tokyo-jp", name: "Tokyo", country: "Japan", region: "Asia", costIndex: 82, popularity: 99, summary: "High-energy districts, food depth, shopping, and precise transit." },
  { id: "kyoto-jp", name: "Kyoto", country: "Japan", region: "Asia", costIndex: 69, popularity: 89, summary: "Temple walks, tea houses, seasonal gardens, and slower rhythms." },
  { id: "seoul-kr", name: "Seoul", country: "South Korea", region: "Asia", costIndex: 67, popularity: 91, summary: "Night markets, design districts, palaces, and trend-forward dining." },
  { id: "bangkok-th", name: "Bangkok", country: "Thailand", region: "Asia", costIndex: 48, popularity: 94, summary: "Street food, temples, river traffic, and strong value for budget trips." },
  { id: "singapore-sg", name: "Singapore", country: "Singapore", region: "Asia", costIndex: 86, popularity: 88, summary: "Effortless transit, skyline views, hawker food, and polished attractions." },
  { id: "dubai-ae", name: "Dubai", country: "United Arab Emirates", region: "Middle East", costIndex: 88, popularity: 87, summary: "Luxury stays, desert experiences, malls, and dramatic skylines." },
  { id: "new-york-us", name: "New York", country: "United States", region: "North America", costIndex: 96, popularity: 100, summary: "Iconic neighborhoods, endless dining, museums, and packed days." },
  { id: "vancouver-ca", name: "Vancouver", country: "Canada", region: "North America", costIndex: 79, popularity: 82, summary: "Urban nature, waterfront routes, and easy outdoor escapes." }
];

const SLOT_LIBRARY = [
  { time: "08:00", title: "Breakfast and neighborhood walk", type: "meals" },
  { time: "10:00", title: "Signature city landmark visit", type: "sightseeing" },
  { time: "13:00", title: "Lunch and local market stop", type: "meals" },
  { time: "15:30", title: "Museum, district, or cultural block", type: "culture" },
  { time: "19:00", title: "Dinner and evening atmosphere", type: "nightlife" }
];

export async function searchCities(query = "", filters = {}) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  const countryFilter = String(filters.country || "all").toLowerCase();
  const regionFilter = String(filters.region || "all").toLowerCase();

  return CITY_CATALOG
    .filter((city) => {
      const matchesQuery =
        !normalizedQuery ||
        city.name.toLowerCase().includes(normalizedQuery) ||
        city.country.toLowerCase().includes(normalizedQuery) ||
        city.region.toLowerCase().includes(normalizedQuery);
      const matchesCountry = countryFilter === "all" || city.country.toLowerCase() === countryFilter;
      const matchesRegion = regionFilter === "all" || city.region.toLowerCase() === regionFilter;

      return matchesQuery && matchesCountry && matchesRegion;
    })
    .sort((a, b) => b.popularity - a.popularity)
    .map((city) => ({
      ...city,
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(`city-${city.id}`)}/720/420`
    }));
}

export async function generateItinerary(destination, days, budgetLevel = "medium", cities = []) {
  const costPerDay = {
    budget: { hotel: 60, food: 30, transport: 20, activities: 20 },
    medium: { hotel: 120, food: 60, transport: 40, activities: 50 },
    luxury: { hotel: 250, food: 150, transport: 100, activities: 150 }
  };

  const costs = costPerDay[budgetLevel] || costPerDay.medium;
  const chosenCities = cities.length
    ? cities
    : [
        {
          id: destination.toLowerCase().replace(/\s+/g, "-"),
          name: destination,
          country: "Trip Destination",
          region: "Custom",
          costIndex: 70,
          popularity: 90,
          summary: `A core stop in your ${destination} itinerary.`
        }
      ];

  const dayPlans = Array.from({ length: days }, (_, index) => {
    const dayNumber = index + 1;
    const city = chosenCities[index % chosenCities.length];
    const slotMultiplier = budgetLevel === "luxury" ? 1.45 : budgetLevel === "budget" ? 0.85 : 1;
    const items = SLOT_LIBRARY.map((slot, slotIndex) => {
      const baseCost =
        slot.type === "meals" ? costs.food / 2 :
        slot.type === "sightseeing" ? costs.activities * 0.45 :
        slot.type === "culture" ? costs.activities * 0.4 :
        costs.transport * 0.35;
      const roundedCost = Math.round(baseCost * slotMultiplier + slotIndex * 4);

      return {
        time: slot.time,
        title: `${slot.title} in ${city.name}`,
        type: slot.type,
        location: city.name,
        description: `${city.summary} This block keeps the day balanced around ${city.name}'s strongest experiences.`,
        cost: roundedCost
      };
    });

    return {
      dayNumber,
      cityName: city.name,
      country: city.country,
      headline: dayNumber === 1 ? `Arrival and first look at ${city.name}` : `Explore ${city.name} at a comfortable pace`,
      totalEstimatedCost: items.reduce((sum, item) => sum + item.cost, 0),
      items
    };
  });

  return {
    cities: chosenCities,
    dayPlans,
    budgetEstimate: {
      hotel: costs.hotel * days,
      food: costs.food * days,
      transport: costs.transport * days,
      activities: costs.activities * days,
      total: (costs.hotel + costs.food + costs.transport + costs.activities) * days
    },
    tips: [
      `Book accommodations in advance for ${budgetLevel} travel`,
      "Group nearby neighborhoods into the same day to reduce transit overhead",
      "Use city-specific passes where museum or landmark density is high",
      "Leave a lighter final evening if you have an early departure",
      "Keep one flexible slot per day for weather, rest, or spontaneous finds"
    ]
  };
}

export async function generateActivityRecommendations(destination, interests) {
  const normalizedInterests = Array.isArray(interests) ? interests : [];
  const sampleActivities = [
    { name: "Old Town Walking Tour", type: "sightseeing", description: `A guided stroll through ${destination}'s iconic streets, landmarks, and hidden stories.`, estimatedCost: 25, durationHours: 3 },
    { name: "Street Food Crawl", type: "food", description: `Taste neighborhood favorites, snacks, and dessert stops across ${destination}.`, estimatedCost: 45, durationHours: 2.5 },
    { name: "Sunset River Cruise", type: "relaxation", description: `Easy-paced scenic views with great photo spots and a relaxed evening vibe.`, estimatedCost: 38, durationHours: 2 },
    { name: "Museum and Gallery Pass", type: "culture", description: `A culture-heavy stop for art, design, and regional history in one pass.`, estimatedCost: 30, durationHours: 4 },
    { name: "Cooking Class", type: "food", description: `Hands-on local cooking session with a hosted meal at the end.`, estimatedCost: 60, durationHours: 3 },
    { name: "Hiking and Viewpoint Loop", type: "adventure", description: `An outdoor route with moderate activity and panoramic views over the area.`, estimatedCost: 15, durationHours: 5 },
    { name: "Bike the Waterfront", type: "adventure", description: `Rent a bike and cover more of the city with flexible photo and cafe breaks.`, estimatedCost: 22, durationHours: 3 },
    { name: "Night Market Visit", type: "shopping", description: `Browse local stalls, gifts, and late-night bites in a lively setting.`, estimatedCost: 18, durationHours: 2 },
    { name: "Botanical Garden Escape", type: "nature", description: `A quieter green stop ideal for a slower day and easy walking.`, estimatedCost: 12, durationHours: 2 },
    { name: "Live Music Evening", type: "entertainment", description: `Catch a local performance and settle into the city's nighttime energy.`, estimatedCost: 35, durationHours: 2.5 }
  ];

  return sampleActivities.map((activity, index) => {
    const costLevel =
      activity.estimatedCost <= 15 ? "free" :
      activity.estimatedCost <= 30 ? "budget" :
      activity.estimatedCost <= 55 ? "midrange" :
      "premium";

    const interestBoost =
      normalizedInterests.length === 0 || normalizedInterests.includes(activity.type) ? 1 : 0;

    return {
      id: `activity-${index + 1}`,
      ...activity,
      destination,
      costLevel,
      imageUrl: `https://picsum.photos/seed/${encodeURIComponent(`${destination}-${activity.name}`)}/640/360`,
      tags: [activity.type, costLevel, activity.durationHours <= 2 ? "quick" : "extended"],
      score: interestBoost
    };
  });
}
