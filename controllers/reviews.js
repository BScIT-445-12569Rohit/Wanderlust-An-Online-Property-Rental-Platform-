const Review = require('../models/review.js');
const listing = require('../models/listing.js');

module.exports.createReview = async(req,res)=>{
    let list = await listing.findById(req.params.id);
    let newreview = new Review(req.body.review);
    newreview.author = req.user._id;
    list.reviews.push(newreview);
    await newreview.save();
    await list.save();
    req.flash("success","new Review added!");
    res.redirect(`/listings/${list._id}`)
}

module.exports.deleteReview = async(req,res)=>{
        let {id,rid} = req.params;
        await listing.findByIdAndUpdate(id,{$pull:{reviews:rid}});
        await Review.findByIdAndDelete(rid);
        req.flash("success","Review deleted");
        res.redirect(`/listings/${id}`);
}