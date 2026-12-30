import {isConnected,requestAccess,getAddress,getNetwork,signTransaction} from '@stellar/freighter-api';
import {NETWORKS,Network} from './types';
function msg(e:any){return e?.message||e?.error?.message||String(e||'Freighter error')}
export async function connectFreighter():Promise<{address:string,network:string,networkPassphrase:string}>{
 const c=await isConnected().catch((e:any)=>({isConnected:false,error:e}));
 if(!(c as any).isConnected)throw new Error('Freighter extension not found in this browser. Install Freighter on a computer browser, or use the Copy XDR fallback below on your phone.');
 const a=await requestAccess();if((a as any).error)throw new Error(msg((a as any).error));
 const address=a.address||(await getAddress()).address;
 if(!address)throw new Error('Freighter did not share an address. Unlock Freighter and approve the connection.');
 const n=await getNetwork();if((n as any).error)throw new Error(msg((n as any).error));
 return{address,network:n.network,networkPassphrase:n.networkPassphrase};
}
export async function signAndSubmit(xdr:string,net:Network,expectedAddress?:string):Promise<string>{
 const c=await isConnected().catch(()=>({isConnected:false}));
 if(!(c as any).isConnected)throw new Error('Freighter extension not found in this browser. Install Freighter on a computer browser, or use the Copy XDR fallback below.');
 const n=await getNetwork();
 if(n.networkPassphrase!==NETWORKS[net].passphrase)throw new Error(`Freighter is on ${n.network||'another network'}, but Unjam is set to ${net}. Switch Freighter to ${net==='testnet'?'Testnet':'Mainnet (Public)'}, then tap Sign & submit again.`);
 const a=await getAddress();const address=a.address||undefined;
 if(expectedAddress&&address&&address!==expectedAddress)throw new Error('Freighter is connected to a different account than the address you diagnosed. Switch Freighter to that account, then try again.');
 const s=await signTransaction(xdr,{networkPassphrase:NETWORKS[net].passphrase,address:expectedAddress||address});
 if((s as any).error)throw new Error(msg((s as any).error));
 if(!s.signedTxXdr)throw new Error('Freighter did not return a signed transaction. Nothing was submitted.');
 const r=await fetch(`${NETWORKS[net].horizon}/transactions`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({tx:s.signedTxXdr})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok){const codes=j?.extras?.result_codes;throw new Error(`Horizon rejected it (${r.status})${codes?': '+JSON.stringify(codes):''}. If it expired, run Diagnose again for a fresh XDR.`)}
 return j.hash as string;
}
