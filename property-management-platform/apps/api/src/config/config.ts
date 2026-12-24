import { z } from 'zod';
const schema=z.object({
 NODE_ENV:z.enum(['development','test','production']).default('development'),
 PORT:z.coerce.number().int().min(1).max(65535).default(5000),
 MONGODB_URI:z.string().min(1), WEB_ORIGIN:z.url(), PUBLIC_WEB_URL:z.url(),
 JWT_SECRET:z.string().min(43), JWT_ISSUER:z.string().min(1).default('gpmp-api'),
 JWT_AUDIENCE:z.string().min(1).default('gpmp-web'),
 SMTP_HOST:z.string().min(1), SMTP_PORT:z.coerce.number().int().positive(),
 SMTP_SECURE:z.enum(['true','false']).default('false'), SMTP_USER:z.string().optional(),
 SMTP_PASSWORD:z.string().optional(), MAIL_FROM:z.string().min(1),
 TRUST_PROXY_HOPS:z.coerce.number().int().nonnegative().default(0),
});
export type Config=z.infer<typeof schema>;
export function readConfig(env:NodeJS.ProcessEnv):Config {
 const cfg=schema.parse(env);
 for(const u of [cfg.WEB_ORIGIN,cfg.PUBLIC_WEB_URL]) {
  const url=new URL(u);
  if(url.origin!==u) throw Error('Web URLs must be origins only (no path or trailing slash)');
  if(cfg.NODE_ENV==='production' && url.protocol!=='https:') throw Error('Production requires HTTPS');
 }
 if(Buffer.byteLength(cfg.JWT_SECRET,'utf8')<43) throw Error('JWT secret is too short');
 if(Boolean(cfg.SMTP_USER)!==Boolean(cfg.SMTP_PASSWORD)) throw Error('SMTP authentication configuration incomplete');
 if(cfg.NODE_ENV==='production'&&!cfg.SMTP_USER) throw Error('Configure authenticated SMTP for production');
 return cfg;
}
