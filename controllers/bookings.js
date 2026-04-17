const Razorpay = require("razorpay");
const crypto = require("crypto");
const Listing = require("../models/listing");
const Booking = require("../models/booking");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// POST /create-order/:listingId
module.exports.createOrder = async (req, res) => {
  try {
    const { listingId } = req.params;
    const { checkIn, checkOut } = req.body;

    // Validate dates
    if (!checkIn || !checkOut) {
      req.flash("error", "Please select both check-in and check-out dates.");
      return res.redirect(`/listings/${listingId}`);
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInDate < today) {
      req.flash("error", "Check-in date cannot be in the past.");
      return res.redirect(`/listings/${listingId}`);
    }

    if (checkOutDate <= checkInDate) {
      req.flash("error", "Check-out date must be after check-in date.");
      return res.redirect(`/listings/${listingId}`);
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }

    const totalDays = Math.ceil(
      (checkOutDate - checkInDate) / (1000 * 60 * 60 * 24)
    );
    const totalPrice = totalDays * listing.price;

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: totalPrice * 100, // amount in paise
      currency: "INR",
      receipt: `booking_${Date.now()}`,
    });

    // Send order details as JSON
    res.json({
      success: true,
      order,
      totalPrice,
      totalDays,
      key_id: process.env.RAZORPAY_KEY_ID,
      listing: {
        title: listing.title,
        _id: listing._id,
      },
      checkIn,
      checkOut,
    });
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({ success: false, message: "Failed to create order." });
  }
};

// POST /verify-payment
module.exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      listingId,
      checkIn,
      checkOut,
      totalPrice,
    } = req.body;

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      req.flash("error", "Payment verification failed. Please try again.");
      return res.redirect(`/listings/${listingId}`);
    }

    // ONLY save booking after successful verification
    const booking = new Booking({
      user: req.user._id,
      listing: listingId,
      checkIn: new Date(checkIn),
      checkOut: new Date(checkOut),
      totalPrice,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      status: "confirmed",
    });

    await booking.save();

    req.flash("success", "Booking confirmed! Payment successful.");
    res.redirect(`/bookings/success/${booking._id}`);
  } catch (err) {
    console.error("Verify payment error:", err);
    req.flash("error", "Something went wrong. Please contact support.");
    res.redirect("/listings");
  }
};

// GET /bookings
module.exports.getUserBookings = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ createdAt: -1 });

  res.render("bookings/index", { bookings });
};

// GET /bookings/success/:id
module.exports.bookingSuccess = async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("listing");

  if (!booking || !booking.user.equals(req.user._id)) {
    req.flash("error", "Booking not found.");
    return res.redirect("/bookings");
  }

  res.render("bookings/success", { booking });
};