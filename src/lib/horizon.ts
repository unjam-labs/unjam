import {NETWORKS,Network,AccountData,Claimable} from './types';
async function get(url:string){const r=await fetch(url);if(!r.ok)throw new Error(r.status===404?'Not found on this network. Check the address and network.':`Horizon error ${r.status}`);return r.json()}
export async function loadAccount(addr:string,net:Network):Promise<{account:AccountData;claims:Claimable[]}>{
 const base=NETWORKS[net].horizon;
 const account=await get(`${base}/accounts/${addr}`);
 const c=await get(`${base}/claimable_balances?claimant=${addr}&limit=50`);
 return{account,claims:c._embedded?.records??[]};
}
export async function loadTx(hash:string,net:Network){const base=NETWORKS[net].horizon;const tx=await get(`${base}/transactions/${hash}`);let ops:any[]=[];try{const o=await get(`${base}/transactions/${hash}/operations?limit=50`);ops=o._embedded?.records??[]}catch{}return{tx,ops}}
export function isAddress(s:string){return /^G[A-Z2-7]{55}$/.test(s.trim())}
export function isTxHash(s:string){return /^[0-9a-fA-F]{64}$/.test(s.trim())}
