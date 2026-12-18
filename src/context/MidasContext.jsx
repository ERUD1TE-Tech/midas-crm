import React,{createContext,useContext} from 'react';
import {useAuth} from '../auth/AuthContext.jsx';
import LiveProvider from './LiveProvider';
const MidasContext=createContext(null);
export function MidasProvider({children}){
 const {user}=useAuth();
 if(!user)throw new Error('Sign in is required to access CRM data');
 return <LiveProvider key={user.id} Context={MidasContext}>{children}</LiveProvider>;
}
export function useMidas(){const ctx=useContext(MidasContext);if(!ctx)throw new Error('useMidas must be used inside MidasProvider');return ctx;}
