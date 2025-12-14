/**
 * Seed CDL Sample Data
 * 
 * This script populates the CDL tables with sample data for testing:
 * - 5 Themes
 * - 10 Cakes  
 * - 15 Decorations
 * - 3 Sample Coupons
 * - 2 Gallery items
 * 
 * Run this after migration to have test data ready!
 */

import { db } from './db';
import { cdlThemes, cdlCakes, cdlDecorations, cdlCoupons, cdlGallery } from '../shared/cdl-schema';
import crypto from 'crypto';

function generateId() {
  return crypto.randomBytes(16).toString('hex');
}

export async function seedCDLData() {
  console.log('🌱 Seeding CDL sample data...');

  try {
    // 1. Seed Themes
    console.log('1. Seeding themes...');
    const themes = [
      {
        name: 'Romantic Evening',
        description: 'Perfect for dates and romantic celebrations with red roses and candles',
        price: 500,
        imageUrl: '/uploads/cdl/themes/romantic.jpg'
      },
      {
        name: 'Birthday Bash',
        description: 'Colorful birthday decorations with balloons and banners',
        price: 400,
        imageUrl: '/uploads/cdl/themes/birthday.jpg'
      },
      {
        name: 'Anniversary Special',
        description: 'Elegant anniversary setup with flowers and golden accents',
        price: 600,
        imageUrl: '/uploads/cdl/themes/anniversary.jpg'
      },
      {
        name: 'Surprise Party',
        description: 'Exciting surprise party theme with confetti and streamers',
        price: 450,
        imageUrl: '/uploads/cdl/themes/surprise.jpg'
      },
      {
        name: 'Luxury VIP',
        description: 'Premium luxury setup with champagne and elegant decorations',
        price: 800,
        imageUrl: '/uploads/cdl/themes/luxury.jpg'
      }
    ];

    for (const theme of themes) {
      await db.insert(cdlThemes).values({
        name: theme.name,
        description: theme.description,
        price: theme.price,
        imageUrl: theme.imageUrl,
        isActive: true
      });
    }

    // 2. Seed Cakes
    console.log('2. Seeding cakes...');
    const cakes = [
      {
        name: 'Chocolate Truffle',
        description: 'Rich chocolate cake with truffle cream',
        price: 800,
        images: JSON.stringify(['/uploads/cdl/cakes/chocolate1.jpg', '/uploads/cdl/cakes/chocolate2.jpg'])
      },
      {
        name: 'Black Forest',
        description: 'Classic black forest with cherries',
        price: 900,
        images: JSON.stringify(['/uploads/cdl/cakes/blackforest1.jpg'])
      },
      {
        name: 'Butterscotch',
        description: 'Creamy butterscotch flavor',
        price: 750,
        images: JSON.stringify(['/uploads/cdl/cakes/butterscotch1.jpg'])
      },
      {
        name: 'Red Velvet',
        description: 'Smooth red velvet with cream cheese frosting',
        price: 950,
        images: JSON.stringify(['/uploads/cdl/cakes/redvelvet1.jpg', '/uploads/cdl/cakes/redvelvet2.jpg'])
      },
      {
        name: 'Vanilla Delight',
        description: 'Classic vanilla cake with fresh cream',
        price: 700,
        images: JSON.stringify(['/uploads/cdl/cakes/vanilla1.jpg'])
      },
      {
        name: 'Pineapple Cake',
        description: 'Fruity pineapple layers',
        price: 750,
        images: JSON.stringify(['/uploads/cdl/cakes/pineapple1.jpg'])
      },
      {
        name: 'Strawberry Shortcake',
        description: 'Fresh strawberries with whipped cream',
        price: 850,
        images: JSON.stringify(['/uploads/cdl/cakes/strawberry1.jpg'])
      },
      {
        name: 'Oreo Cheesecake',
        description: 'Oreo biscuit base with cheesecake topping',
        price: 1000,
        images: JSON.stringify(['/uploads/cdl/cakes/oreo1.jpg', '/uploads/cdl/cakes/oreo2.jpg'])
      },
      {
        name: 'Fruit Cake',
        description: 'Mixed fruit loaded cake',
        price: 800,
        images: JSON.stringify(['/uploads/cdl/cakes/fruit1.jpg'])
      },
      {
        name: 'Custom Photo Cake',
        description: 'Personalized photo printing on cake',
        price: 1200,
        images: JSON.stringify(['/uploads/cdl/cakes/photo1.jpg'])
      }
    ];

    for (const cake of cakes) {
      await db.insert(cdlCakes).values({
        name: cake.name,
        description: cake.description,
        price: cake.price,
        images: cake.images,
        isActive: true
      });
    }

    // 3. Seed Decorations
    console.log('3. Seeding decorations...');
    const decorations = [
      {
        name: 'Helium Balloons (50pcs)',
        category: 'balloons',
        description: 'Colorful helium balloons pack',
        price: 300,
        images: JSON.stringify(['/uploads/cdl/decorations/balloons1.jpg'])
      },
      {
        name: 'LED String Lights',
        category: 'lights',
        description: 'Warm white LED lights 10 meters',
        price: 500,
        images: JSON.stringify(['/uploads/cdl/decorations/led1.jpg'])
      },
      {
        name: 'Rose Bouquet',
        category: 'flowers',
        description: 'Fresh red roses bouquet',
        price: 400,
        images: JSON.stringify(['/uploads/cdl/decorations/roses1.jpg'])
      },
      {
        name: 'Photo Wall Banner',
        category: 'props',
        description: 'Customizable photo wall backdrop',
        price: 600,
        images: JSON.stringify(['/uploads/cdl/decorations/photowall1.jpg'])
      },
      {
        name: 'Confetti Cannons (2pcs)',
        category: 'props',
        description: 'Party confetti cannons',
        price: 200,
        images: JSON.stringify(['/uploads/cdl/decorations/confetti1.jpg'])
      },
      {
        name: 'Fairy Lights',
        category: 'lights',
        description: 'Decorative fairy lights',
        price: 350,
        images: JSON.stringify(['/uploads/cdl/decorations/fairy1.jpg'])
      },
      {
        name: 'Foil Number Balloons',
        category: 'balloons',
        description: 'Giant foil number balloons',
        price: 250,
        images: JSON.stringify(['/uploads/cdl/decorations/numbers1.jpg'])
      },
      {
        name: 'Flower Garland',
        category: 'flowers',
        description: 'Fresh flower garland decoration',
        price: 500,
        images: JSON.stringify(['/uploads/cdl/decorations/garland1.jpg'])
      },
      {
        name: 'Party Props Set',
        category: 'props',
        description: 'Photo booth props collection',
        price: 300,
        images: JSON.stringify(['/uploads/cdl/decorations/props1.jpg'])
      },
      {
        name: 'Disco Ball Light',
        category: 'lights',
        description: 'Rotating disco ball with LED',
        price: 700,
        images: JSON.stringify(['/uploads/cdl/decorations/disco1.jpg'])
      },
      {
        name: 'Heart Balloons (25pcs)',
        category: 'balloons',
        description: 'Red heart shaped balloons',
        price: 250,
        images: JSON.stringify(['/uploads/cdl/decorations/hearts1.jpg'])
      },
      {
        name: 'Candles Set',
        category: 'props',
        description: 'Scented candles arrangement',
        price: 200,
        images: JSON.stringify(['/uploads/cdl/decorations/candles1.jpg'])
      },
      {
        name: 'Neon Signs (Custom)',
        category: 'lights',
        description: 'Custom neon sign rental',
        price: 1500,
        images: JSON.stringify(['/uploads/cdl/decorations/neon1.jpg'])
      },
      {
        name: 'Flower Centerpieces',
        category: 'flowers',
        description: 'Table centerpiece arrangements',
        price: 600,
        images: JSON.stringify(['/uploads/cdl/decorations/centerpiece1.jpg'])
      },
      {
        name: 'Streamers & Banners',
        category: 'props',
        description: 'Colorful streamers and banners',
        price: 150,
        images: JSON.stringify(['/uploads/cdl/decorations/streamers1.jpg'])
      }
    ];

    for (const deco of decorations) {
      await db.insert(cdlDecorations).values({
        name: deco.name,
        category: deco.category,
        description: deco.description,
        price: deco.price,
        images: deco.images,
        isActive: true
      });
    }

    // 4. Seed Sample Coupons
    console.log('4. Seeding sample coupons...');
    const coupons = [
      {
        code: 'WELCOME100',
        discountType: 'fixed',
        discountValue: 100,
        minOrderAmount: 500,
        maxDiscount: null,
        validFrom: '2025-01-01',
        validUntil: '2025-12-31'
      },
      {
        code: 'BIRTHDAY20',
        discountType: 'percentage',
        discountValue: 20,
        minOrderAmount: 1000,
        maxDiscount: 500,
        validFrom: '2025-01-01',
        validUntil: '2025-12-31'
      },
      {
        code: 'FESTIVE50',
        discountType: 'fixed',
        discountValue: 50,
        minOrderAmount: 300,
        maxDiscount: null,
        validFrom: '2025-01-01',
        validUntil: '2025-12-31'
      }
    ];

    for (const coupon of coupons) {
      await db.insert(cdlCoupons).values({
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount,
        validFrom: coupon.validFrom,
        validUntil: coupon.validUntil,
        isActive: true
      });
    }

    // 5. Seed Sample Gallery Items
    console.log('5. Seeding gallery items...');
    const gallery = [
      {
        title: 'Romantic Setup Example',
        description: 'Beautiful romantic theatre decoration with roses and candles',
        images: JSON.stringify([
          '/uploads/cdl/gallery/romantic1.jpg',
          '/uploads/cdl/gallery/romantic2.jpg',
          '/uploads/cdl/gallery/romantic3.jpg'
        ]),
        tags: JSON.stringify(['romantic', 'roses', 'candles', 'date'])
      },
      {
        title: 'Birthday Party Setup',
        description: 'Colorful birthday celebration with balloons and cake',
        images: JSON.stringify([
          '/uploads/cdl/gallery/birthday1.jpg',
          '/uploads/cdl/gallery/birthday2.jpg'
        ]),
        tags: JSON.stringify(['birthday', 'party', 'balloons', 'celebration'])
      }
    ];

    for (const item of gallery) {
      await db.insert(cdlGallery).values({
        title: item.title,
        description: item.description,
        images: item.images,
        tags: item.tags,
        isFeatured: true
      });
    }

    console.log('');
    console.log('✅ CDL sample data seeded successfully!');
    console.log('');
    console.log('Summary:');
    console.log(`  - ${themes.length} themes created`);
    console.log(`  - ${cakes.length} cakes created`);
    console.log(`  - ${decorations.length} decorations created`);
    console.log(`  - ${coupons.length} coupons created`);
    console.log(`  - ${gallery.length} gallery items created`);
    console.log('');
    console.log('You can now test the CDL feature with this sample data!');

    return true;
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

// Run seeding if called directly
if (import.meta.url === `file://${process.argv[1]}` || import.meta.url.endsWith(process.argv[1])) {
  seedCDLData()
    .then(() => {
      console.log('Seed script finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed script failed:', err);
      process.exit(1);
    });
}
