import pg from "pg";
import { env } from "cloudflare:workers";

// Workers must not reuse a socket across requests. Hyperdrive pools the connections.
export async function query(sql, values = []) {
  const client = new pg.Client({
    connectionString: env.DATABASE_URL ?? env.HYPERDRIVE.connectionString,
    connectionTimeoutMillis: 8000,
  });
  await client.connect();
  try {
    const result = await client.query(sql, values);
    return result.rows;
  } finally {
    await client.end();
  }
}
