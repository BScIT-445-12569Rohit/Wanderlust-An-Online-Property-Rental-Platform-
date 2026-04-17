const express = require("express");
const router = express.Router();
const bookingController = require("../controllers/bookings");
const { isLoggedIn } = require("../middleware");

// Create Razorpay order
router.post("/create-order/:listingId", isLoggedIn, bookingController.createOrder);

// Verify payment & save booking
router.post("/verify-payment", isLoggedIn, bookingController.verifyPayment);

// View booking history
router.get("/bookings", isLoggedIn, bookingController.getUserBookings);

// Booking success page
router.get("/bookings/success/:id", isLoggedIn, bookingController.bookingSuccess);

module.exports = router;