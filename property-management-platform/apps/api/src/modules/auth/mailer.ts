import nodemailer from 'nodemailer';
import type {Config} from '../../config/config.js';
import type {Mailer,Purpose} from './contracts.js';

export function smtpMailer(config:Config):Mailer{
 return {
  async send(email:string,purpose:Purpose,token:string){
   const isVerify = purpose === 'verify';
   const subject = isVerify
    ? 'GPMP - Your 2-Step Verification Code'
    : 'GPMP - Password Reset Verification Code';

   const text = isVerify
    ? `GPMP Property Management\n\nYour 2-step verification OTP code is: ${token}\n\nEnter this verification code on the verification screen to activate your account.\n\nIf you did not request this, please ignore this email.`
    : `GPMP Property Management\n\nYour password reset OTP code is: ${token}\n\nEnter this verification code on the password reset screen.\n\nIf you did not request this, please ignore this email.`;

   const html = isVerify
    ? `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>2-Step Verification Code</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; padding: 40px 0;">
          <tr>
            <td align="center">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); overflow: hidden;">
                <!-- Header -->
                <tr>
                  <td style="background-color: #0f172a; padding: 32px 40px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px;">GPMP Property Management</h1>
                    <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 14px;">Secure Portal Authentication</p>
                  </td>
                </tr>
                <!-- Body -->
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="color: #1e293b; margin-top: 0; font-size: 18px; font-weight: 600;">2-Step Verification</h2>
                    <p style="color: #475569; font-size: 15px; line-height: 24px; margin-bottom: 24px;">
                      You requested to register or verify your GPMP account. Please use the following secure 2-step verification OTP code to complete your setup:
                    </p>
                    <!-- OTP Code Box -->
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td align="center" style="background-color: #f1f5f9; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 24px;">
                          <span style="font-family: 'Courier New', Courier, monospace; font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #0f172a;">
                            ${token}
                          </span>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #64748b; font-size: 14px; line-height: 22px; margin-top: 24px; margin-bottom: 0;">
                      Enter this code in your browser window. This code will expire shortly.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f1f5f9; padding: 24px 40px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="color: #94a3b8; font-size: 12px; line-height: 18px; margin: 0;">
                      If you did not request this verification code, please ignore this email safely.
                    </p>
                    <p style="color: #cbd5e1; font-size: 12px; margin: 8px 0 0 0;">
                      &copy; GPMP Property Management Platform. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
    : `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Reset Code</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; padding: 40px 0;">
          <tr>
            <td align="center">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); overflow: hidden;">
                <!-- Header -->
                <tr>
                  <td style="background-color: #0f172a; padding: 32px 40px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px;">GPMP Property Management</h1>
                    <p style="color: #94a3b8; margin: 8px 0 0 0; font-size: 14px;">Secure Portal Authentication</p>
                  </td>
                </tr>
                <!-- Body -->
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="color: #1e293b; margin-top: 0; font-size: 18px; font-weight: 600;">Password Reset Request</h2>
                    <p style="color: #475569; font-size: 15px; line-height: 24px; margin-bottom: 24px;">
                      You requested to reset your GPMP account password. Please use the secure verification code below:
                    </p>
                    <!-- OTP Code Box -->
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                      <tr>
                        <td align="center" style="background-color: #f1f5f9; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 24px;">
                          <span style="font-family: 'Courier New', Courier, monospace; font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #0f172a;">
                            ${token}
                          </span>
                        </td>
                      </tr>
                    </table>
                    <p style="color: #64748b; font-size: 14px; line-height: 22px; margin-top: 24px; margin-bottom: 0;">
                      Enter this code in your password reset screen.
                    </p>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f1f5f9; padding: 24px 40px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="color: #94a3b8; font-size: 12px; line-height: 18px; margin: 0;">
                      If you did not request this password reset, please secure your account immediately.
                    </p>
                    <p style="color: #cbd5e1; font-size: 12px; margin: 8px 0 0 0;">
                      &copy; GPMP Property Management Platform. All rights reserved.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

   if (config.BREVO_API_KEY) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
     method: 'POST',
     headers: {
      'api-key': config.BREVO_API_KEY,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
     },
     body: JSON.stringify({
      sender: {
       name: config.BREVO_SENDER_NAME || 'GPMP Property Management',
       email: config.BREVO_SENDER_EMAIL || 'harshavardhandevang@gmail.com'
      },
      to: [{ email }],
      subject,
      htmlContent: html,
      textContent: text
     })
    });

    if (!res.ok) {
     const errData = await res.text();
     throw new Error(`Brevo API error (${res.status}): ${errData}`);
    }
   } else {
    const transporter = nodemailer.createTransport({
     host: config.SMTP_HOST,
     port: config.SMTP_PORT,
     secure: config.SMTP_SECURE === 'true',
     auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASSWORD } : undefined
    });
    await transporter.sendMail({
     from: config.MAIL_FROM,
     to: email,
     subject,
     text,
     html
    });
   }
  }
 };
}
