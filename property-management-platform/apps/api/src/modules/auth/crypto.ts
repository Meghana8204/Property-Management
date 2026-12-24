import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import argon2 from 'argon2';
import { SignJWT,jwtVerify } from 'jose';
export const randomToken=()=>randomBytes(32).toString('base64url');
export const randomOtp=()=>randomInt(100000,1000000).toString();
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex');
export const equalHash=(a:string,b:string)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export const hashPassword=(p:string)=>argon2.hash(p,{type:argon2.argon2id,memoryCost:19456,timeCost:2,parallelism:1});
export const verifyPassword=(h:string,p:string)=>argon2.verify(h,p);
export type TokenOptions={secret:string;issuer:string;audience:string};
export class TokenCodec {
 private key:Uint8Array;
 constructor(private options:TokenOptions){this.key=new TextEncoder().encode(options.secret);}
 async issue(accountId:string,sessionId:string,version:number){
  return new SignJWT({sid:sessionId,cv:version}).setProtectedHeader({alg:'HS256',typ:'JWT'}).setSubject(accountId).setIssuer(this.options.issuer).setAudience(this.options.audience).setIssuedAt().setExpirationTime('10m').sign(this.key);
 }
 async verify(token:string){
  const {payload,protectedHeader}=await jwtVerify(token,this.key,{issuer:this.options.issuer,audience:this.options.audience,algorithms:['HS256'],requiredClaims:['sub','sid','cv','iat','exp']});
  if(protectedHeader.typ!=='JWT'||typeof payload.sub!=='string'||typeof payload.sid!=='string'||typeof payload.cv!=='number')throw Error('Invalid token');
  return {accountId:payload.sub,sessionId:payload.sid,credentialVersion:payload.cv};
 }
}
