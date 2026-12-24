import 'dotenv/config';
import {z} from 'zod';
import type {ConnectionOptions} from 'bullmq';
export const config=z.object({REDIS_URL:z.url().default('redis://127.0.0.1:6379'),QUEUE_PREFIX:z.string().regex(/^[a-zA-Z0-9_-]+$/).default('gpmp-dev')}).parse(process.env);
export const queueName='foundation-health';
export function redisConnection(maxRetriesPerRequest:number|null):ConnectionOptions{
 const url=new URL(config.REDIS_URL);
 if(!['redis:','rediss:'].includes(url.protocol))throw Error('REDIS_URL must use redis or rediss');
 const db=url.pathname==='/'||url.pathname===''?0:Number(url.pathname.slice(1));
 if(!Number.isInteger(db)||db<0)throw Error('Invalid Redis database number');
 return {host:url.hostname,port:Number(url.port||6379),db,username:url.username?decodeURIComponent(url.username):undefined,password:url.password?decodeURIComponent(url.password):undefined,maxRetriesPerRequest,...(url.protocol==='rediss:'?{tls:{}}:{})};
}
