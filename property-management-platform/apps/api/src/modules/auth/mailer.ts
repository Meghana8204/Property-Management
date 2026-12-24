import nodemailer from 'nodemailer';
import type {Config} from '../../config/config.js';
import type {Mailer,Purpose} from './contracts.js';

export function smtpMailer(config:Config):Mailer{
 const transporter=nodemailer.createTransport({
  host:config.SMTP_HOST,
  port:config.SMTP_PORT,
  secure:config.SMTP_SECURE==='true',
  requireTLS:config.NODE_ENV==='production'&&config.SMTP_SECURE==='false',
  auth:config.SMTP_USER?{user:config.SMTP_USER,pass:config.SMTP_PASSWORD}:undefined,
  connectionTimeout:10000,
  greetingTimeout:10000,
  socketTimeout:15000
 });

 return {
  async send(email:string,purpose:Purpose,token:string){
   const isVerify = purpose === 'verify';
   const subject = isVerify ? 'GPMP 2-Step Verification Code' : 'GPMP Password Reset Code';

   const text = isVerify
    ? `Your 2-step verification OTP code is: ${token}\n\nEnter this verification code on the verification page to complete your 2-step verification.\nIf you did not request this, ignore this message.`
    : `Your password reset OTP code is: ${token}\n\nEnter this verification code on the reset page to reset your password.\nIf you did not request this, ignore this message.`;

   const html = isVerify
    ? `
      <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 500px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
        <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">2-Step Verification Code</h2>
        <p style="font-size: 15px; color: #334155;">Your 2-step verification OTP code is:</p>
        <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 3px; color: #0f172a; border-radius: 6px; margin: 20px 0; font-family: monospace;">
          ${token}
        </div>
        <p style="font-size: 14px; color: #475569;">Enter this verification code on the verification page to activate your account.</p>
        <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">If you did not request this code, please ignore this email.</p>
      </div>
    `
    : `
      <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 500px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;">
        <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Password Reset Code</h2>
        <p style="font-size: 15px; color: #334155;">Your password reset OTP code is:</p>
        <div style="background-color: #f1f5f9; padding: 16px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 3px; color: #0f172a; border-radius: 6px; margin: 20px 0; font-family: monospace;">
          ${token}
        </div>
        <p style="font-size: 14px; color: #475569;">Enter this verification code on the password reset page to reset your password.</p>
        <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">If you did not request this code, please ignore this email.</p>
      </div>
    `;

   await transporter.sendMail({
    from:config.MAIL_FROM,
    to:email,
    subject,
    text,
    html
   });
  }
 };
}
