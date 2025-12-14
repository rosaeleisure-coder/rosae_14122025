import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "@shared/schema";
import * as cdlSchema from "../shared/cdl-schema";

// MySQL-only database connection
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is required. Please set it in your .env file.\n" +
    "Format: mysql://username:password@host:3306/database_name\n" +
    "For local development, use Docker: docker run -d -p 3306:3306 -e MYSQL_ROOT_PASSWORD=password -e MYSQL_DATABASE=rosae mysql:8"
  );
}

console.log("Connecting to MySQL database...");

// Create MySQL connection pool
const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Create Drizzle instance
export const db = drizzle(connection, {
  schema: { ...schema, ...cdlSchema },
  mode: "default"
});

console.log(
  "✅ Connected to MySQL database:",
  process.env.DATABASE_URL.replace(/:[^:@]*@/, ":***@")
);

// Export connection for raw queries if needed
export { connection };
