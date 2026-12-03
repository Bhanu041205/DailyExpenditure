import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, Wallet } from "lucide-react";
import { authClient } from "../lib/auth-client";

export function AuthPage({mode}:{mode:"signin"|"signup"}) {
  const signup=mode==="signup"; const navigate=useNavigate();
  const [name,setName]=useState("");const [email,setEmail]=useState("");const [password,setPassword]=useState("");
  const [visible,setVisible]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();setError("");setBusy(true);
    try {
      const result=signup
        ? await authClient.signUp.email({name,email,password})
        : await authClient.signIn.email({email,password});
      if(result.error) throw new Error(result.error.message || "Authentication failed");
      navigate("/app",{replace:true});
    } catch(err) {setError(err instanceof Error?err.message:"Could not authenticate");}
    finally {setBusy(false);}
  }
  return <main className="auth-layout">
    <section className="auth-aside">
      <div className="brand brand-on-dark"><span className="brand-mark"><Wallet size={21}/></span> daily<span>expenditure</span></div>
      <div className="auth-message"><span className="eyebrow">MONEY, MADE CLEAR</span><h1>Make every rupee<br/>make sense.</h1><p>A calmer way to understand your habits, stay on budget, and feel in control of your money.</p><div className="auth-orbit"><div className="orbit-ring"/><div className="orbit-center"><Wallet size={32}/></div><span className="orbit-tag tag-one">Spend mindfully</span><span className="orbit-tag tag-two">Save consistently</span></div></div>
      <span className="aside-foot">Your everyday money companion.</span>
    </section>
    <section className="auth-main"><div className="auth-top"><span>Already tracking?</span><Link to={signup?"/signin":"/signup"}>{signup?"Sign in":"Create account"} <ArrowRight size={14}/></Link></div>
      <div className="auth-card"><span className="eyebrow">{signup?"GET STARTED":"WELCOME BACK"}</span><h2>{signup?"Create your account":"Good to see you again."}</h2><p className="muted">{signup?"A better relationship with your money starts here.":"Sign in to pick up right where you left off."}</p>
        <form onSubmit={submit} className="auth-form">
          {signup&&<label>Full name<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" required minLength={2}/></label>}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label>
          <label>Password<div className="password-field"><input type={visible?"text":"password"} autoComplete={signup?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup?"At least 10 characters":"Enter your password"} required minLength={signup?10:1}/><button type="button" className="icon-button" onClick={()=>setVisible(!visible)} aria-label={visible?"Hide password":"Show password"}>{visible?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
          {error&&<div className="form-error" role="alert">{error}</div>}
          <button className="button button-primary button-wide" disabled={busy}>{busy?(signup?"Creating account…":"Signing in…"):(signup?"Create account":"Sign in")} <ArrowRight size={16}/></button>
        </form><div className="auth-privacy">Your data is private, encrypted in transit, and accessible only to you.</div>
      </div><span className="auth-copyright">© 2026 DailyExpenditure · Spend with intention.</span>
    </section>
  </main>;
}
