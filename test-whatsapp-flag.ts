/**
 * Test script to verify WHATSAPP_ENABLED flag functionality
 * Run with: npx tsx test-whatsapp-flag.ts
 */

console.log('\n🧪 Testing WHATSAPP_ENABLED Flag\n');
console.log('='.repeat(50));

// Check current value
const whatsappEnabled = process.env.WHATSAPP_ENABLED;
const isEnabled = whatsappEnabled !== 'false';

console.log('\n📋 Current Configuration:');
console.log(`   WHATSAPP_ENABLED=${whatsappEnabled || 'not set'}`);
console.log(`   Interpreted as: ${isEnabled ? '✅ ENABLED' : '❌ DISABLED'}`);

console.log('\n📝 How it works:');
console.log('   • WHATSAPP_ENABLED=true  → Messages SENT ✅');
console.log('   • WHATSAPP_ENABLED=false → Messages BLOCKED ❌');
console.log('   • WHATSAPP_ENABLED not set → Messages SENT ✅ (default)');

console.log('\n📡 Affected Services:');
console.log('   1. Booking Confirmations (whatsapp-service.ts)');
console.log('   2. Confirmation Webhooks (confirmation-service.ts)');
console.log('   3. Reminders - Day Before (reminder-service.ts)');
console.log('   4. Reminders - 1 Hour Before (reminder-service.ts)');
console.log('   5. Reminders - 30 Minutes Before (reminder-service.ts)');
console.log('   6. Cancellation Notifications (turbodev-webhook-service.ts)');
console.log('   7. Daily Revenue Reports (jobs/daily-revenue-report.ts)');

console.log('\n⚙️  To Change Setting:');
console.log('   1. Edit .env file');
console.log('   2. Set WHATSAPP_ENABLED=false (to disable)');
console.log('   3. Set WHATSAPP_ENABLED=true (to enable)');
console.log('   4. Restart your server');

console.log('\n' + '='.repeat(50));
console.log(`\n${isEnabled ? '✅ WhatsApp messages are ENABLED' : '❌ WhatsApp messages are DISABLED'}\n`);
