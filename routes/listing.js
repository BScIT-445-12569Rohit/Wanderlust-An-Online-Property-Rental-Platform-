const express = require('express');
const router = express.Router({mergeParams:true});
const wrapAsync = require('../utils/wrapAsync.js');
const {isLoggedIn, isOwner,validateion} = require("../middleware.js");
const listingController = require("../controllers/listings.js")
const { storage } = require('../cloudConfig.js');
const multer = require('multer');
const upload = multer({storage})


router.get("/",wrapAsync(listingController.index));

router.post('/add',
    isLoggedIn,validateion,
    upload.single("list[image]"),
    wrapAsync(listingController.createListing),
);

router.get('/new',isLoggedIn,listingController.renderNewForm);

router.route("/:id")
    .get(wrapAsync(listingController.showListings))
    .put(isLoggedIn,isOwner, upload.single("list[image]"),
    validateion,wrapAsync(listingController.updateListing))
    .delete(isLoggedIn,isOwner,wrapAsync(listingController.destroyListing));

router.get('/:id/edit',isLoggedIn,isOwner,wrapAsync(listingController.renderEditForm));



module.exports = router;