import pg from 'pg';
import { config } from 'dotenv';
import { nanoid } from 'nanoid';

config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Sample CDL data to populate
const sampleThemes = [
  {
    name: 'Romantic Rose',
    description: 'Beautiful romantic theme with rose decorations and soft lighting',
    price: 2500,
    imageUrl: '/images/themes/romantic-rose.jpg',
    isActive: true
  },
  {
    name: 'Bollywood Glam',
    description: 'Bollywood-inspired theme with vibrant colors and glamorous setup',
    price: 3000,
    imageUrl: '/images/themes/bollywood-glam.jpg',
    isActive: true
  },
  {
    name: 'Vintage Classic',
    description: 'Classic vintage theme with elegant decorations',
    price: 2000,
    imageUrl: '/images/themes/vintage-classic.jpg',
    isActive: true
  },
  {
    name: 'Modern Minimal',
    description: 'Clean, modern theme with minimalist decorations',
    price: 1800,
    imageUrl: '/images/themes/modern-minimal.jpg',
    isActive: true
  },
  {
    name: 'Royal Palace',
    description: 'Luxurious royal theme with golden accents and rich fabrics',
    price: 4000,
    imageUrl: '/images/themes/royal-palace.jpg',
    isActive: true
  }
];

const sampleCakes = [
  {
    name: 'Chocolate Truffle Cake',
    description: 'Rich chocolate cake with truffle frosting',
    price: 800,
    category: 'chocolate',
    imageUrl: '/images/cakes/chocolate-truffle.jpg',
    isActive: true
  },
  {
    name: 'Vanilla Strawberry Cake',
    description: 'Fresh vanilla cake with strawberry cream',
    price: 750,
    category: 'vanilla',
    imageUrl: '/images/cakes/vanilla-strawberry.jpg',
    isActive: true
  },
  {
    name: 'Red Velvet Cake',
    description: 'Classic red velvet with cream cheese frosting',
    price: 900,
    category: 'red-velvet',
    imageUrl: '/images/cakes/red-velvet.jpg',
    isActive: true
  },
  {
    name: 'Black Forest Cake',
    description: 'Chocolate cake with cherries and whipped cream',
    price: 1000,
    category: 'chocolate',
    imageUrl: '/images/cakes/black-forest.jpg',
    isActive: true
  },
  {
    name: 'Butterscotch Cake',
    description: 'Butterscotch flavored cake with caramel frosting',
    price: 700,
    category: 'butterscotch',
    imageUrl: '/images/cakes/butterscotch.jpg',
    isActive: true
  },
  {
    name: 'Fresh Fruit Cake',
    description: 'Light sponge cake topped with fresh seasonal fruits',
    price: 850,
    category: 'fruit',
    imageUrl: '/images/cakes/fresh-fruit.jpg',
    isActive: true
  }
];

const sampleDecorations = [
  {
    name: 'Heart-shaped Balloons (Set of 20)',
    description: 'Red and pink heart-shaped balloons perfect for romantic setup',
    price: 300,
    imageUrl: '/images/decorations/heart-balloons.jpg',
    isActive: true
  },
  {
    name: 'LED String Lights',
    description: 'Warm white LED string lights for ambient lighting',
    price: 500,
    imageUrl: '/images/decorations/led-lights.jpg',
    isActive: true
  },
  {
    name: 'Rose Petals Scatter',
    description: 'Fresh rose petals scattered around the room',
    price: 400,
    imageUrl: '/images/decorations/rose-petals.jpg',
    isActive: true
  },
  {
    name: 'Candle Setup',
    description: 'Romantic candle arrangement with scented candles',
    price: 600,
    imageUrl: '/images/decorations/candles.jpg',
    isActive: true
  },
  {
    name: 'Photo Booth Props',
    description: 'Fun photo booth props for memorable pictures',
    price: 250,
    imageUrl: '/images/decorations/photo-props.jpg',
    isActive: true
  },
  {
    name: 'Flower Arrangements',
    description: 'Beautiful fresh flower arrangements',
    price: 800,
    imageUrl: '/images/decorations/flowers.jpg',
    isActive: true
  },
  {
    name: 'Banner & Signs',
    description: 'Customizable banners and romantic signs',
    price: 350,
    imageUrl: '/images/decorations/banners.jpg',
    isActive: true
  }
];

