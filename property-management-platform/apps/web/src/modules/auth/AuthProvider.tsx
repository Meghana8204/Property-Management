import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import type {AuthResult} from '@gpmp/shared-types';
import {useQueryClient} from '@tanstack/react-query';
import {ApiClientError} from '@gpmp/api-client';
import {api} from './client';
type SessionContext={session:AuthResult|null;loading:boolean;signIn:(email:string,password:string)=>Promise<void>;signOut:()=>Promise<void>;refresh:()=>Promise<void>};
const Context=createContext<SessionContext|null>(null);
async function locked<T>(action:()=>Promise<T>):Promise<T>{
 if(navigator.locks)return navigator.locks.request('gpmp-auth-session',action);
 return action();
}
export function AuthProvider({children}:{children:ReactNode}){
 const [session,setSession]=useState<AuthResult|null>(null);
 const [loading,setLoading]=useState(true);
 const inFlight=useRef<Promise<void>|null>(null);
 const query=useQueryClient();
 const refresh=useCallback(()=>{
  if(inFlight.current)return inFlight.current;
  const run=locked(()=>api.refresh()).then(next=>{setSession(next);}).catch(e=>{
   setSession(null);query.clear();
   if(e instanceof ApiClientError && e.status===401)return;
   throw e;
  }).finally(()=>{inFlight.current=null;});
  inFlight.current=run;return run;
 },[query]);
 useEffect(()=>{void refresh().catch(()=>{}).finally(()=>setLoading(false));},[refresh]);
 useEffect(()=>{if(!session)return;const id=window.setInterval(()=>void refresh().catch(()=>{}),8*60*1000);return()=>clearInterval(id);},[session,refresh]);
 const signIn=async(email:string,password:string)=>{if(inFlight.current)await inFlight.current.catch(()=>{});const result=await locked(()=>api.login(email,password));query.clear();setSession(result);};
 const signOut=async()=>{if(inFlight.current)await inFlight.current.catch(()=>{});await locked(()=>api.logout());query.clear();setSession(null);};
 return <Context.Provider value={{session,loading,signIn,signOut,refresh}}>{children}</Context.Provider>;
}
export function useAuth(){const auth=useContext(Context);if(!auth)throw Error('AuthProvider required');return auth;}
