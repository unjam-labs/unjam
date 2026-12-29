export type Network='testnet'|'mainnet';
export interface Balance{asset_type:string;asset_code?:string;asset_issuer?:string;balance:string;limit?:string}
export interface AccountData{id:string;sequence:string;subentry_count:number;balances:Balance[];flags?:Record<string,boolean>;data?:Record<string,string>}
export interface Claimable{id:string;asset:string;amount:string;claimants:{destination:string;predicate?:unknown}[];sponsor?:string}
export interface Finding{id:string;severity:'critical'|'warning'|'info';title:string;explain:string;moneyAtRisk?:string;fix?:string}
export const NETWORKS={testnet:{horizon:'https://horizon-testnet.stellar.org',passphrase:'Test SDF Network ; September 2015'},mainnet:{horizon:'https://horizon.stellar.org',passphrase:'Public Global Stellar Network ; September 2015'}} as const;
export const USDC_ISSUER:Record<Network,string>={testnet:'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',mainnet:'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN'};
