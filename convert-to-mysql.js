import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Convert PostgreSQL schema to MySQL schema
function convertPgToMySQL(content) {
    return content
        // Change imports
        .replace(/from "drizzle-orm\/pg-core"/g, 'from "drizzle-orm/mysql-core"')
        // Change table function
        .replace(/pgTable/g, 'mysqlTable')
        // Change types
        .replace(/doublePrecision/g, 'double')
        // timestamp is the same in MySQL
        // boolean is the same in MySQL
        // Change import reference in cdl-schema
        .replace(/from "\.\/schema-pg"/g, 'from "./schema"')
        .replace(/from "@shared\/schema-pg"/g, 'from "@shared/schema"');
}

// Convert schema-pg.ts to schema.ts
const schemaPgPath = path.join(__dirname, 'shared', 'schema-pg.ts');
const schemaPath = path.join(__dirname, 'shared', 'schema.ts');

const schemaPgContent = fs.readFileSync(schemaPgPath, 'utf8');
const schemaContent = convertPgToMySQL(schemaPgContent);
fs.writeFileSync(schemaPath, schemaContent, 'utf8');

console.log('✅ Created shared/schema.ts (MySQL)');

// Convert cdl-schema-pg.ts to cdl-schema.ts
const cdlSchemaPgPath = path.join(__dirname, 'shared', 'cdl-schema-pg.ts');
const cdlSchemaPath = path.join(__dirname, 'shared', 'cdl-schema.ts');

const cdlSchemaPgContent = fs.readFileSync(cdlSchemaPgPath, 'utf8');
const cdlSchemaContent = convertPgToMySQL(cdlSchemaPgContent);
fs.writeFileSync(cdlSchemaPath, cdlSchemaContent, 'utf8');

console.log('✅ Created shared/cdl-schema.ts (MySQL)');

// Delete old PostgreSQL schema files
fs.unlinkSync(schemaPgPath);
fs.unlinkSync(cdlSchemaPgPath);

console.log('✅ Deleted PostgreSQL schema files');
console.log('✅ Schema conversion complete!');
