import cron from "node-cron";
import { dumpDbtoCloud } from "./b2-cloud-restore.js";
import { backupPostgres } from "./pg_dump.js";
import dotenv from "dotenv";

dotenv.config();

const DB_NAME = process.env.DB_NAME;
const OUTPUT_DIR = process.env.OUTPUT_DIR;
const NEON_SOURCE = process.env.SOURCE_NEON_URI;
const NEON_TARGET = process.env.DEST_NEON_URI;

const CRON_SCHEDULE = process.env.CRON_SCHEDULE;
const runOnce = process.argv.includes("--once");

async function runBackup() {
  console.log("⏰ Starting dumpDbtoCloud task");
  try {
    await dumpDbtoCloud(DB_NAME, OUTPUT_DIR);

    console.log("⏰ Starting PostgreSQL backup task");
    await backupPostgres(NEON_SOURCE, NEON_TARGET);

    console.log("✅ Migration, upload, and backup completed successfully.");
    return true;
  } catch (error) {
    console.error("❌ Error running tasks:", error);
    return false;
  }
}

if (CRON_SCHEDULE && !runOnce) {
  if (!cron.validate(CRON_SCHEDULE)) {
    console.error(`❌ Invalid CRON_SCHEDULE: "${CRON_SCHEDULE}"`);
    process.exit(1);
  }

  console.log(`🗓️  Scheduling backups with cron expression "${CRON_SCHEDULE}"`);
  cron.schedule(CRON_SCHEDULE, runBackup);

  // Optionally run an immediate backup on boot in addition to the schedule.
  if (process.env.RUN_ON_START === "true") {
    runBackup();
  }
} else {
  // One-shot run: the default, and whenever `--once` is passed. Exit with a
  // non-zero code on failure so callers (CI, a parent cron) can detect it.
  runBackup().then((ok) => process.exit(ok ? 0 : 1));
}
