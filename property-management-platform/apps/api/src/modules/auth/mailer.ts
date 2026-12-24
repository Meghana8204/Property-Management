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
    ? `Your 2-step verification OTP code is: ${token}\n\nEnter this verification code to complete your 2-step verification.\nIf you did not request this, ignore this message.`
    : `Your password reset OTP code is: ${token}\n\nEnter this verification code to reset your password.\nIf you did not request this, ignore this message.`;

   await transporter.sendMail({
    from:config.MAIL_FROM,
    to:email,
    subject,
    text
   });
  }
 };
}
