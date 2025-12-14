
import { storage } from "./storage";

async function testLock() {
    console.log("Starting lock test...");

    // 1. Create a dummy booking
    const booking = await storage.createBooking({
        theatreName: "Test Theatre",
        timeSlot: "10:00 AM",
        guests: 2,
        customerName: "Test User",
        bookingDate: "2023-12-01",
        totalAmount: 200,
        cashAmount: 200,
        upiAmount: 0,
        snacksAmount: 0,
        snacksCash: 0,
        snacksUpi: 0,
        isEighteenPlus: true,
        visited: false,
        repeatCount: 0,
        createdBy: "admin-001" // Assuming this user exists or foreign key checks are loose/handled
    } as any);

    console.log(`Created booking ${booking.id}. isLocked: ${booking.isLocked}`);

    if (booking.isLocked) {
        console.error("Booking should not be locked initially!");
    }

    // 2. Update with isLocked: true
    console.log("Updating booking with isLocked: true...");
    const updated = await storage.updateBooking(booking.id, {
        isLocked: true,
        customerName: "Test User Updated"
    });

    console.log(`Updated booking. isLocked: ${updated?.isLocked}`);

    // 3. Verify from DB
    const refetched = await storage.getBookingById(booking.id);
    console.log(`Refetched booking. isLocked: ${refetched?.isLocked}`);

    if (refetched?.isLocked === true || refetched?.isLocked === 1) {
        console.log("SUCCESS: Booking is locked.");
    } else {
        console.error("FAILURE: Booking is NOT locked.");
    }

    // Cleanup
    await storage.deleteBooking(booking.id);
    console.log("Cleaned up.");
    process.exit(0);
}

testLock().catch(console.error);
