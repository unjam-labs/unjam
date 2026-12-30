import {useEffect,useRef,useState} from 'react';
import {loadAccount,loadTx,isAddress,isTxHash} from './lib/horizon';
import {detect,explainTxResult} from './lib/detectors';
import {buildRecoveryXdr,validateXdr} from './lib/recovery';
import type {Finding,Network,AccountData,Claimable} from './lib/types';
import {NETWORKS} from './lib/types';
import {connectFreighter,signAndSubmit} from './lib/freighter';
const DEMO='GDEMO broken wallet: 1.2 XLM, no USDC trustline, 50 USDC claimable balance waiting';
const SAVE_KEY='unjam:last-diagnosis';
function loadSaved():{input:string,net:Network}|null{
 try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const v=JSON.parse(raw);
  const input=typeof v?.input==='string'?v.input.trim():'';
  // Only ever restore a public G address or tx hash — never a secret (S…) key.
  if(!isAddress(input)&&!isTxHash(input)){localStorage.removeItem(SAVE_KEY);return null}
  return{input,net:v?.net==='mainnet'?'mainnet':'testnet'};
 }catch{return null}
}
function saveDiagnosis(input:string,net:Network){
 const q=input.trim();
 if(!isAddress(q)&&!isTxHash(q))return; // reject secrets / anything else
 try{localStorage.setItem(SAVE_KEY,JSON.stringify({input:q,net}))}catch{}
}
export default function App(){
 const[saved]=useState(loadSaved);
 const[net,setNet]=useState<Network>(saved?.net??'testnet');const[input,setInput]=useState(saved?.input??'');const[busy,setBusy]=useState(false);
 const[hasSaved,setHasSaved]=useState(!!saved);const autoRan=useRef(false);
 const[err,setErr]=useState('');const[findings,setFindings]=useState<Finding[]>([]);const[xdr,setXdr]=useState('');const[meta,setMeta]=useState('');const[demo,setDemo]=useState(false);
 const[wallet,setWallet]=useState('');const[walletNet,setWalletNet]=useState('');const[walletErr,setWalletErr]=useState('');const[signing,setSigning]=useState(false);const[txHash,setTxHash]=useState('');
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
 async function run(q0=input,net0=net){setCopied(false);setCopyErr('');setBusy(true);setErr('');setDemo(false);setFindings([]);setXdr('');setMeta('');const q=q0.trim();const net=net0;if(isAddress(q)||isTxHash(q)){saveDiagnosis(q,net);setHasSaved(true)}
  try{
   if(isAddress(q)){const{account,claims}=await loadAccount(q,net);setFindings(detect(account,claims,net));
     try{const x=buildRecoveryXdr(account,claims,net);setXdr(x);setMeta(JSON.stringify(validateXdr(x,net)))}catch{setMeta('No one-transaction recovery needed for this account.')}
   }else if(isTxHash(q)){const{tx}=await loadTx(q,net);
     if(tx.successful)setFindings([{id:'ok',severity:'info',title:'This transaction succeeded',explain:`Ledger ${tx.ledger}, fee charged ${tx.fee_charged} stroops. If money still looks missing, paste the receiving address so Unjam can check trustlines and claimable balances.`}]);
     else{const codes=[tx.result_codes?.transaction,...(tx.result_codes?.operations??[])].filter(Boolean);setFindings(explainTxResult(codes.length?codes:['unknown']))}
   }else setErr('Paste a Stellar address (starts with G, 56 characters) or a 64-character transaction hash. Never paste a secret key — Unjam will never ask for one.');
  }catch(e:any){setErr(e.message)}finally{setBusy(false)}
 }
 async function connectWallet(){setWalletErr('');try{const w=await connectFreighter();setWallet(w.address);setWalletNet(w.network);
   if(w.networkPassphrase!==NETWORKS[net].passphrase)setWalletErr(`Connected, but Freighter is on ${w.network}. Switch Freighter to ${net==='testnet'?'Testnet':'Mainnet (Public)'} to match Unjam.`);
   if(!input.trim()){setInput(w.address)}
  }catch(e:any){setWalletErr(e.message)}}
 async function signSubmit(){setWalletErr('');setTxHash('');setSigning(true);
  try{const h=await signAndSubmit(xdr,net,isAddress(input.trim())?input.trim():wallet||undefined);setTxHash(h);
   setTimeout(()=>run(input,net),2500);
  }catch(e:any){setWalletErr(e.message)}finally{setSigning(false)}}
 function forgetSaved(){try{localStorage.removeItem(SAVE_KEY)}catch{}setHasSaved(false);setInput('');setFindings([]);setXdr('');setMeta('');setErr('');setDemo(false);setCopied(false);setCopyErr('');setTxHash('');setWalletErr('')}
 useEffect(()=>{if(saved&&!autoRan.current){autoRan.current=true;run(saved.input,saved.net)}},[]);
 return <main>
  <header><div className="logo">◉</div><div><h1>Unjam</h1><p>The agent that rescues stuck Stellar money.</p></div></header>
  <section className="hero"><h2>“My USDC did not arrive.”</h2><p>Paste your Stellar address or transaction hash. Unjam finds why the money is stuck — unclaimed claimable balance, missing trustline, reserve shortfall, failed result code — explains it in plain language, and prepares the exact <b>unsigned</b> recovery transaction for you to sign in your own wallet.</p>
  <div className="row"><select aria-label="Network" value={net} onChange={e=>setNet(e.target.value as Network)}><option value="testnet">Testnet</option><option value="mainnet">Mainnet</option></select>
  <input value={input} onChange={e=>setInput(e.target.value)} placeholder="G… address or transaction hash" onKeyDown={e=>e.key==='Enter'&&run()}/>
  <button onClick={()=>run()} disabled={busy}>{busy?'Diagnosing…':'Diagnose'}</button>
  <button className="ghost" onClick={runDemo}>Try broken-wallet demo</button>
  <button className="ghost" onClick={connectWallet}>{wallet?'Freighter connected ✓':'Connect Freighter'}</button>
  {hasSaved&&<button className="ghost" onClick={forgetSaved}>Forget saved address</button>}</div>
  {hasSaved&&<p className="demo">Your last address is saved on this device only, so refreshing brings your rescue plan back. It is a public address, never a secret key.</p>}
  {demo&&<p className="demo">Demo scenario: {DEMO}. This is a simulated account so you can see the rescue plan without risking funds.</p>}
  {wallet&&<p className="demo">Freighter: <code>{wallet}</code>{walletNet?` (${walletNet})`:''}</p>}
  {walletErr&&<p className="err">{walletErr} <a href="https://www.freighter.app/" target="_blank" rel="noreferrer">Get Freighter</a></p>}
  {err&&<p className="err">{err}</p>}</section>
  {findings.length>0&&<section><h3>Rescue plan</h3>{findings.map(f=><article key={f.id} className={'card '+f.severity}><div className="top"><b>{f.title}</b>{f.moneyAtRisk&&<span>{f.moneyAtRisk} at risk</span>}</div><p>{f.explain}</p>{f.fix&&<p className="fix">Fix: {f.fix}</p>}</article>)}</section>}
  {xdr&&<section className="card recovery"><h3>Unsigned recovery transaction</h3><p>Unjam has prepared the recovery transaction for you, but it is <b>not signed yet</b>. Only you can sign it, in your own wallet.</p><p><b>Easiest, stay on this page:</b> tap Sign &amp; submit in Freighter, approve in Freighter, done. No Stellar Lab needed.</p>
{!demo&&<p><button onClick={signSubmit} disabled={signing}>{signing?'Waiting for Freighter…':'Sign & submit in Freighter'}</button></p>}
{demo&&<p className="demo">This is the fake demo, so there is nothing real to sign. Diagnose your real address to sign for real.</p>}
{txHash&&<p className="fix">Submitted ✓ Transaction: <a href={`https://stellar.expert/explorer/${net==='testnet'?'testnet':'public'}/tx/${txHash}`} target="_blank" rel="noreferrer"><code>{txHash}</code></a> — refreshing your rescue plan…</p>}
<p><b>On your phone, or no Freighter extension?</b> Use the fallback:</p><ol className="steps"><li><b>Copy the XDR</b> using the Copy XDR button below.</li><li>Open <a href="https://lab.stellar.org/" target="_blank" rel="noreferrer">Stellar Laboratory</a> on a computer, choose the same network, then Transactions → Import transaction and paste the XDR.</li><li>Tap the <b>Wallet extension</b> tab (never “Sign with secret key”), sign with Freighter, then Submit transaction.</li></ol><p><b>Sign and submit within 1 hour.</b> If it expires, run Diagnose again for a fresh XDR.</p><p>Unjam cannot sign for you and never sees your secret key. Never paste your secret key here or anywhere else.</p><textarea ref={xdrRef} readOnly value={xdr} rows={5} aria-label="Unsigned recovery transaction XDR"/><button onClick={copyXdr}>{copied?'Copied ✓':'Copy XDR'}</button>{copyErr&&<p className="err">{copyErr}</p>}<p className="meta"><b>What this transaction does:</b> <code>{meta}</code></p></section>}
  {!xdr&&meta&&<p className="demo">{meta}</p>}
  <nav className="toc"><a href="#how">How it works</a><a href="#safe">Is it safe?</a><a href="#problems">Common problems</a><a href="#developers">For developers</a></nav>
  <section id="how" className="card info-card"><h3>How it works</h3><ol className="steps">
   <li><b>Paste your address.</b> Use your public Stellar address (starts with G) or a transaction hash. Pick Testnet or Mainnet to match your wallet.</li>
   <li><b>Read the rescue plan.</b> Unjam checks what is stuck and says why, in plain words. No jargon first, details after.</li>
   <li><b>Sign it yourself.</b> Tap Sign &amp; submit in Freighter and approve there. That one transaction adds the missing trustline and claims the money, if that is what was stuck.</li></ol></section>
  <section id="safe" className="card info-card"><h3>Is it safe?</h3>
   <p>Unjam never asks for your secret key or recovery phrase. If any page asks for those, close it. That includes us.</p>
   <p>Unjam only reads public Stellar data and prepares an unsigned transaction. It cannot sign, cannot move your money, and never holds your keys. You check the transaction and sign it in your own wallet, so nothing happens without your approval.</p>
   <p>Your last public address is saved on your own device so a refresh brings your plan back. Tap “Forget saved address” any time to clear it.</p></section>
  <section id="problems" className="card info-card"><h3>Common stuck-money problems</h3><ul className="plain-list">
   <li><b>“Someone sent USDC but I can't see it.”</b> Often it is waiting as a claimable balance because your wallet has no USDC trustline yet.</li>
   <li><b>Missing trustline.</b> Stellar will not let a non-XLM asset land until your account opts in to hold it.</li>
   <li><b>Not enough XLM reserve.</b> A new trustline locks a small XLM reserve. If your balance is too low, the claim fails.</li>
   <li><b>Failed transaction, strange error code.</b> Paste the transaction hash and Unjam translates the code into what actually went wrong.</li>
   <li><b>Wrong or missing memo.</b> Some exchanges need a memo to credit you. Unjam flags this area as coming next; for now, check the receiving service's instructions before resending.</li></ul></section>
  <section id="developers" className="card info-card"><h3>For developers</h3>
   <p>Unjam is open source. The detectors, plain-language explanations and unsigned-XDR builder are all in the repo, with starter issues if you want to help.</p>
   <p><a href="https://github.com/unjam-labs/unjam" target="_blank" rel="noreferrer">GitHub repo</a> · <a href="https://github.com/unjam-labs/unjam/issues" target="_blank" rel="noreferrer">Open issues</a></p>
   <p>Coming next: SEP-24 anchor status, memo-required checks, sponsored reserves, and a paid diagnosis API for wallets and other agents.</p></section>
  <footer>Unjam is open source. Never paste a secret key anywhere. Verify every transaction before signing.</footer>
 </main>
}
