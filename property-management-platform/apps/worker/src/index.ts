import {Worker} from 'bullmq';
import {config,queueName,redisConnection} from './config.js';
const worker=new Worker(queueName,async(job)=>{
 if(job.name!=='ping')throw Error('Unsupported foundation job');
 return {ok:true,processedAt:new Date().toISOString()};
},{connection:redisConnection(null),prefix:config.QUEUE_PREFIX,concurrency:1});
worker.on('ready',()=>console.log('Worker ready: foundation health queue'));
worker.on('error',()=>console.error('Worker connection or processing error'));
worker.on('failed',job=>console.error(JSON.stringify({event:'job.failed',id:job?.id})));
let stopping=false;
async function stop(){if(stopping)return;stopping=true;await worker.close();}
process.on('SIGTERM',()=>void stop());process.on('SIGINT',()=>void stop());
