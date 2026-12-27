import { useEffect, useMemo, useState } from "react";\nimport type { FormEvent } from "react";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import type { LedgerTransaction, Member, Profile, Role } from "./types";

const nav = [
  ["dashboard","Dashboard"],["members","Wanachama"],["transactions","Transactions"],["shares","Hisa"],["loans","Mikopo"],["income","Mapato na ada"],["social","Social fund"],["registers","Member registers"],["reports","Financial reports"],["rules","Katiba na kanuni"],["settings","Mipangilio"]
] as const;
type Page = typeof nav[number][0];
const money = (n:number) => new Intl.NumberFormat("en-TZ",{style:"currency",currency:"TZS",maximumFractionDigits:0}).format(n);
const today = new Date().toISOString().slice(0,10);

export default function App() {
  const [session,setSession] = useState<any>(null);
  const [profile,setProfile] = useState<Profile|null>(null);
  const [members,setMembers] = useState<Member[]>([]);
  const [tx,setTx] = useState<LedgerTransaction[]>([]);
  const [page,setPage] = useState<Page>("dashboard");
  const [loading,setLoading] = useState(true);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [showEntry,setShowEntry] = useState(false);
  const [memberId,setMemberId] = useState("");
  const [amount,setAmount] = useState("");
  const [kind,setKind] = useState<"share_contribution"|"loan_disbursement"|"loan_repayment"|"penalty_charge"|"penalty_payment"|"social_contribution"|"entrance_fee">("share_contribution");
  const [date,setDate] = useState(today);
  const [description,setDescription] = useState("");

  useEffect(()=> {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=> {
    let active=true;
    async function load(){
      if(!supabase || !session?.user){setProfile(null);setLoading(false);return;}
      setLoading(true);setError("");
      const p=await supabase.from("profiles").select("id,role,member_id,full_name").eq("id",session.user.id).single();
      if(!active)return;
      if(p.error){setError("Akaunti haijaunganishwa na profile ya mfumo. Wasiliana na Admin.");setProfile(null);setLoading(false);return;}
      setProfile(p.data as Profile);
      const [m,t]=await Promise.all([
        supabase.from("members").select("id,member_no,full_name,phone,joined_on,status").order("member_no"),
        supabase.from("ledger_transactions").select("id,member_id,transaction_type,amount_tzs,direction,transaction_date,description,receipt_no,created_at").order("transaction_date",{ascending:false}).limit(100)
      ]);
      if(!active)return;
      if(m.error)setError(m.error.message);else setMembers((m.data??[]) as Member[]);
      if(t.error)setError(t.error.message);else setTx((t.data??[]) as LedgerTransaction[]);
      setLoading(false);
    }
    void load();return ()=>{active=false};
  },[session]);
  const role:Role|undefined=profile?.role;
  const isStaff=role==="admin"||role==="treasury";
  const cash=useMemo(()=>tx.reduce((s,r)=>s+(r.direction==="credit"?r.amount_tzs:-r.amount_tzs),0),[tx]);
  const signedForMember=(r:LedgerTransaction)=>r.direction==="credit"?r.amount_tzs:-r.amount_tzs;
  const myTx=role==="member"?tx.filter(t=>t.member_id===profile?.member_id):tx;
  async function login(e:FormEvent){e.preventDefault();if(!supabase)return;setError("");const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);}
  async function logout(){await supabase?.auth.signOut();setProfile(null);setSession(null);}
  async function post(e:FormEvent){
    e.preventDefault();if(!supabase||!isStaff)return;
    const amt=Number(amount);if(!Number.isSafeInteger(amt)||amt<=0){setError("Weka kiasi halali cha TZS (namba kamili zaidi ya sifuri).");return;}
    const direction=["loan_disbursement","penalty_charge"].includes(kind)?"debit":"credit";
    const {error}=await supabase.from("ledger_transactions").insert({member_id:memberId||null,transaction_type:kind,amount_tzs:amt,direction,transaction_date:date,description:description||null,created_by:session.user.id});
    if(error){setError(error.message);return;}
    setShowEntry(false);setAmount("");setDescription("");setNotice("Muamala umehifadhiwa.");const {data}=await supabase.from("ledger_transactions").select("id,member_id,transaction_type,amount_tzs,direction,transaction_date,description,receipt_no,created_at").order("transaction_date",{ascending:false}).limit(100);setTx((data??[]) as LedgerTransaction[]);
  }
  if(!isSupabaseConfigured)return <SetupScreen/>;
  if(!session)return <main className="auth-wrap"><section className="auth-card"><div className="brand-mark">KT</div><p className="eyebrow">KIKOBA KIMOJA</p><h1>KIKOBA TAKATIFU</h1><p className="muted">Mfumo wa uhasibu na taarifa za wanachama</p><form onSubmit={login} className="form-stack"><label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password"/></label><button className="primary">Ingia kwenye mfumo</button></form>{error&&<p className="error">{error}</p>}<p className="tiny muted">Akaunti hutolewa na Admin. Usajili wa umma umezimwa.</p></section></main>;
  if(loading)return <div className="loading">Inapakia taarifa salama za kikoba…</div>;
  if(!profile)return <main className="auth-wrap"><section className="auth-card"><h2>Profile haijapatikana</h2><p>{error}</p><button onClick={logout}>Toka</button></section></main>;
  const title=nav.find(x=>x[0]===page)?.[1]??"Dashboard";
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">KT</div><div><strong>KIKOBA TAKATIFU</strong><small>Single group accounting</small></div></div><p className="nav-caption">UENDESHAJI WA HESABU</p><nav>{nav.filter(([id])=>isStaff||id==="dashboard"||id==="reports").map(([id,label])=><button key={id} className={page===id?"nav-item active":"nav-item"} onClick={()=>setPage(id)}>{label}</button>)}</nav><div className="sidebar-foot"><span className="status-dot"/> Secure session</div></aside>
    <main className="main-area"><header className="topbar"><div><span className="eyebrow">KIKOBA KIMOJA</span><h1>{title}</h1></div><div className="user-area"><div><b>{profile.full_name||session.user.email}</b><small>{role==="admin"?"Admin":role==="treasury"?"Mweka hazina / Accountant":"Mwanachama"}</small></div><button className="ghost" onClick={logout}>Toka</button></div></header>
    {error&&<div className="alert">{error}</div>}{notice&&<div className="success">{notice}</div>}
    {page==="dashboard"&&<><div className="intro-row"><div><h2>Muhtasari wa kifedha</h2><p className="muted">Rekodi na taarifa za kikoba kimoja.</p></div>{isStaff&&<button className="primary" onClick={()=>setShowEntry(true)}>+ Ingiza muamala</button>}</div><div className="metrics"><Metric label="Net posted movement" value={money(cash)} hint="Signed transaction total; not a cash reconciliation"/><Metric label="Miamala inayoonekana" value={String(myTx.length)} hint="Latest 100 transactions"/><Metric label="Wanachama" value={isStaff?String(members.length):"—"} hint={isStaff?"Member register":"Not shown in member access"}/><Metric label="Akaunti yangu" value={role==="member"?(members.find(m=>m.id===profile.member_id)?.member_no??"Haijaunganishwa"):"Staff"} hint="Authenticated profile"/></div><section className="panel"><div className="panel-head"><div><h3>Miamala ya hivi karibuni</h3><p className="muted">Taarifa zinazoonekana kulingana na ruhusa za akaunti.</p></div></div><TransactionTable rows={myTx.slice(0,10)} members={members}/></section></>}
    {page==="members"&&<section className="panel"><h2>Wanachama</h2><p className="muted">Usajili na taarifa za mwanachama. Member access haiwezi kuona orodha hii.</p><div className="table-wrap"><table><thead><tr><th>Account no.</th><th>Jina</th><th>Simu</th><th>Tarehe ya kujiunga</th><th>Hali</th></tr></thead><tbody>{members.map(m=><tr key={m.id}><td>{m.member_no}</td><td>{m.full_name}</td><td>{m.phone||"—"}</td><td>{m.joined_on}</td><td>{m.status}</td></tr>)}</tbody></table></div></section>}
    {page==="transactions"&&<section className="panel"><div className="panel-head"><h2>Transaction Register</h2>{isStaff&&<button className="primary" onClick={()=>setShowEntry(true)}>+ Ingiza muamala</button>}</div><TransactionTable rows={myTx} members={members}/></section>}
    {page==="reports"&&<section className="panel"><h2>{role==="member"?"Statement of Account":"Financial reports"}</h2><p className="muted">Ripoti za sasa zinatokana na miamala iliyorudishwa na database kwa ruhusa ya akaunti.</p><TransactionTable rows={myTx} members={members}/></section>}
    {!["dashboard","members","transactions","reports"].includes(page)&&<section className="panel"><h2>{title}</h2><p className="muted">Moduli hii imepangwa kwenye toleo la kwanza. Itawashwa baada ya migrations, validation rules na workflow zake kukamilika.</p></section>}
    <footer className="footer">KIKOBA TAKATIFU • Mfumo wa kikoba kimoja • Build 0.1.0 • Staging only</footer></main>
    {showEntry&&<div className="modal-backdrop"><form className="modal" onSubmit={post}><div className="panel-head"><h2>Ingiza muamala</h2><button type="button" className="ghost" onClick={()=>setShowEntry(false)}>✕</button></div><label>Mwanachama<select value={memberId} onChange={e=>setMemberId(e.target.value)}><option value="">Kikundi / hakuna mwanachama</option>{members.map(m=><option key={m.id} value={m.id}>{m.member_no} — {m.full_name}</option>)}</select></label><label>Aina ya muamala<select value={kind} onChange={e=>setKind(e.target.value as typeof kind)}><option value="share_contribution">Hisa / Share contribution (+)</option><option value="loan_disbursement">Loan issued (−)</option><option value="loan_repayment">Loan repayment (+)</option><option value="penalty_charge">Penalty charged (−)</option><option value="penalty_payment">Penalty payment (+)</option><option value="social_contribution">Social contribution (+)</option><option value="entrance_fee">Entrance fee (+)</option></select></label><label>Kiasi (TZS)<input inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)} required/></label><label>Tarehe<input type="date" value={date} onChange={e=>setDate(e.target.value)} required/></label><label>Maelezo<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><p className="tiny muted">Muamala huhifadhiwa kama entry isiyobadilishwa. Marekebisho yatafanywa kwa reversal na entry mpya baada ya workflow hiyo kuwekwa.</p>{error&&<p className="error">{error}</p>}<button className="primary">Hifadhi muamala</button></form></div>}
  </div>;
}
function Metric({label,value,hint}:{label:string;value:string;hint:string}){return <article className="metric"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>}
function TransactionTable({rows,members}:{rows:LedgerTransaction[];members:Member[]}){return <div className="table-wrap"><table><thead><tr><th>Tarehe</th><th>Mwanachama</th><th>Aina</th><th>Maelezo</th><th className="right">Amount (TZS)</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.transaction_date}</td><td>{members.find(m=>m.id===r.member_id)?.full_name??"Kikundi"}</td><td>{r.transaction_type.replaceAll("_"," ")}</td><td>{r.description||"—"}</td><td className={r.direction==="credit"?"right positive":"right negative"}>{r.direction==="credit"?"+":"−"}{money(r.amount_tzs)}</td></tr>)}{rows.length===0&&<tr><td colSpan={5} className="empty">Hakuna miamala iliyorekodiwa.</td></tr>}</tbody></table></div>}
function SetupScreen(){return <main className="auth-wrap"><section className="auth-card"><div className="brand-mark">KT</div><h1>KIKOBA TAKATIFU</h1><p>Frontend imewekwa, lakini Supabase haijaunganishwa.</p><p className="muted">Unda Supabase project, tumia migrations za repository, kisha weka VITE_SUPABASE_URL na VITE_SUPABASE_ANON_KEY kwenye environment ya deployment.</p></section></main>}
