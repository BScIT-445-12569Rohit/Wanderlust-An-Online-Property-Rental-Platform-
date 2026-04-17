const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const Review  = require('./review.js');

const listSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    description: String,
    image: {
     url: String,
     filename: String
    },
    
    price: Number,
    location: {
    type: String,
    validate: {
        validator: function(v) {
        return typeof v === 'string';
        },
        message: props => `${props.value} is not a string!`
        }
    },
    country: String,
    reviews:[{
        type:Schema.Types.ObjectId,
        ref:"Review"
    }],
    owner:{
        type:Schema.Types.ObjectId,
        ref:"User"
    }
});

 listSchema.post("findOneAndDelete",async(listing)=>{
    if(listing.reviews.lenght){
        await Review.deleteMany({_id:{$in: listing.reviews}});
    }
 });

const listing = mongoose.model("Listing", listSchema);
module.exports = listing;