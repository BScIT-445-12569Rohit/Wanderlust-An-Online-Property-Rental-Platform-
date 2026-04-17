const express = require("express");
const router = express.Router();
const passport = require("passport");
const { saveRedirectUrl } = require("../middleware.js");
const userController = require("../controllers/users.js");

// Signup
router
  .route("/signup")
  .get(userController.renderSignup)
  .post(userController.signup);

// Email Verification
router
  .route("/verify-email")
  .get(userController.renderVerifyEmail)
  .post(userController.verifyEmail);

router.get("/resend-otp", userController.resendOtp);

// Login
router
  .route("/login")
  .get(userController.renderLogin)
  .post(
    saveRedirectUrl,
    passport.authenticate("local", {
      failureRedirect: "/login",
      failureFlash: true,
    }),
    userController.login
  );

// Logout
router.get("/logout", userController.logout);

// Forgot Password
router
  .route("/forgot-password")
  .get(userController.renderForgotPassword)
  .post(userController.forgotPassword);

// Verify Reset OTP
router
  .route("/verify-reset-otp")
  .get(userController.renderVerifyResetOtp)
  .post(userController.verifyResetOtp);

// Reset Password
router
  .route("/reset-password")
  .get(userController.renderResetPassword)
  .post(userController.resetPassword);

module.exports = router;