async function populateCDLItems() {
  const client = await pool.connect();

  try {
    console.log('🔍 Checking CDL items in database...\n');

    // Check current counts
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM cdl_themes) as themes,
        (SELECT COUNT(*) FROM cdl_cakes) as cakes,
        (SELECT COUNT(*) FROM cdl_decorations) as decorations
    `);

    const current = counts.rows[0];
    console.log('Current counts:');
    console.log(`- Themes: ${current.themes}`);
    console.log(`- Cakes: ${current.cakes}`);
    console.log(`- Decorations: ${current.decorations}`);

    // Populate themes if needed
    if (current.themes === '0') {
      console.log('\n🎨 Adding sample themes...');
      for (const theme of sampleThemes) {
        await client.query(`
          INSERT INTO cdl_themes (id, name, description, price, image_url, is_active, selection_count, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [
          nanoid(),
          theme.name,
          theme.description,
          theme.price,
          theme.imageUrl,
          theme.isActive ? 1 : 0,
          0
        ]);
        console.log(`  ✓ Added theme: ${theme.name}`);
      }
    } else {
      console.log('\n✓ Themes already exist, skipping...');
    }

    // Populate cakes if needed
    if (current.cakes === '0') {
      console.log('\n🍰 Adding sample cakes...');
      for (const cake of sampleCakes) {
        await client.query(`
          INSERT INTO cdl_cakes (id, name, description, price, category, image_url, is_active, selection_count, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [
          nanoid(),
          cake.name,
          cake.description,
          cake.price,
          cake.category,
          cake.imageUrl,
          cake.isActive ? 1 : 0,
          0
        ]);
        console.log(`  ✓ Added cake: ${cake.name}`);
      }
    } else {
      console.log('\n✓ Cakes already exist, skipping...');
    }

    // Populate decorations if needed
    if (current.decorations === '0') {
      console.log('\n🎈 Adding sample decorations...');
      for (const decoration of sampleDecorations) {
        await client.query(`
          INSERT INTO cdl_decorations (id, name, description, price, image_url, is_active, selection_count, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `, [
          nanoid(),
          decoration.name,
          decoration.description,
          decoration.price,
          decoration.imageUrl,
          decoration.isActive ? 1 : 0,
          0
        ]);
        console.log(`  ✓ Added decoration: ${decoration.name}`);
      }
    } else {
      console.log('\n✓ Decorations already exist, skipping...');
    }

    // Final count check
    console.log('\n📊 Final counts:');
    const finalCounts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM cdl_themes) as themes,
        (SELECT COUNT(*) FROM cdl_cakes) as cakes,
        (SELECT COUNT(*) FROM cdl_decorations) as decorations
    `);

    const final = finalCounts.rows[0];
    console.log(`- Themes: ${final.themes}`);
    console.log(`- Cakes: ${final.cakes}`);
    console.log(`- Decorations: ${final.decorations}`);

    // Create a test booking and CDL link for testing
    console.log('\n🧪 Creating test booking and CDL link...');

    // Check if test booking exists
    const existingBooking = await client.query(`
      SELECT id FROM bookings WHERE customer_name = 'Test Customer CDL' LIMIT 1
    `);

    let bookingId;
    if (existingBooking.rows.length > 0) {
      bookingId = existingBooking.rows[0].id;
      console.log(`  ✓ Using existing test booking: ${bookingId}`);
    } else {
      // Create test booking
      bookingId = nanoid();
      await client.query(`
        INSERT INTO bookings (
          id, theatre_name, time_slot, guests, customer_name, phone_number,
          age, total_amount, booking_date, created_by, created_at, updated_at
        ) VALUES (
          $1, 'Theatre 1', '7:00 PM', 2, 'Test Customer CDL', '9876543210',
          25, 1500, '2024-12-01', 'admin-001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `, [bookingId]);
      console.log(`  ✓ Created test booking: ${bookingId}`);
    }

    // Check if CDL link exists for this booking
    const existingCDL = await client.query(`
      SELECT id, token FROM cdl_links WHERE booking_id = $1 LIMIT 1
    `, [bookingId]);

    if (existingCDL.rows.length > 0) {
      console.log(`  ✓ CDL link already exists: ${existingCDL.rows[0].token}`);
      console.log(`  🔗 Test CDL URL: http://localhost:5000/cdl/${existingCDL.rows[0].token}`);
    } else {
      // Create test CDL link
      const cdlLinkId = nanoid();
      const token = nanoid();
      await client.query(`
        INSERT INTO cdl_links (
          id, token, booking_id, total_points, theme_points, cake_points,
          decoration_points, status, created_at, updated_at
        ) VALUES (
          $1, $2, $3, 3000, 1500, 1000, 500, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `, [cdlLinkId, token, bookingId]);

      // Update booking with CDL link
      await client.query(`
        UPDATE bookings SET cdl_link_id = $1 WHERE id = $2
      `, [cdlLinkId, bookingId]);

      console.log(`  ✓ Created test CDL link: ${token}`);
      console.log(`  🔗 Test CDL URL: http://localhost:5000/cdl/${token}`);
    }

    console.log('\n🎉 CDL items population completed successfully!');
    console.log('\nℹ️  You can now:');
    console.log('1. Visit the test CDL URL above to test customer selections');
    console.log('2. Check the Customer Orders page to see submitted orders');
    console.log('3. Create more CDL links from bookings in the admin panel');

  } catch (error) {
    console.error('❌ Error populating CDL items:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Install nanoid if not present
try {
  await import('nanoid');
} catch (error) {
  console.log('📦 Installing nanoid...');
  const { execSync } = await import('child_process');
  execSync('npm install nanoid', { stdio: 'inherit' });
  console.log('✅ nanoid installed successfully');
}

// Run the population script
populateCDLItems()
  .then(() => {
    console.log('\n✅ Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
