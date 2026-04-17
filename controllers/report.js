const Booking = require("../models/booking.js");
const PDFDocument = require("pdfkit");

// USER: My bookings report
module.exports.userReport = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ checkIn: -1 });

  res.render("reports/userReport", { bookings });
};

// USER: Download PDF of own bookings
module.exports.userReportPdf = async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("listing")
    .sort({ checkIn: -1 });

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="my-booking-report.pdf"'
  );
  doc.pipe(res);

  // Title
  doc.fontSize(20).text("My Booking Report", { align: "center" });
  doc.moveDown();
  doc
    .fontSize(10)
    .text(`Generated on: ${new Date().toLocaleDateString("en-IN")}`, {
      align: "center",
    });
  doc
    .fontSize(10)
    .text(`User: ${req.user.username}`, { align: "center" });
  doc.moveDown(2);

  if (bookings.length === 0) {
    doc.fontSize(14).text("No bookings found.", { align: "center" });
  } else {
    // Table header
    const startX = 50;
    let y = doc.y;

    doc.fontSize(10).font("Helvetica-Bold");
    doc.text("Listing", startX, y, { width: 140 });
    doc.text("Check-In", startX + 140, y, { width: 80 });
    doc.text("Check-Out", startX + 220, y, { width: 80 });
    doc.text("Price", startX + 310, y, { width: 70 });
    doc.text("Status", startX + 390, y, { width: 100 });

    y += 20;
    doc
      .moveTo(startX, y)
      .lineTo(startX + 490, y)
      .stroke();
    y += 10;

    doc.font("Helvetica").fontSize(9);
    bookings.forEach((b) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      const title = b.listing ? b.listing.title : "Deleted Listing";
      const checkIn = new Date(b.checkIn).toLocaleDateString("en-IN");
      const checkOut = new Date(b.checkOut).toLocaleDateString("en-IN");

      doc.text(title.substring(0, 25), startX, y, { width: 140 });
      doc.text(checkIn, startX + 140, y, { width: 80 });
      doc.text(checkOut, startX + 220, y, { width: 80 });
      doc.text(`Rs ${b.totalPrice}`, startX + 310, y, { width: 70 });
      doc.text(b.paymentStatus, startX + 390, y, { width: 100 });
      y += 20;
    });
  }

  doc.end();
};

// ADMIN: All bookings report
module.exports.adminReport = async (req, res) => {
  const { from, to } = req.query;
  let filter = {};

  if (from && to) {
    filter.checkIn = {
      $gte: new Date(from),
      $lte: new Date(to),
    };
  } else if (from) {
    filter.checkIn = { $gte: new Date(from) };
  } else if (to) {
    filter.checkIn = { $lte: new Date(to) };
  }

  const bookings = await Booking.find(filter)
    .populate("user")
    .populate("listing")
    .sort({ checkIn: -1 });

  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === "completed")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  res.render("reports/adminReport", {
    bookings,
    totalRevenue,
    totalBookings: bookings.length,
    from: from || "",
    to: to || "",
  });
};

// ADMIN: Download PDF
module.exports.adminReportPdf = async (req, res) => {
  const { from, to } = req.query;
  let filter = {};

  if (from && to) {
    filter.checkIn = { $gte: new Date(from), $lte: new Date(to) };
  } else if (from) {
    filter.checkIn = { $gte: new Date(from) };
  } else if (to) {
    filter.checkIn = { $lte: new Date(to) };
  }

  const bookings = await Booking.find(filter)
    .populate("user")
    .populate("listing")
    .sort({ checkIn: -1 });

  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === "completed")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="admin-booking-report.pdf"'
  );
  doc.pipe(res);

  // Title
  doc.fontSize(22).text("Admin Booking Report", { align: "center" });
  doc.moveDown();
  doc
    .fontSize(10)
    .text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, {
      align: "center",
    });
  if (from || to) {
    doc.text(`Filter: ${from || "start"} to ${to || "now"}`, {
      align: "center",
    });
  }
  doc.moveDown();

  // Summary
  doc.fontSize(12).font("Helvetica-Bold");
  doc.text(`Total Bookings: ${bookings.length}`);
  doc.text(`Total Revenue (completed): Rs ${totalRevenue}`);
  doc.moveDown(2);

  if (bookings.length === 0) {
    doc.fontSize(14).text("No bookings found.", { align: "center" });
  } else {
    const startX = 40;
    let y = doc.y;

    doc.fontSize(8).font("Helvetica-Bold");
    doc.text("User", startX, y, { width: 80 });
    doc.text("Listing", startX + 80, y, { width: 120 });
    doc.text("Check-In", startX + 200, y, { width: 70 });
    doc.text("Check-Out", startX + 270, y, { width: 70 });
    doc.text("Price", startX + 340, y, { width: 60 });
    doc.text("Status", startX + 400, y, { width: 80 });

    y += 15;
    doc.moveTo(startX, y).lineTo(startX + 480, y).stroke();
    y += 8;

    doc.font("Helvetica").fontSize(8);
    bookings.forEach((b) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      const username = b.user ? b.user.username : "Deleted User";
      const title = b.listing ? b.listing.title : "Deleted Listing";
      const checkIn = new Date(b.checkIn).toLocaleDateString("en-IN");
      const checkOut = new Date(b.checkOut).toLocaleDateString("en-IN");

      doc.text(username.substring(0, 15), startX, y, { width: 80 });
      doc.text(title.substring(0, 22), startX + 80, y, { width: 120 });
      doc.text(checkIn, startX + 200, y, { width: 70 });
      doc.text(checkOut, startX + 270, y, { width: 70 });
      doc.text(`Rs ${b.totalPrice}`, startX + 340, y, { width: 60 });
      doc.text(b.paymentStatus, startX + 400, y, { width: 80 });
      y += 18;
    });
  }

  doc.end();
};