const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isAdmin } = require("../middleware.js");
const reportController = require("../controllers/report.js");

// User reports
router.get("/my-report", isLoggedIn, wrapAsync(reportController.userReport));
router.get("/my-report/pdf", isLoggedIn, wrapAsync(reportController.userReportPdf));

// Admin reports
router.get("/admin/report", isAdmin, wrapAsync(reportController.adminReport));
router.get("/admin/report/pdf", isAdmin, wrapAsync(reportController.adminReportPdf));

module.exports = router;