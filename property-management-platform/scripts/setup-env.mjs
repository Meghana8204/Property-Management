import {readFile,writeFile,access} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
for(const app of ['api','web','worker']){
 const dir=resolve(root,'apps',app),target=resolve(dir,'.env');
 try{await access(target);console.log('Keeping existing '+app+'/.env');continue;}catch{}
 let content=await readFile(resolve(dir,'.env.example'),'utf8');
 if(app==='api')content=content.replace(/^JWT_SECRET=.*$/m,'JWT_SECRET='+randomBytes(48).toString('base64url'));
 await writeFile(target,content,{flag:'wx',mode:0o600});console.log('Created '+app+'/.env');
}
