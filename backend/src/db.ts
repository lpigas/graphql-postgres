import dotenv from "dotenv";
import pg from "pg";
import { createStore } from "./store.js";

export async function connectDb() {
  dotenv.config({ path: ".env.local", quiet: true });
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set (see .env.example)");
  const pool = new pg.Pool({ connectionString });
  try {
    await pool.query("SELECT 1 FROM users_api LIMIT 1");
    return {
      db: createStore(pool, async (run) => {
        const client = await pool.connect();
        let discard = false;
        try {
          await client.query("BEGIN");
          const result = await run(client);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          try { await client.query("ROLLBACK"); } catch { discard = true; }
          throw error;
        } finally {
          client.release(discard);
        }
      }),
      close: () => pool.end(),
    };
  } catch (error) {
    await pool.end();
    throw error;
  }
}
