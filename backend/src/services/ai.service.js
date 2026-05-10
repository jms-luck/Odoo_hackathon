export async function generateItinerary(input) {
  const {
    destination = "Paris",
    days = 3,
    budgetLevel = "medium"
  } = input || {};

  // Placeholder response until Azure OpenAI is connected.
  return {
    destination,
    days,
    budgetLevel,
    itinerary: [
      { day: 1, title: "City arrival and local exploration" },
      { day: 2, title: "Top attractions and cultural spots" },
      { day: 3, title: "Leisure and departure planning" }
    ]
  };
}
