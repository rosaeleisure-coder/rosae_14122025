import { config } from 'dotenv';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import * as cdlSchema from './shared/cdl-schema.js';

config();

async function testCDLQueries() {
  console.log('🧪 Testing CDL public queries...\n');

  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL is not set!');
    process.exit(1);
  }

  const client = postgres(process.env.DATABASE_URL);
  const db = drizzle(client, { schema: cdlSchema });

  try {
    console.log('Testing with Drizzle ORM...\n');

    // Test themes query
    console.log('1. Testing themes query (isActive = true)...');
    try {
      const themes = await db.query.cdlThemes.findMany({
        where: eq(cdlSchema.cdlThemes.isActive, true),
      });
      console.log(`   ✅ Found ${themes.length} active themes`);
      if (themes.length > 0) {
        console.log(`   Sample: ${themes[0].name}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }

    // Test cakes query
    console.log('\n2. Testing cakes query (isActive = true)...');
    try {
      const cakes = await db.query.cdlCakes.findMany({
        where: eq(cdlSchema.cdlCakes.isActive, true),
      });
      console.log(`   ✅ Found ${cakes.length} active cakes`);
      if (cakes.length > 0) {
        console.log(`   Sample: ${cakes[0].name}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }

    // Test decorations query
    console.log('\n3. Testing decorations query (isActive = true)...');
    try {
      const decorations = await db.query.cdlDecorations.findMany({
        where: eq(cdlSchema.cdlDecorations.isActive, true),
      });
      console.log(`   ✅ Found ${decorations.length} active decorations`);
      if (decorations.length > 0) {
        console.log(`   Sample: ${decorations[0].name}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }

    // Test raw SQL query to compare
    console.log('\n4. Testing raw SQL query for comparison...');
    const rawThemes = await client`
      SELECT * FROM cdl_themes WHERE is_active = true
    `;
    console.log(`   ✅ Raw SQL found ${rawThemes.length} themes`);

    const rawCakes = await client`
      SELECT * FROM cdl_cakes WHERE is_active = true
    `;
    console.log(`   ✅ Raw SQL found ${rawCakes.length} cakes`);

    const rawDecorations = await client`
      SELECT * FROM cdl_decorations WHERE is_active = true
    `;
    console.log(`   ✅ Raw SQL found ${rawDecorations.length} decorations`);

    // Check data types
    console.log('\n5. Checking is_active column data type...');
    const themeColumns = await client`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_themes' AND column_name = 'is_active'
    `;
    console.log(`   Theme is_active type: ${themeColumns[0]?.data_type || 'NOT FOUND'}`);

    const cakeColumns = await client`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_cakes' AND column_name = 'is_active'
    `;
    console.log(`   Cake is_active type: ${cakeColumns[0]?.data_type || 'NOT FOUND'}`);

    const decorationColumns = await client`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'cdl_decorations' AND column_name = 'is_active'
    `;
    console.log(`   Decoration is_active type: ${decorationColumns[0]?.data_type || 'NOT FOUND'}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
  }
}

testCDLQueries();
