# cron_job

Automated backup tool for MongoDB and PostgreSQL databases with Backblaze B2 cloud storage.

Dumps each MongoDB collection to BSON, uploads to B2, then restores to a target Neon PostgreSQL instance. Cleans up local dump files after each run.

**Stack**

Node.js · MongoDB · PostgreSQL · Backblaze B2 · node-cron

**Setup**

```bash
cp .env.example .env
# fill in your credentials
npm install
npm start
```

**Run modes**

- **Once (default):** with `CRON_SCHEDULE` unset, `npm start` runs a single backup and exits (non-zero exit code on failure). Force this any time with `node index.js --once`.
- **Scheduled:** set `CRON_SCHEDULE` to a cron expression (e.g. `0 3 * * *` for daily at 03:00) and the process stays alive, running the backup on that schedule. Set `RUN_ON_START=true` to also back up immediately on boot.

**What it does**

1. Connects to source MongoDB, lists all collections
2. Dumps each collection to BSON via mongodump
3. Uploads the BSON file to Backblaze B2
4. Restores the collection to the target Neon URI
5. Cleans up local dump files
