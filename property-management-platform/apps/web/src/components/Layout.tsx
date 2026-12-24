import {Link,NavLink,Outlet} from 'react-router-dom';
import {useAuth} from '../modules/auth/AuthProvider';
export function Layout(){
 const {session}=useAuth();
 return <><header className="topbar"><Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">G</span><span>GPMP<small>Property management</small></span></Link><nav aria-label="Main navigation"><NavLink to="/" end>Overview</NavLink><NavLink to="/architecture">Architecture</NavLink>{session?<NavLink className="nav-button" to="/workspace">Workspace</NavLink>:<NavLink className="nav-button" to="/login">Sign in</NavLink>}</nav></header><main><Outlet/></main><footer>Global Property Management Platform <span>Development foundation · Web first</span></footer></>;
}
