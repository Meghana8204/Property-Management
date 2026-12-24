import 'dotenv/config';
import {connectDatabase,databaseReady,disconnectDatabase} from './database/connection.js';
import {readConfig} from './config/config.js';
import {createApp} from './app.js';
import {AuthService} from './modules/auth/service.js';
import {MongoAccounts,MongoSessions} from './modules/auth/mongo-store.js';
import {smtpMailer} from './modules/auth/mailer.js';
import {TokenCodec} from './modules/auth/crypto.js';
async function main(){
 const config=readConfig(process.env);
 await connectDatabase(config.MONGODB_URI);
 const auth=new AuthService(new MongoAccounts(),new MongoSessions(),smtpMailer(config),new TokenCodec({secret:config.JWT_SECRET,issuer:config.JWT_ISSUER,audience:config.JWT_AUDIENCE}));
 const app=createApp(config,auth,databaseReady);
 const server=app.listen(config.PORT,()=>console.log(JSON.stringify({event:'api.started',port:config.PORT})));
 let stopping=false;
 const stop=()=>{if(stopping)return;stopping=true;server.close(async()=>{await disconnectDatabase();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();};
 process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
main().catch(()=>{console.error('API startup failed: check environment, database connectivity and indexes.');process.exit(1);});
