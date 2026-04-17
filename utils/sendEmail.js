const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

module.exports.sendOtpEmail = async (toEmail, otp, subject = "Your OTP Code") => {
  const mailOptions = {
    from: `"Wanderlust" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: subject,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:10px;">
        <h2 style="color:#198754;text-align:center;">Wanderlust</h2>
        <p style="font-size:16px;">Your OTP code is:</p>
        <div style="text-align:center;margin:20px 0;">
          <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#333;background:#f0f0f0;padding:12px 24px;border-radius:8px;">${otp}</span>
        </div>
        <p style="font-size:14px;color:#666;">This code expires in <strong>5 minutes</strong>. Do not share it with anyone.</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};
