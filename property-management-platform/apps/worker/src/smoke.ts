import {Queue,QueueEvents} from 'bullmq';
import {config,queueName,redisConnection} from './config.js';
const queue=new Queue(queueName,{connection:redisConnection(1),prefix:config.QUEUE_PREFIX});
const events=new QueueEvents(queueName,{connection:redisConnection(null),prefix:config.QUEUE_PREFIX});
const timeout=setTimeout(()=>{console.error('Queue smoke test timed out. Start Redis and the worker.');process.exit(1);},20000);
try{
 await events.waitUntilReady();
 const job=await queue.add('ping',{}, {removeOnComplete:100,removeOnFail:100});
 console.log(await job.waitUntilFinished(events,15000));
}catch{console.error('Queue smoke test failed: check Redis and worker.');process.exitCode=1;}
finally{await events.close();await queue.close();clearTimeout(timeout);}
