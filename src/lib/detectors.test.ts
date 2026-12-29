import {describe,it,expect} from 'vitest';
import {detect,explainTxResult,requiredReserve} from './detectors';
import {buildRecoveryXdr,validateXdr} from './recovery';
import * as StellarSdk from '@stellar/stellar-sdk';
const kp=StellarSdk.Keypair.random();
const acct=(over={})=>({id:kp.publicKey(),sequence:'123',subentry_count:0,balances:[{asset_type:'native',balance:'1.2000000'}],...over});
const claim={id:'00000000'+'a'.repeat(64),asset:'USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',amount:'50.0000000',claimants:[{destination:kp.publicKey()}]};
describe('detectors',()=>{
 it('finds unclaimed balance + missing trustline + low reserve',()=>{const f=detect(acct(),[claim],'testnet');expect(f[0].severity).toBe('critical');expect(f.some(x=>x.title.includes('unclaimed'))).toBe(true);expect(f.some(x=>x.title.includes('No USDC trustline'))).toBe(true);expect(f.some(x=>x.id==='low-xlm')).toBe(true)});
 it('reserve math',( )=>{expect(requiredReserve(acct({subentry_count:2}))).toBe(2)});
 it('healthy account no critical',()=>{const f=detect(acct({balances:[{asset_type:'native',balance:'100'},{asset_type:'credit_alphanum4',asset_code:'USDC',asset_issuer:'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',balance:'5'}]}),[],'testnet');expect(f.some(x=>x.severity==='critical')).toBe(false)});
 it('explains result codes',()=>{expect(explainTxResult(['op_no_trust'])[0].title).toContain('trustline')});
});
describe('recovery XDR',()=>{
 it('builds unsigned trustline+claim in order',()=>{const xdr=buildRecoveryXdr(acct(),[claim],'testnet');const v=validateXdr(xdr,'testnet');expect(v.operations).toEqual(['changeTrust','claimClaimableBalance']);expect(v.signatures).toBe(0);expect(v.source).toBe(kp.publicKey())});
 it('throws when nothing to do',()=>{expect(()=>buildRecoveryXdr(acct(),[],'testnet')).toThrow()});
});
