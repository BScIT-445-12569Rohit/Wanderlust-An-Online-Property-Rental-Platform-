const User = require("../models/user.js");
const { generateOtp, hashOtp, verifyOtp } = require("../utils/otp.js");
const { sendOtpEmail } = require("../utils/sendEmail.js");

// ======== SIGNUP ========
module.exports.renderSignup = (req, res) => {
  res.render("users/signup.ejs");
};

module.exports.signup = async (req, res, next) => {
  try {
    let { username, password, email } = req.body;
    const newUser = new User({ email, username });
    const registerUser = await User.register(newUser, password);

    // Generate OTP
    const otp = generateOtp();
    registerUser.otp = hashOtp(otp);
    registerUser.otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 min
    await registerUser.save();

    // Send OTP email
    await sendOtpEmail(email, otp, "Verify your Wanderlust account");

    // Store userId in session for verification
    req.session.pendingVerification = registerUser._id;
    req.flash("success", "OTP sent to your email. Please verify.");
    res.redirect("/verify-email");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/signup");
  }
};

// ======== EMAIL VERIFICATION ========
module.exports.renderVerifyEmail = (req, res) => {
  if (!req.session.pendingVerification) {
    req.flash("error", "No pending verification.");
    return res.redirect("/signup");
  }
  res.render("users/verify-email.ejs");
};

module.exports.verifyEmail = async (req, res) => {
  try {
    const userId = req.session.pendingVerification;
    if (!userId) {
      req.flash("error", "No pending verification.");
      return res.redirect("/signup");
    }

    const user = await User.findById(userId);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/signup");
    }

    const { otp } = req.body;

    if (!user.otp || !user.otpExpiry) {
      req.flash("error", "No OTP found. Please sign up again.");
      return res.redirect("/signup");
    }

    if (new Date() > user.otpExpiry) {
      user.otp = null;
      user.otpExpiry = null;
      await user.save();
      req.flash("error", "OTP has expired. Please sign up again.");
      return res.redirect("/signup");
    }

    if (!verifyOtp(otp, user.otp)) {
      req.flash("error", "Invalid OTP. Please try again.");
      return res.redirect("/verify-email");
    }

    // Success
    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();
    delete req.session.pendingVerification;

    req.login(user, (err) => {
      if (err) return next(err);
      req.flash("success", "Email verified! Welcome to Wanderlust!");
      res.redirect("/listings");
    });
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/verify-email");
  }
};

module.exports.resendOtp = async (req, res) => {
  try {
    const userId = req.session.pendingVerification;
    if (!userId) {
      req.flash("error", "No pending verification.");
      return res.redirect("/signup");
    }
    const user = await User.findById(userId);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/signup");
    }

    const otp = generateOtp();
    user.otp = hashOtp(otp);
    user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    await sendOtpEmail(user.email, otp, "Your new Wanderlust OTP");
    req.flash("success", "A new OTP has been sent to your email.");
    res.redirect("/verify-email");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/verify-email");
  }
};

// ======== LOGIN ========
module.exports.renderLogin = (req, res) => {
  res.render("users/login.ejs");
};

module.exports.login = async (req, res) => {
  // Check if user is verified
  const user = await User.findOne({ username: req.body.username });
  if (user && !user.isVerified) {
    req.session.pendingVerification = user._id;

    // Resend OTP
    const otp = generateOtp();
    user.otp = hashOtp(otp);
    user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();
    await sendOtpEmail(user.email, otp, "Verify your Wanderlust account");

    req.flash("error", "Please verify your email first. A new OTP has been sent.");
    return res.redirect("/verify-email");
  }

  req.flash("success", "Welcome back to Wanderlust");
  let redirectUrl = res.locals.redirectUrl || "/listings";
  res.redirect(redirectUrl);
};

// ======== LOGOUT ========
module.exports.logout = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.flash("success", "You are logged out!");
    res.redirect("/listings");
  });
};

// ======== FORGOT PASSWORD ========
module.exports.renderForgotPassword = (req, res) => {
  res.render("users/forgot-password.ejs");
};

module.exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      req.flash("error", "No account found with that email.");
      return res.redirect("/forgot-password");
    }

    const otp = generateOtp();
    user.otp = hashOtp(otp);
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await user.save();

    await sendOtpEmail(email, otp, "Reset your Wanderlust password");

    req.session.resetPasswordUserId = user._id;
    req.flash("success", "OTP sent to your email.");
    res.redirect("/verify-reset-otp");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/forgot-password");
  }
};

// ======== VERIFY RESET OTP ========
module.exports.renderVerifyResetOtp = (req, res) => {
  if (!req.session.resetPasswordUserId) {
    req.flash("error", "Please enter your email first.");
    return res.redirect("/forgot-password");
  }
  res.render("users/verify-reset-otp.ejs");
};

module.exports.verifyResetOtp = async (req, res) => {
  try {
    const userId = req.session.resetPasswordUserId;
    if (!userId) {
      req.flash("error", "Session expired. Please try again.");
      return res.redirect("/forgot-password");
    }

    const user = await User.findById(userId);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/forgot-password");
    }

    const { otp } = req.body;

    if (!user.otp || !user.otpExpiry) {
      req.flash("error", "No OTP found. Please try again.");
      return res.redirect("/forgot-password");
    }

    if (new Date() > user.otpExpiry) {
      user.otp = null;
      user.otpExpiry = null;
      await user.save();
      req.flash("error", "OTP has expired. Please try again.");
      return res.redirect("/forgot-password");
    }

    if (!verifyOtp(otp, user.otp)) {
      req.flash("error", "Invalid OTP. Please try again.");
      return res.redirect("/verify-reset-otp");
    }

    // OTP verified — allow password reset
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    req.session.resetPasswordVerified = true;
    res.redirect("/reset-password");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/verify-reset-otp");
  }
};

// ======== RESET PASSWORD ========
module.exports.renderResetPassword = (req, res) => {
  if (!req.session.resetPasswordVerified || !req.session.resetPasswordUserId) {
    req.flash("error", "Please verify OTP first.");
    return res.redirect("/forgot-password");
  }
  res.render("users/reset-password.ejs");
};

module.exports.resetPassword = async (req, res) => {
  try {
    const userId = req.session.resetPasswordUserId;
    if (!userId || !req.session.resetPasswordVerified) {
      req.flash("error", "Session expired. Please try again.");
      return res.redirect("/forgot-password");
    }

    const { password, confirmPassword } = req.body;

    if (!password || password.length < 6) {
      req.flash("error", "Password must be at least 6 characters.");
      return res.redirect("/reset-password");
    }

    if (password !== confirmPassword) {
      req.flash("error", "Passwords do not match.");
      return res.redirect("/reset-password");
    }

    const user = await User.findById(userId);
    if (!user) {
      req.flash("error", "User not found.");
      return res.redirect("/forgot-password");
    }

    // passport-local-mongoose's setPassword handles hashing
    await user.setPassword(password);
    await user.save();

    delete req.session.resetPasswordUserId;
    delete req.session.resetPasswordVerified;

    req.flash("success", "Password reset successful! Please log in.");
    res.redirect("/login");
  } catch (e) {
    req.flash("error", e.message);
    res.redirect("/reset-password");
  }
};
