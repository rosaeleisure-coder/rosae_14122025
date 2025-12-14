import { db } from "../db";

export async function addNotesTable() {
  try {
    console.log("Creating notes table...");

    await db.execute(`
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY DEFAULT (
          hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
          substr(hex(randomblob(2)),2) || '-' ||
          substr('89ab',abs(random()) % 4 + 1, 1) ||
          substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
        ),
        title TEXT NOT NULL,
        description TEXT,
        reminder_date TEXT,
        status TEXT DEFAULT 'pending',
        created_by TEXT REFERENCES users(id),
        assigned_employees TEXT,
        booking_id TEXT REFERENCES bookings(id),
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      )
    `);

    console.log("notes table created successfully");

  } catch (error) {
    console.error("Error creating notes table:", error);
    throw error;
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  addNotesTable()
    .then(() => {
      console.log("Migration completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration failed:", error);
      process.exit(1);
    });
}