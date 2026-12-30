import {useRef,useState} from 'react';
import {loadAccount,loadTx,isAddress,isTxHash} from './lib/horizon';
import {detect,explainTxResult} from './lib/detectors';
import {buildRecoveryXdr,validateXdr} from './lib/recovery';
import type {Finding,Network,AccountData,Claimable} from './lib/types';
const DEMO='GDEMO broken wallet: 1.2 XLM, no USDC trustline, 50 USDC claimable balance waiting';
export default function App(){
 const[net,setNet]=useState<Network>('testnet');const[input,setInput]=useState('');const[busy,setBusy]=useState(false);
 const[err,setErr]=useState('');const[findings,setFindings]=useState<Finding[]>([]);const[xdr,setXdr]=useState('');const[meta,setMeta]=useState('');const[demo,setDemo]=useState(false);
 const[copied,setCopied]=useState(false);const[copyErr,setCopyErr]=useState('');const xdrRef=useRef<HTMLTextAreaElement>(null);
 async function copyXdr(){setCopyErr('');
  try{await navigator.clipboard.writeText(xdr)}
  catch{const ta=xdrRef.current;let ok=false;
   if(ta){ta.focus();ta.select();try{ok=document.execCommand('copy')}catch{ok=false}}
   if(!ok){setCopyErr('Copy did not work. Tap the XDR box, select all, and copy it manually.');return}}
  setCopied(true);setTimeout(()=>setCopied(false),2000)}
 async function runDemo(){setCopied(false);setCopyErr('');setDemo(true);setErr('');const kp='GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
  const account:AccountData={id:kp,sequence:'1',subentry_count:0,balances:[{asset_type:'native',balance:'1.2000000'}]};
  const claims:Claimable[]=[{id:'00000000'+'b'.repeat(64),asset:'USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',amount:'50.0000000',claimants:[{destination:kp}]}];
  setFindings(detect(account,claims,'testnet'));
  try{const x=buildRecoveryXdr(account,claims,'testnet');setXdr(x);setMeta(JSON.stringify(validateXdr(x,'testnet')))}catch(e:any){setErr(e.message)}
 }
 async function run(){setCopied(false);setCopyErr('');setBusy(true);setErr('');setDemo(false);setFindings([]);setXdr('');const q=input.trim();
  try{
   if(isAddress(q)){const{account,claims}=await loadAccount(q,net);setFindings(detect(account,claims,net));
     try{const x=buildRecoveryXdr(account,claims,net);setXdr(x);setMeta(JSON.stringify(validateXdr(x,net)))}catch{setMeta('No one-transaction recovery needed for this account.')}
   }else if(isTxHash(q)){const{tx}=await loadTx(q,net);
     if(tx.successful)setFindings([{id:'ok',severity:'info',title:'This transaction succeeded',explain:`Ledger ${tx.ledger}, fee charged ${tx.fee_charged} stroops. If money still looks missing, paste the receiving address so Unjam can check trustlines and claimable balances.`}]);
     else{const codes=[tx.result_codes?.transaction,...(tx.result_codes?.operations??[])].filter(Boolean);setFindings(explainTxResult(codes.length?codes:['unknown']))}
   }else setErr('Paste a Stellar address (starts with G, 56 characters) or a 64-character transaction hash. Never paste a secret key — Unjam will never ask for one.');
  }catch(e:any){setErr(e.message)}finally{setBusy(false)}
 }
 return <main>
  <header><div className="logo">◉</div><div><h1>Unjam</h1><p>The agent that rescues stuck Stellar money.</p></div></header>
  <section className="hero"><h2>“My USDC did not arrive.”</h2><p>Paste your Stellar address or transaction hash. Unjam finds why the money is stuck — unclaimed claimable balance, missing trustline, reserve shortfall, failed result code — explains it in plain language, and prepares the exact <b>unsigned</b> recovery transaction for you to sign in your own wallet.</p>
  <div className="row"><select aria-label="Network" value={net} onChange={e=>setNet(e.target.value as Network)}><option value="testnet">Testnet</option><option value="mainnet">Mainnet</option></select>
  <input value={input} onChange={e=>setInput(e.target.value)} placeholder="G… address or transaction hash" onKeyDown={e=>e.key==='Enter'&&run()}/>
  <button onClick={run} disabled={busy}>{busy?'Diagnosing…':'Diagnose'}</button>
  <button className="ghost" onClick={runDemo}>Try broken-wallet demo</button></div>
  {demo&&<p className="demo">Demo scenario: {DEMO}. This is a simulated account so you can see the rescue plan without risking funds.</p>}
  {err&&<p className="err">{err}</p>}</section>
  {findings.length>0&&<section><h3>Rescue plan</h3>{findings.map(f=><article key={f.id} className={'card '+f.severity}><div className="top"><b>{f.title}</b>{f.moneyAtRisk&&<span>{f.moneyAtRisk} at risk</span>}</div><p>{f.explain}</p>{f.fix&&<p className="fix">Fix: {f.fix}</p>}</article>)}</section>}
  {xdr&&<section className="card recovery"><h3>Unsigned recovery transaction</h3><p>Unjam has prepared the recovery transaction for you, but it is <b>not signed yet</b>. Only you can sign it, in your own wallet.</p><ol className="steps"><li><b>Copy the XDR</b> using the button below.</li><li><b>Open your wallet</b> — Freighter, xBull or Albedo — or open Stellar Laboratory.</li><li><b>Paste the XDR there and sign it.</b> Check what it does before you approve.</li></ol><p><b>Sign and submit within 1 hour.</b> If it expires, run Diagnose again for a fresh XDR.</p><p>Unjam cannot sign for you and never sees your secret key. Never paste your secret key here or anywhere else.</p><textarea ref={xdrRef} readOnly value={xdr} rows={5} aria-label="Unsigned recovery transaction XDR"/><button onClick={copyXdr}>{copied?'Copied ✓':'Copy XDR'}</button>{copyErr&&<p className="err">{copyErr}</p>}<p className="meta"><b>What this transaction does:</b> <code>{meta}</code></p></section>}
  {!xdr&&meta&&<p className="demo">{meta}</p>}
  <section className="grid">
   <div className="card"><h3>Non-custodial by design</h3><p>Read-only Horizon lookups. Deterministic detectors, plain-language explanation, unsigned XDR only.</p></div>
   <div className="card"><h3>What it checks today</h3><p>Claimable balances, trustlines, reserve math, issuer flags, failed transaction result codes, Soroban TTL guidance.</p></div>
   <div className="card"><h3>Coming next</h3><p>SEP-24 anchor status, memo-required checks, sponsored reserves, Freighter one-click signing, x402 paid diagnosis API for wallets and other agents.</p></div>
  </section>
  <footer>Unjam is open source. Never paste a secret key anywhere. Verify every transaction before signing.</footer>
 </main>
}
