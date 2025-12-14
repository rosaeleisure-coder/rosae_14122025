import fs from 'fs';

const filePath = 'shared/schema.ts';
let content = fs.readFileSync(filePath, 'utf8');

// Replace HTML entities with actual characters
content = content.replace(/&lt;/g, '<');
content = content.replace(/&gt;/g, '>');
content = content.replace(/&amp;/g, '&');

fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed HTML entities in schema.ts');
