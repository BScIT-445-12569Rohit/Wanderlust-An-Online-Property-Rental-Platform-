const mongoose = require('mongoose');
const initData = require('./data.js');
const listing = require('../models/listing.js');


main().then(()=>console.log('connection successfull'))
      .catch((err)=>console.log(err));

async function main() {
    await mongoose.connect('mongodb+srv://rohityt62018:HR2OvBtVTc8LegAA@cluster0.zymau4k.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0');
}

const initDB = async()=>{
    await listing.deleteMany({});
    initData.data = initData.data.map((obj)=> ({...obj,owner:'69d90bc93aabf8684918c24c'}));
    await listing.insertMany(initData.data);
    console.log("data was initilized");
}

initDB();