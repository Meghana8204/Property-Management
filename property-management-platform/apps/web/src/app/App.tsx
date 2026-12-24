import {Route,Routes,Link} from 'react-router-dom';
import {Layout} from '../components/Layout';
import {Overview} from '../modules/marketplace/Overview';
import {AuthPage} from '../modules/auth/AuthPage';
import {Workspace} from '../modules/portals/Workspace';
import {Architecture} from './Architecture';
export function App(){return <Routes><Route element={<Layout/>}><Route index element={<Overview/>}/><Route path="architecture" element={<Architecture/>}/><Route path="login" element={<AuthPage key="login" mode="login"/>}/><Route path="register" element={<AuthPage key="register" mode="register"/>}/><Route path="verify-email" element={<AuthPage key="verify" mode="verify"/>}/><Route path="forgot-password" element={<AuthPage key="forgot" mode="forgot"/>}/><Route path="reset-password" element={<AuthPage key="reset" mode="reset"/>}/><Route path="resend-verification" element={<AuthPage key="resend" mode="resend"/>}/><Route path="workspace" element={<Workspace/>}/><Route path="*" element={<div className="container"><h1>Page not found</h1><Link to="/">Go home</Link></div>}/></Route></Routes>;}
