// Starts a local embedded PostgreSQL for ROSÉVA development.
// Usage: node scripts/dev-db.mjs   (keeps running in foreground)
import EmbeddedPostgres from "embedded-postgres";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pg = new EmbeddedPostgres({
  databaseDir: join(root, ".pgdata"),
  user: "roseva",
  password: "roseva",
  port: 55432,
  persistent: true,
  onLog: (m) => console.log("[pg]", m),
  onError: (m) => console.error("[pg]", m),
});

try {
  await pg.initialise();
} catch (e) {
  // Cluster already initialised — start it directly.
  console.log("[pg] using existing cluster");
}
await pg.start();
await pg.createDatabase("roseva").catch(() => {});
console.log("PostgreSQL ready at postgres://roseva:roseva@localhost:55432/roseva");

const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
