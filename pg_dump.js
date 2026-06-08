import { exec } from "child_process";
import dotenv from "dotenv";
import path from "path";
import { promisify } from "util";

dotenv.config();

const execAsync = promisify(exec);

const { SOURCE_NEON_URI, DEST_NEON_URI } = process.env;

const PG_DUMP = `"/usr/lib/postgresql/17/bin/pg_dump"`;
const PG_RESTORE = `"/usr/lib/postgresql/17/bin/pg_restore"`;

const NOISE_PATTERNS = [
  "does not exist",
  "WARNING: no privileges could be revoked",
  "owner of object",
];

export async function backupPostgres() {
  const dumpFile = path.resolve(`./neon_backup_${Date.now()}.bak`);

  console.log("Starting PostgreSQL dump...");
  await execAsync(`${PG_DUMP} -Fc -v -d "${SOURCE_NEON_URI}" -f "${dumpFile}"`);
  console.log("Dump complete:", dumpFile);

  console.log("Starting restore...");
  const { stderr } = await execAsync(
    `${PG_RESTORE} --clean --if-exists --no-acl --no-owner -v -O -d "${DEST_NEON_URI}" "${dumpFile}"`
  ).catch((err) => ({ stderr: err.stderr || "" }));

  const warnings = stderr
    .split("\n")
    .filter((line) => line.trim() && !NOISE_PATTERNS.some((p) => line.includes(p)))
    .join("\n");

  if (warnings.trim()) console.warn("Restore warnings:\n", warnings);

  console.log("PostgreSQL backup and restore complete.");
}
