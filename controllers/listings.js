const listing = require("../models/listing.js");

module.exports.index = async (req, res) => {
    const { location, minPrice, maxPrice, sort } = req.query;
    let query = {};

    // Location filter - case-insensitive partial match
    if (location && location.trim() !== "") {
        query.location = { $regex: location.trim(), $options: "i" };
    }

    // Price range filter
    if (minPrice || maxPrice) {
        query.price = {};
        if (minPrice && !isNaN(minPrice)) {
            query.price.$gte = Number(minPrice);
        }
        if (maxPrice && !isNaN(maxPrice)) {
            query.price.$lte = Number(maxPrice);
        }
        // If empty object (both invalid), remove
        if (Object.keys(query.price).length === 0) delete query.price;
    }

    // Sorting
    let sortOption = {};
    if (sort === "price_asc") {
        sortOption.price = 1;
    } else if (sort === "price_desc") {
        sortOption.price = -1;
    }

    let allisting = await listing.find(query).sort(sortOption);

    res.render("listings/index.ejs", {
        allisting,
        searchQuery: { location: location || "", minPrice: minPrice || "", maxPrice: maxPrice || "", sort: sort || "" },
    });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListings = async (req, res) => {
    let { id } = req.params;
    let list = await listing
        .findById(id)
        .populate({ path: "reviews", populate: { path: "author" } })
        .populate("owner");

    if (!list) {
        req.flash("error", "Content does not exist!");
        res.redirect("/listings");
    } else {
        res.render("listings/show.ejs", { list });
    }
};

module.exports.createListing = async (req, res, next) => {
    let url = req.file.path;
    let filename = req.file.filename;
    const newdata = new listing(req.body.list);
    newdata.owner = req.user._id;
    newdata.image = { url, filename };
    await newdata.save();
    req.flash("success", "new listing added!");
    res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    let list = await listing.findById(id);
    if (!list) {
        req.flash("error", "Content does not exist!");
        res.redirect("/listings");
    }
    let orignalImage = list.image.url;
    orignalImage = orignalImage.replace("/upload", "/upload/h_300,w_250");
    res.render(`listings/edit.ejs`, { list, orignalImage });
};

module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let list = await listing.findByIdAndUpdate(id, { ...req.body.list });
    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        list.image = { url, filename };
        await list.save();
    }
    req.flash("success", "listing updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    await listing.findByIdAndDelete(id);
    req.flash("success", "deleted succesfully!");
    res.redirect("/listings");
};
