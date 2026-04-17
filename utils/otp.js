const crypto = require("crypto");

module.exports.generateOtp = () => {
  return crypto.randomInt(100000, 999999).toString();
};

module.exports.hashOtp = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};

module.exports.verifyOtp = (inputOtp, hashedOtp) => {
  const inputHash = crypto.createHash("sha256").update(inputOtp).digest("hex");
  return inputHash === hashedOtp;
};
