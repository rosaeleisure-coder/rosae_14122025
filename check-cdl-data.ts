import { db } from './server/db';
import { cdlThemes, cdlCakes, cdlDecorations, cdlLinks } from './shared/cdl-schema';

async function checkData() {
  const themes = await db.select().from(cdlThemes);
  const cakes = await db.select().from(cdlCakes);
  const decorations = await db.select().from(cdlDecorations);
  const links = await db.select().from(cdlLinks);

  console.log(`Themes: ${themes.length}`);
  console.log(`Cakes: ${cakes.length}`);
  console.log(`Decorations: ${decorations.length}`);
  console.log(`Links: ${links.length}`);

  if (links.length > 0) {
    console.log('Sample link:', links[0]);
  }
}

checkData().catch(console.error);