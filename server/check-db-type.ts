
import "dotenv/config";

if (process.env.DATABASE_URL) {
    console.log("ACTIVE_DB_TYPE: PostgreSQL");
    console.log("DATABASE_URL is set.");
} else {
    console.log("ACTIVE_DB_TYPE: SQLite");
    console.log("DATABASE_URL is NOT set.");
}
