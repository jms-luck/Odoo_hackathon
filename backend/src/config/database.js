import sql from "mssql";

let pool;

export async function getPool() {
  if (pool && pool.connected) {
    return pool;
  }

  try {
    const connectionString = process.env.AZURE_SQL_CONNECTION_STRING;
    
    if (!connectionString) {
      throw new Error(
        'AZURE_SQL_CONNECTION_STRING is not set in .env file. ' +
        'Please configure your Azure SQL connection string.\n' +
        'Format: Server=tcp:servername.database.windows.net,1433;Initial Catalog=dbname;Persist Security Info=False;User ID=username;Password=password;Encrypt=True;Connection Timeout=30;'
      );
    }

    pool = new sql.ConnectionPool(connectionString);
    await pool.connect();
    console.log("✅ Database connected successfully");
    return pool;
  } catch (error) {
    console.error("❌ Database connection error:", error.message);
    // Don't throw - allow app to start without DB for development
    return null;
  }
}

export async function closePool() {
  if (pool) {
    await pool.close();
  }
}

export async function initializeSchema() {
  try {
    const pool = await getPool();
    
    if (!pool) {
      console.log("⚠️  Database not connected. Schema initialization skipped. Configure AZURE_SQL_CONNECTION_STRING in .env to enable database features.");
      return;
    }

    const request = pool.request();
    
    await request.query(`
      IF OBJECT_ID('users', 'U') IS NULL
      BEGIN
        CREATE TABLE users (
          id INT PRIMARY KEY IDENTITY(1,1),
          email NVARCHAR(255) UNIQUE NOT NULL,
          passwordHash NVARCHAR(255) NOT NULL,
          role NVARCHAR(50) NOT NULL DEFAULT 'user',
          createdAt DATETIME NOT NULL DEFAULT GETUTCDATE()
        )
      END
    `);

    // Ensure 'role' column exists for older schemas
    await request.query(`
      IF COL_LENGTH('users', 'role') IS NULL
      BEGIN
        ALTER TABLE users ADD role NVARCHAR(50) NOT NULL DEFAULT 'user'
      END
    `);

    await request.query(`
      IF OBJECT_ID('trips', 'U') IS NULL
      BEGIN
        CREATE TABLE trips (
          id INT PRIMARY KEY IDENTITY(1,1),
          userId INT NOT NULL FOREIGN KEY REFERENCES users(id) ON DELETE CASCADE,
          tripName NVARCHAR(255) NOT NULL,
          destination NVARCHAR(255) NOT NULL,
          days INT NOT NULL,
          budgetLevel NVARCHAR(50),
          cities NVARCHAR(MAX),
          itinerary NVARCHAR(MAX),
          notes NVARCHAR(MAX),
          activities NVARCHAR(MAX),
          createdAt DATETIME NOT NULL DEFAULT GETUTCDATE(),
          updatedAt DATETIME NOT NULL DEFAULT GETUTCDATE()
        )
      END
    `);

    await request.query(`
      IF COL_LENGTH('trips', 'cities') IS NULL
      BEGIN
        ALTER TABLE trips ADD cities NVARCHAR(MAX)
      END
    `);

    await request.query(`
      IF COL_LENGTH('trips', 'notes') IS NULL
      BEGIN
        ALTER TABLE trips ADD notes NVARCHAR(MAX)
      END
    `);

    await request.query(`
      IF COL_LENGTH('trips', 'activities') IS NULL
      BEGIN
        ALTER TABLE trips ADD activities NVARCHAR(MAX)
      END
    `);

    console.log("✅ Database schema initialized successfully");
  } catch (error) {
    console.error("⚠️  Schema initialization warning:", error.message);
    // Don't throw - the tables may already exist
  }
}
