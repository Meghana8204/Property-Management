import type { ErrorRequestHandler, RequestHandler } from 'express';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
export class AppError extends Error {
 constructor(readonly status:number,readonly code:string,message:string){super(message);}
}
export const requestId:RequestHandler=(_req,res,next)=>{
 res.locals.requestId=randomUUID();res.setHeader('X-Request-ID',res.locals.requestId);next();
};
export const errors:ErrorRequestHandler=(err,_req,res,_next)=>{
 const meta={requestId:res.locals.requestId};
 if(err instanceof ZodError){res.status(422).json({success:false,error:{code:'VALIDATION_ERROR',message:'Invalid request',fields:err.issues.map(i=>({path:i.path.join('.'),message:i.message}))},meta});return;}
 if(err instanceof AppError){res.status(err.status).json({success:false,error:{code:err.code,message:err.message},meta});return;}
 if(err instanceof SyntaxError && 'status' in err && err.status===400){res.status(400).json({success:false,error:{code:'INVALID_JSON',message:'Malformed JSON'},meta});return;}
 if(typeof err==='object'&&err!==null&&'status' in err&&err.status===413){res.status(413).json({success:false,error:{code:'BODY_TOO_LARGE',message:'Request is too large'},meta});return;}
 // Do not log request bodies, tokens, credentials, or raw provider errors.
 console.error(JSON.stringify({level:'error',event:'request.failed',requestId:meta.requestId}));
 res.status(500).json({success:false,error:{code:'INTERNAL_ERROR',message:'Unexpected server error'},meta});
};
