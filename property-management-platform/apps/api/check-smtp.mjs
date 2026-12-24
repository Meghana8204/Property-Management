import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true",
  requireTLS: process.env.SMTP_SECURE !== "true",

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  },

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000
});

async function testSMTP() {
  try {
    console.log("Testing Brevo SMTP...");
    console.log("Host:", process.env.SMTP_HOST);
    console.log("Port:", process.env.SMTP_PORT);

    await transporter.verify();

    console.log("SMTP authentication successful");

    const result = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: "meghanaar222@gmail.com",
      subject: "GPMP SMTP Test",
      text: "Your GPMP Brevo SMTP connection is working."
    });

    console.log("Email submitted successfully");
    console.log("Response:", result.response);
    console.log("Message ID:", result.messageId);

  } catch (error) {
    console.error("SMTP TEST FAILED");
    console.error("Error code:", error.code);
    console.error("Response code:", error.responseCode);
    console.error("Message:", error.message);
    process.exitCode = 1;
  } finally {
    transporter.close();
  }
}

testSMTP();