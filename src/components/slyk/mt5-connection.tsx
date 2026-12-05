import {useState,type FormEvent} from 'react';
import {Link} from '@tanstack/react-router';
import {useServerFn} from '@tanstack/react-start';
import {useQueryClient} from '@tanstack/react-query';
import {Cable,Copy,Download,RefreshCw,Unplug,ShieldCheck} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {saveAccount,setAuthorization} from '@/lib/slyk/workspace.functions';
import {pairTerminal,disconnectTerminal} from '@/lib/slyk/mt5.functions';
import {terminalIsFresh} from '@/lib/slyk/mt5-protocol';
import type {Workspace} from '@/lib/slyk/queries';
import {Panel,Badge,money} from './dashboard';
export function Mt5Connection({data}:{data:Workspace}){
 const [busy,setBusy]=useState(false),[pairing,setPairing]=useState<{key:string;accountId:string;server:string;login:string;endpoint:string}|null>(null),[error,setError]=useState('');
 const save=useServerFn(saveAccount),pair=useServerFn(pairTerminal),disconnect=useServerFn(disconnectTerminal),authorize=useServerFn(setAuthorization),qc=useQueryClient();
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn();await qc.invalidateQueries({queryKey:['workspace']});}catch(e){setError(e instanceof Error?e.message:'Unable to update your terminal connection.');}finally{setBusy(false);}}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);const login=String(f.get('login')),server=String(f.get('server'));void run(async()=>{
  const account=await save({data:{login,server,symbol:String(f.get('symbol')),broker:String(f.get('broker')),mode:f.get('mode')==='live'?'live':'demo'}});
  if(!account.accountId)throw new Error('Account was saved, but pairing is unavailable.');
  const result=await pair({data:{accountId:account.accountId,login}});setPairing({key:result.key,accountId:account.accountId,server,login,endpoint:window.location.origin});toast.success('Account saved. Waiting for your MT5 EA.');
 });}
 return <>
 <div className="notice mb-6">MT5-only connection. Your trading password stays in the official MT5 terminal. Demo execution is locked until real-terminal verification; live execution is disabled.</div>
 {error&&<div role="alert" className="notice mb-6 text-destructive">{error}</div>}
 <div className="dashboard-grid"><Panel title="Connect your MT5 terminal" icon={Cable}><form className="panel-body form-grid" onSubmit={submit}>
 <label>MT5 Login ID<input name="login" required pattern="[0-9]{4,20}" inputMode="numeric" autoComplete="off" placeholder="Trading account number"/></label>
 <div className="form-two"><label>Broker name<input name="broker" required minLength={2} maxLength={100} placeholder="Your broker"/></label><label>Account environment<select name="mode"><option value="demo">Demo</option><option value="live">Live · monitoring only</option></select></label></div>
 <label>Exact MT5 Server<input name="server" required minLength={3} maxLength={100} placeholder="Server shown in your MT5 terminal"/></label>
 <label>Broker symbol<input name="symbol" required pattern="XAUUSD[A-Za-z0-9._\-]*" defaultValue="XAUUSD"/></label>
 <Button type="submit" disabled={busy}><Cable/>Connect MT5</Button>
 <p className="form-note">Saving these details creates a pairing—not a broker login. Sign in to MT5 with your trading password, then connect the SLYK EA.</p>
 </form></Panel><Panel title="Terminal setup" icon={ShieldCheck}><div className="panel-body form-grid">
 <p className="form-note">Your MT5 terminal, EA and internet connection must remain running. No paid MT5 execution service is used.</p>
 <Button asChild variant="outline"><a href="/api/public/mt5/ea" download><Download/>Download EA source</a></Button>
 <Button asChild variant="outline"><Link to="/mt5-setup">Installation & verification</Link></Button>
 <div className="detail-row"><span>Broker password storage</span><span>MT5 terminal only</span></div><div className="detail-row"><span>Live execution</span><span>Disabled</span></div><div className="detail-row"><span>Demo execution</span><span>Not verified</span></div>
 </div></Panel></div>
 {pairing&&<div className="section-gap"><Panel title="One-time EA pairing"><div className="panel-body form-grid"><div className="notice">This private pairing key is shown once. Keep it out of chat, screenshots and shared files.</div><label>SLYK server URL<input readOnly value={pairing.endpoint}/></label><label>SLYK account ID<input readOnly value={pairing.accountId}/></label><label>Expected MT5 Login<input readOnly value={pairing.login}/></label><label>Expected MT5 Server<input readOnly value={pairing.server}/></label><label>Terminal pairing key<input type="password" readOnly value={pairing.key} autoComplete="off"/></label><div className="form-two"><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(pairing.key);toast.success('Pairing key copied.');}catch{toast.error('Clipboard unavailable. Generate pairing from a secure browser.');}}}><Copy/>Copy pairing key</Button><Button variant="outline" onClick={()=>setPairing(null)}>Hide pairing key</Button></div></div></Panel></div>}
 <div className="section-gap"><Panel title="Your MT5 accounts" icon={Cable}>{data.accounts.length?<div className="table-wrap"><table><thead><tr>{['Broker / account','Environment','Connection','Balance / equity','Permission','Terminal'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data.accounts.map(a=>{
 const t=data.terminals.find(t=>t.account_id===a.id),fresh=terminalIsFresh(t),s=data.snapshots.find(s=>s.trading_account_id===a.id);
 return <tr key={a.id}><td>{a.broker_name}<br/>{a.account_login_masked}<br/><span className="text-muted-foreground">{a.server_name}</span></td><td>{a.mode.toUpperCase()}</td><td><Badge tone={fresh?'green':''}>{fresh?'CONNECTED':t?.revoked?'DISCONNECTED':'AWAITING EA'}</Badge>{t?.last_error&&<p className="form-note">{t.last_error}</p>}</td><td>{money(s?.balance,s?.currency)} / {money(s?.equity,s?.currency)}{s&&<p className="form-note">{new Date(s.confirmed_at).toLocaleString()}</p>}</td><td><Button variant="outline" size="sm" disabled={busy||(!fresh&&!a.trading_authorized)||a.mode==='live'} onClick={()=>run(async()=>{await authorize({data:{accountId:a.id,authorized:!a.trading_authorized}});toast.success(a.trading_authorized?'Permission revoked.':'Demo permission recorded. Execution remains locked until verification.');})}>{a.trading_authorized?'Revoke permission':'Authorize demo'}</Button></td><td><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={()=>{const login=window.prompt('Enter the full MT5 Login ID for this account. Do not enter your password.');if(!login)return;void run(async()=>{const r=await pair({data:{accountId:a.id,login}});setPairing({key:r.key,accountId:a.id,server:a.server_name,login,endpoint:window.location.origin});toast.success('New pairing issued. Previous key revoked.');});}}><RefreshCw/>Reconnect</Button><Button variant="outline" size="sm" disabled={busy||!t||t.revoked} onClick={()=>run(async()=>{await disconnect({data:{accountId:a.id}});setPairing(null);toast.success('Disconnected. Existing MT5 positions were not closed.');})}><Unplug/>Disconnect</Button></div></td></tr>;
 })}</tbody></table></div>:<div className="empty"><h3>No paired terminals</h3></div>}</Panel></div>
 </>;
}
