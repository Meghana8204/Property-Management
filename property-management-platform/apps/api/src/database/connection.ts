import mongoose from 'mongoose';
import {UserModel,SessionModel} from '../modules/auth/mongo-store.js';
// Domain models stay private to their modules. The composition root registers approved indexes.
export async function connectDatabase(uri:string){
 await mongoose.connect(uri,{serverSelectionTimeoutMS:10000,autoIndex:false});
 await Promise.all([UserModel.createIndexes(),SessionModel.createIndexes()]);
}
export const databaseReady=()=>mongoose.connection.readyState===1;
export const disconnectDatabase=()=>mongoose.disconnect();
