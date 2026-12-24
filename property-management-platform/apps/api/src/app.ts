import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type {Config} from './config/config.js';
import { errors,requestId,AppError } from './common/errors.js';
import {authRouter} from './modules/auth/routes.js';
import {requireAuthentication} from './modules/auth/middleware.js';
import {ownerRouter, ownerController} from './modules/owners/index.js';
import type {AuthService} from './modules/auth/service.js';
export function createApp(config:Config,auth:AuthService,ready:()=>boolean=()=>true){
 const app=express();app.disable('x-powered-by');
 app.set('trust proxy',config.TRUST_PROXY_HOPS);
 app.use(requestId,helmet(),cors({origin:[config.WEB_ORIGIN,'http://localhost:5173','http://127.0.0.1:5173'],credentials:true}),express.json({limit:'16kb'}),cookieParser());
 app.get('/health/live',(_req,res)=>res.json({status:'ok'}));
 app.get('/health/ready',(_req,res)=>res.status(ready()?200:503).json({status:ready()?'ready':'not_ready'}));
 app.use('/api/v1/auth',authRouter(auth,config));
 app.use('/api/v1/owners',ownerRouter(ownerController, requireAuthentication(auth)));
 app.use((_req,_res,next)=>next(new AppError(404,'NOT_FOUND','Route not found')));
 app.use(errors);return app;
}
