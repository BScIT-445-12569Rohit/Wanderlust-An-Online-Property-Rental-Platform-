const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isAdmin } = require("../middleware.js");
const adminController = require("../controllers/admin.js");

// All admin routes are protected
router.use(isAdmin);

router.get("/dashboard", wrapAsync(adminController.dashboard));
router.get("/users", wrapAsync(adminController.users));
router.get("/listings", wrapAsync(adminController.listings));
router.get("/reviews", wrapAsync(adminController.reviews));

router.delete("/user/:id", wrapAsync(adminController.deleteUser));
router.delete("/listing/:id", wrapAsync(adminController.deleteListing));
router.delete("/review/:id", wrapAsync(adminController.deleteReview));

module.exports = router;
