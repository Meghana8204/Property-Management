import nodemailer from 'nodemailer';
import type {Config} from '../../config/config.js';
import type {Mailer,Purpose} from './contracts.js';
export function smtpMailer(config:Config):Mailer{
 const transporter=nodemailer.createTransport({host:config.SMTP_HOST,port:config.SMTP_PORT,secure:config.SMTP_SECURE==='true',requireTLS:config.NODE_ENV==='production'&&config.SMTP_SECURE==='false',auth:config.SMTP_USER?{user:config.SMTP_USER,pass:config.SMTP_PASSWORD}:undefined,connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
 return {async send(email:string,purpose:Purpose,token:string){
  const path=purpose==='verify'?'/verify-email':'/reset-password';
  // Fragment keeps token out of HTTP access logs; future web page submits it to API.
  const url=new URL(path,config.PUBLIC_WEB_URL);url.hash='token='+encodeURIComponent(token);
  await transporter.sendMail({from:config.MAIL_FROM,to:email,subject:purpose==='verify'?'Verify your GPMP account':'Reset your GPMP password',text:'Open this link to continue: '+url.toString()+'\nIf you did not request this, ignore this message.'});
 }};
}
