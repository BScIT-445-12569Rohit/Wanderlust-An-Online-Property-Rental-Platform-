const User = require("../models/user.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");

module.exports.dashboard = async (req, res) => {
    const userCount = await User.countDocuments();
    const listingCount = await Listing.countDocuments();
    const reviewCount = await Review.countDocuments();
    res.render("admin/dashboard", { userCount, listingCount, reviewCount });
};

module.exports.users = async (req, res) => {
    const users = await User.find({});
    res.render("admin/users", { users });
};

module.exports.listings = async (req, res) => {
    const listings = await Listing.find({}).populate("owner");
    res.render("admin/listings", { listings });
};

module.exports.reviews = async (req, res) => {
    const reviews = await Review.find({}).populate("author");
    res.render("admin/reviews", { reviews });
};

module.exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    // Prevent admin from deleting themselves
    if (req.user._id.equals(id)) {
        req.flash("error", "You cannot delete your own account!");
        return res.redirect("/admin/users");
    }
    await User.findByIdAndDelete(id);
    req.flash("success", "User deleted successfully!");
    res.redirect("/admin/users");
};

module.exports.deleteListing = async (req, res) => {
    const { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing deleted successfully!");
    res.redirect("/admin/listings");
};

module.exports.deleteReview = async (req, res) => {
    const { id } = req.params;
    await Review.findByIdAndDelete(id);
    req.flash("success", "Review deleted successfully!");
    res.redirect("/admin/reviews");
};
