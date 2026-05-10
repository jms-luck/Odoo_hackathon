import dotenv from "dotenv";
import sql from "mssql";
import { BlobServiceClient } from "@azure/storage-blob";

dotenv.config({ path: "../.env" });

async function testSqlConnection() {
  if (!process.env.AZURE_SQL_CONNECTION_STRING) {
    throw new Error("AZURE_SQL_CONNECTION_STRING is missing");
  }

  const pool = await sql.connect(process.env.AZURE_SQL_CONNECTION_STRING);
  const result = await pool.request().query("SELECT 1 AS value");
  await pool.close();
  return result.recordset[0];
}

async function testStorageConnection() {
  if (!process.env.AZURE_STORAGE_CONNECTION_STRING) {
    throw new Error("AZURE_STORAGE_CONNECTION_STRING is missing");
  }

  const client = BlobServiceClient.fromConnectionString(
    process.env.AZURE_STORAGE_CONNECTION_STRING
  );
  const containers = [];
  for await (const container of client.listContainers()) {
    containers.push(container.name);
    break;
  }
  return { containerCountChecked: containers.length };
}

async function testMapsConnection() {
  if (!process.env.AZURE_MAPS_KEY) {
    throw new Error("AZURE_MAPS_KEY is missing");
  }

  const response = await fetch(
    `https://atlas.microsoft.com/search/address/json?api-version=1.0&subscription-key=${encodeURIComponent(process.env.AZURE_MAPS_KEY)}&query=Seattle`
  );

  if (!response.ok) {
    throw new Error(`Azure Maps request failed with status ${response.status}`);
  }

  const data = await response.json();
  return { resultCount: data.results?.length ?? 0 };
}

async function runCheck(name, check) {
  try {
    const result = await check();
    return { ok: true, result };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

async function main() {
  const results = {
    sql: await runCheck("sql", testSqlConnection),
    storage: await runCheck("storage", testStorageConnection),
    maps: await runCheck("maps", testMapsConnection)
  };

  const ok = Object.values(results).every((entry) => entry.ok);
  console.log(JSON.stringify({ ok, results }, null, 2));

  if (!ok) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error.message }, null, 2));
  process.exit(1);
});