if(process.env.NODE_ENV!="production"){
    require('dotenv').config()
}

const express = require('express');
const app  = express();
const mongoose = require('mongoose');
const path =  require('path');
const mehtooverride = require('method-override');
const ejsMate  = require('ejs-mate');
const ExpressError = require('./utils/ExpressError.js');
const session = require("express-session");
const MongoStore = require('connect-mongo');
const flash = require("connect-flash");
const passport = require('passport');
const LocalStrategy = require('passport-local');
const User = require('./models/user.js');


const listingRouter = require('./routes/listing.js');
const reviewRouter = require('./routes/review.js');
const userRouter = require('./routes/user.js');
const adminRouter = require('./routes/admin.js');
const bookingRouter = require('./routes/booking.js');
const reportRouter = require('./routes/report.js');


app.set("view engine",'ejs');
app.set("views",path.join(__dirname,"views"))
app.use(express.urlencoded({extended:true}));
app.use(mehtooverride('_method'));
app.engine('ejs',ejsMate);
app.use(express.static(path.join(__dirname,"/public")));
app.use(express.json());

const dbURl = process.env.ATLAS_DB || 'mongodb://127.0.0.1:27017/wanderlust' ;



const store =  MongoStore.create({
    mongoUrl: dbURl,
    crypto:{
        secret:process.env.SECRET
    },
    touchAfter:24*3600
});
store.on('err',()=>{
    console.log("Error in mongo session sotore", err);
})

const sessionOption = {
    store:store,
    secret:process.env.SECRET,
    resave:false,
    saveUninitialized:true,
    Cookie:{
        expires: Date.now()+7*24*60*60*1000,
        maxAge:7*24*60*60*1000,
        httpOnly:true,
    }
};

async function main(){
    await mongoose.connect(dbURl);
}

main().then(()=>console.log('connected with mongo'))
      .catch((err)=>console.log(err));


app.use(session(sessionOption));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req,res,next)=>{
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.curruser = req.user;
    next();
}); 


app.post("/aichat", async (req, res) => {

  try {
    const userMsg = req.body.message.trim();
    if (!userMsg) {
      return res.json({ reply: "Please enter a message." });
    }
    
    // 👉 session init
    if (!req.session.messages) {
      req.session.messages = [
        { role: "system", content: process.env.PROMPT }
      ];
    }
  
    req.session.messages.push({
      role: "user",
      content: userMsg
    });

    const response = await fetch(process.env.OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Luma Chatbot"
      },
      body: JSON.stringify({
        model: process.env.MODEL_NAME,
        messages: req.session.messages
      })
    });

    const data = await response.json();

    //  AI reply extract
    const reply = data.choices[0].message.content;

    //  save AI reply
    req.session.messages.push({
      role: "assistant",
      content: reply
    });

    //  send to frontend
    res.json({ reply });

  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "Error getting AI response" });
  }
});

app.get("/aichat/history", (req, res) => {
  const messages = req.session.messages || [];
  const filtered = messages.filter(m => m.role !== "system");
  res.json({ messages: filtered });
});

app.use("/",userRouter);
app.use("/admin", adminRouter);
app.use("/", bookingRouter);
app.use("/listings",listingRouter);
app.use("/listings/:id/reviews",reviewRouter);
app.use("/", reportRouter);

app.all(/.*/, (req, res,next) => {
  next(new ExpressError(404,"page not found"));
});

app.use((err,req,res,next)=>{
    let {status=500,message = "something went wrong"} = err;
    res.status(status).render("listings/Error.ejs",{message});
})
app.listen(8080,()=>{
    console.log("I am on!");
})
