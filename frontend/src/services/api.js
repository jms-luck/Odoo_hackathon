const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

let authToken = localStorage.getItem("authToken");

export function setAuthToken(token) {
  authToken = token;
  localStorage.setItem("authToken", token);
}

export function getAuthToken() {
  return authToken;
}

export function clearAuthToken() {
  authToken = null;
  localStorage.removeItem("authToken");
}

function getHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }
  return headers;
}

export async function getHealth() {
  const response = await fetch(`${API_BASE}/health`);

  if (!response.ok) {
    throw new Error("Backend health check failed");
  }

  return response.json();
}

export async function signup(email, password) {
  const response = await fetch(`${API_BASE}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Signup failed");
  }

  const data = await response.json();
  setAuthToken(data.token);
  return data.user;
}

export async function login(email, password) {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Login failed");
  }

  const data = await response.json();
  setAuthToken(data.token);
  return data.user;
}

export async function createTrip(tripName, destination, days, budgetLevel = "medium") {
  const response = await fetch(`${API_BASE}/api/trips`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ tripName, destination, days, budgetLevel })
  });

  if (!response.ok) {
    throw new Error("Failed to create trip");
  }

  return response.json();
}

export async function getTrips() {
  const response = await fetch(`${API_BASE}/api/trips`, {
    method: "GET",
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error("Failed to fetch trips");
  }

  return response.json();
}

export async function getTrip(tripId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}`, {
    method: "GET",
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error("Failed to fetch trip");
  }

  return response.json();
}

export async function generateItinerary(tripId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/generate-itinerary`, {
    method: "POST",
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error("Failed to generate itinerary");
  }

  return response.json();
}

export async function addTripNote(tripId, payload) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/notes`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to save note");
  }

  return response.json();
}

export async function updateTripNote(tripId, noteId, payload) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/notes/${noteId}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update note");
  }

  return response.json();
}

export async function deleteTripNote(tripId, noteId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/notes/${noteId}`, {
    method: "DELETE",
    headers: getHeaders()
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to delete note");
  }

  return response.json();
}

export async function searchTripCities(tripId, filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "all") {
      params.set(key, value);
    }
  });

  const query = params.toString();
  const response = await fetch(
    `${API_BASE}/api/trips/${tripId}/cities/search${query ? `?${query}` : ""}`,
    {
      method: "GET",
      headers: getHeaders()
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to search cities");
  }

  return response.json();
}

export async function addTripCity(tripId, payload) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/cities`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to add city");
  }

  return response.json();
}

export async function deleteTripCity(tripId, cityId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/cities/${cityId}`, {
    method: "DELETE",
    headers: getHeaders()
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to remove city");
  }

  return response.json();
}

export async function searchTripActivities(tripId, filters = {}) {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== "all") {
      params.set(key, value);
    }
  });

  const query = params.toString();
  const response = await fetch(
    `${API_BASE}/api/trips/${tripId}/activities/search${query ? `?${query}` : ""}`,
    {
      method: "GET",
      headers: getHeaders()
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to search activities");
  }

  return response.json();
}

export async function addTripActivity(tripId, payload) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/activities`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to add activity");
  }

  return response.json();
}

export async function deleteTripActivity(tripId, activityId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}/activities/${activityId}`, {
    method: "DELETE",
    headers: getHeaders()
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to remove activity");
  }

  return response.json();
}

export async function getAdminStats() {
  const response = await fetch(`${API_BASE}/api/admin/stats`, {
    method: "GET",
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error("Failed to fetch admin stats");
  }

  return response.json();
}

export async function getAdminUsers() {
  const response = await fetch(`${API_BASE}/api/admin/users`, {
    method: "GET",
    headers: getHeaders()
  });

  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }

  return response.json();
}

export async function deleteTrip(tripId) {
  const response = await fetch(`${API_BASE}/api/trips/${tripId}`, {
    method: "DELETE",
    headers: getHeaders()
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to delete trip");
  }

  return response.json();
}

export async function requestItinerary(payload) {
  const response = await fetch(`${API_BASE}/api/travel/itinerary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Unable to generate itinerary");
  }

  return response.json();
}
