const express = require('express');
const wrapAsync = require('../utils/wrapAsync.js');
const router = express.Router({mergeParams:true});
const { isLoggedIn, isReviewAuthor,validateionReview } = require("../middleware.js");
const reviewController = require("../controllers/reviews.js")


router.post("/",isLoggedIn,validateionReview,wrapAsync(reviewController.createReview));

router.delete("/:rid",isLoggedIn,isReviewAuthor,wrapAsync(reviewController.deleteReview));

module.exports = router;