import * as StellarSdk from '@stellar/stellar-sdk';
import type {AccountData,Claimable,Network} from './types';
import {NETWORKS,USDC_ISSUER} from './types';
import {parseAsset,hasTrustline} from './detectors';
// Builds UNSIGNED recovery XDR. Never signs, never sees a secret key.
export function buildRecoveryXdr(account:AccountData,claims:Claimable[],net:Network,addUsdcTrustline=false):string{
 const src=new StellarSdk.Account(account.id,account.sequence);
 const b=new StellarSdk.TransactionBuilder(src,{fee:StellarSdk.BASE_FEE,networkPassphrase:NETWORKS[net].passphrase});
 let ops=0;
 const needTrust=new Map<string,string>();
 for(const c of claims){const{code,issuer}=parseAsset(c.asset);if(code!=='XLM'&&!hasTrustline(account,code,issuer))needTrust.set(code,issuer)}
 if(addUsdcTrustline&&!hasTrustline(account,'USDC',USDC_ISSUER[net]))needTrust.set('USDC',USDC_ISSUER[net]);
 for(const[code,issuer]of needTrust){b.addOperation(StellarSdk.Operation.changeTrust({asset:new StellarSdk.Asset(code,issuer)}));ops++}
 for(const c of claims){b.addOperation(StellarSdk.Operation.claimClaimableBalance({balanceId:c.id}));ops++}
 if(!ops)throw new Error('Nothing to recover in one transaction for this account.');
 return b.setTimeout(3600).build().toXDR();
}
export function validateXdr(xdr:string,net:Network){const tx=StellarSdk.TransactionBuilder.fromXDR(xdr,NETWORKS[net].passphrase)as StellarSdk.Transaction;return{operations:tx.operations.map(o=>o.type),fee:tx.fee,signatures:tx.signatures.length,source:tx.source}}
