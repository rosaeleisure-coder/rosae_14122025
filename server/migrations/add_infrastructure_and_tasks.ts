import { db } from "../db";

export async function addInfrastructureAndTasksTables() {
  try {
    console.log("Creating infrastructure_issues table...");

    await db.execute(`
      CREATE TABLE IF NOT EXISTS infrastructure_issues (
        id TEXT PRIMARY KEY DEFAULT (
          hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
          substr(hex(randomblob(2)),2) || '-' ||
          substr('89ab',abs(random()) % 4 + 1, 1) ||
          substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
        ),
        title TEXT NOT NULL,
        description TEXT,
        customer_details TEXT,
        assigned_employee TEXT REFERENCES users(id),
        expected_completion_date TEXT,
        status TEXT DEFAULT 'In-progress',
        root_cause TEXT,
        resolution_steps TEXT,
        created_by TEXT REFERENCES users(id) NOT NULL,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      )
    `);

    console.log("infrastructure_issues table created successfully");

    console.log("Creating tasks table...");

    await db.execute(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY DEFAULT (
          hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
          substr(hex(randomblob(2)),2) || '-' ||
          substr('89ab',abs(random()) % 4 + 1, 1) ||
          substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
        ),
        title TEXT NOT NULL,
        description TEXT,
        assigned_users TEXT,
        status TEXT DEFAULT 'pending',
        notes TEXT,
        date TEXT NOT NULL,
        created_by TEXT REFERENCES users(id) NOT NULL,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP),
        updated_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      )
    `);

    console.log("tasks table created successfully");

    console.log("Creating infrastructure_issue_comments table...");

    await db.execute(`
      CREATE TABLE IF NOT EXISTS infrastructure_issue_comments (
        id TEXT PRIMARY KEY DEFAULT (
          hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
          substr(hex(randomblob(2)),2) || '-' ||
          substr('89ab',abs(random()) % 4 + 1, 1) ||
          substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6))
        ),
        issue_id TEXT REFERENCES infrastructure_issues(id) NOT NULL,
        comment TEXT NOT NULL,
        created_by TEXT REFERENCES users(id) NOT NULL,
        created_at TEXT DEFAULT (CURRENT_TIMESTAMP)
      )
    `);

    console.log("infrastructure_issue_comments table created successfully");

  } catch (error) {
    console.error("Error creating tables:", error);
    throw error;
  }
}

// Run migration if this file is executed directly
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

if (import.meta.url === `file://${process.argv[1]}`) {
  addInfrastructureAndTasksTables()
    .then(() => {
      console.log("Migration completed successfully");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Migration failed:", error);
      process.exit(1);
    });
}