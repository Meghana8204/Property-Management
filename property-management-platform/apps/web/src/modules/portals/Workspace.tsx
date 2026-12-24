import {useState} from 'react';
import {Navigate,Link,useNavigate} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {useAuth} from '../auth/AuthProvider';
import {api} from '../auth/client';
export function Workspace(){
 const {session,loading,signOut}=useAuth(),navigate=useNavigate(),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const profile=useQuery({queryKey:['account',session?.account.id],queryFn:()=>api.me(session!.accessToken),enabled:!!session,retry:false});
 if(loading)return <div className="container"><p>Checking your session…</p></div>;
 if(!session)return <Navigate to="/login" replace/>;
 return <div className="container workspace"><div className="section-heading"><div><h1>Your workspace</h1><p className="muted">Account information from the authentication API.</p></div><button className="secondary" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await signOut();navigate('/login');}catch(e){setError(e instanceof Error?e.message:'Sign out failed');}finally{setBusy(false);}}}>Sign out</button></div>{error&&<p role="alert" className="alert error">{error}</p>}<article className="panel"><h2>Account</h2>{profile.isPending?<p>Loading verified account…</p>:profile.isError?<p role="alert">Unable to load account. Sign in again if your session has expired.</p>:<dl><dt>Email</dt><dd>{profile.data.email}</dd><dt>Account ID</dt><dd>{profile.data.id}</dd></dl>}</article><article className="panel"><h2>Role assignment</h2><p>Role provisioning and organization membership are not implemented yet. No ERP access is granted by this starter application.</p><Link to="/architecture">See module status →</Link></article></div>;
}
