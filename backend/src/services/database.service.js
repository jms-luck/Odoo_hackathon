import { getPool } from "../config/database.js";

function parseJsonField(value, fallback) {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function mapTripRecord(record) {
  if (!record) {
    return null;
  }

  return {
    ...record,
    cities: parseJsonField(record.cities, []),
    itinerary: parseJsonField(record.itinerary, null),
    notes: parseJsonField(record.notes, []),
    activities: parseJsonField(record.activities, [])
  };
}

export async function createUserIfNotExists(email, passwordHash) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const result = await request
      .input("email", email)
      .input("passwordHash", passwordHash)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM users WHERE email = @email)
        BEGIN
          INSERT INTO users (email, passwordHash, createdAt) 
          VALUES (@email, @passwordHash, GETUTCDATE())
        END
        SELECT id, email FROM users WHERE email = @email
      `);
    
    return result.recordset[0];
  } catch (error) {
    console.error("createUserIfNotExists error:", error.message);
    throw error;
  }
}

export async function getUserByEmail(email) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const result = await request
      .input("email", email)
      .query("SELECT id, email, passwordHash FROM users WHERE email = @email");
    
    return result.recordset[0];
  } catch (error) {
    console.error("getUserByEmail error:", error.message);
    throw error;
  }
}

export async function createTrip(userId, tripName, destination, days, budgetLevel) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const result = await request
      .input("userId", userId)
      .input("tripName", tripName)
      .input("destination", destination)
      .input("days", days)
      .input("budgetLevel", budgetLevel)
      .input("cities", JSON.stringify([]))
      .input("notes", JSON.stringify([]))
      .input("activities", JSON.stringify([]))
      .query(`
        INSERT INTO trips (userId, tripName, destination, days, budgetLevel, cities, notes, activities, createdAt, updatedAt)
        VALUES (@userId, @tripName, @destination, @days, @budgetLevel, @cities, @notes, @activities, GETUTCDATE(), GETUTCDATE())
        SELECT id, userId, tripName, destination, days, budgetLevel, cities, itinerary, notes, activities FROM trips WHERE id = SCOPE_IDENTITY()
      `);
    
    return mapTripRecord(result.recordset[0]);
  } catch (error) {
    console.error("createTrip error:", error.message);
    throw error;
  }
}

export async function getTripsForUser(userId) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const result = await request
      .input("userId", userId)
      .query("SELECT id, userId, tripName, destination, days, budgetLevel, cities, itinerary, notes, activities FROM trips WHERE userId = @userId ORDER BY createdAt DESC");
    
    return result.recordset.map(mapTripRecord);
  } catch (error) {
    console.error("getTripsForUser error:", error.message);
    throw error;
  }
}

export async function getTripById(tripId, userId) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const result = await request
      .input("tripId", tripId)
      .input("userId", userId)
      .query("SELECT id, userId, tripName, destination, days, budgetLevel, cities, itinerary, notes, activities FROM trips WHERE id = @tripId AND userId = @userId");
    
    return mapTripRecord(result.recordset[0]);
  } catch (error) {
    console.error("getTripById error:", error.message);
    throw error;
  }
}

export async function updateTrip(tripId, userId, updates) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();
    
    const setClauses = [];
    if (updates.itinerary) {
      setClauses.push("itinerary = @itinerary");
      request.input("itinerary", JSON.stringify(updates.itinerary));
    }
    if (updates.cities) {
      setClauses.push("cities = @cities");
      request.input("cities", JSON.stringify(updates.cities));
    }
    if (updates.notes) {
      setClauses.push("notes = @notes");
      request.input("notes", JSON.stringify(updates.notes));
    }
    if (updates.activities) {
      setClauses.push("activities = @activities");
      request.input("activities", JSON.stringify(updates.activities));
    }
    if (updates.tripName) {
      setClauses.push("tripName = @tripName");
      request.input("tripName", updates.tripName);
    }
    
    if (setClauses.length === 0) return null;
    
    const result = await request
      .input("tripId", tripId)
      .input("userId", userId)
      .query(`
        UPDATE trips 
        SET ${setClauses.join(", ")}, updatedAt = GETUTCDATE()
        WHERE id = @tripId AND userId = @userId
        SELECT id, userId, tripName, destination, days, budgetLevel, cities, itinerary, notes, activities FROM trips WHERE id = @tripId
      `);
    
    return mapTripRecord(result.recordset[0]);
  } catch (error) {
    console.error("updateTrip error:", error.message);
    throw error;
  }
}

export async function deleteTrip(tripId, userId) {
  try {
    const pool = await getPool();
    if (!pool) throw new Error("Database not connected. Configure AZURE_SQL_CONNECTION_STRING in .env");
    const request = pool.request();

    await request
      .input("tripId", tripId)
      .input("userId", userId)
      .query("DELETE FROM trips WHERE id = @tripId AND userId = @userId");

    return { success: true };
  } catch (error) {
    console.error("deleteTrip error:", error.message);
    throw error;
  }
}
