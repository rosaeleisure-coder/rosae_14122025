import { execRaw } from "../db";

export async function addReschedulesTable() {
  console.log("Creating reschedules table...");

  // Drop the table if it exists to ensure clean recreation
  execRaw(`DROP TABLE IF EXISTS reschedules;`);

  execRaw(`
    CREATE TABLE reschedules (
      id TEXT PRIMARY KEY DEFAULT (hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
            substr(hex(randomblob(2)),2) || '-' ||
            substr('89ab',abs(random()) % 4 + 1, 1) ||
            substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))),
      booking_id TEXT NOT NULL REFERENCES bookings(id),
      old_date TEXT NOT NULL,
      old_time_slot TEXT NOT NULL,
      new_date TEXT NOT NULL,
      new_time_slot TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_by TEXT REFERENCES users(id),
      created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
    );
  `);

  console.log("Reschedules table created successfully");
}

// Run the migration
addReschedulesTable()
  .then(() => {
    console.log("Migration completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exit(1);
  });