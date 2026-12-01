import axios from 'axios'
import {formatLocale} from './i18n'
import {localizedErrorText} from './errors'

export const api = axios.create({baseURL:'/api/v1',withCredentials:true})
let accessToken = ''
let renewal:Promise<void> | undefined
export const setToken = (value:string) => { accessToken = value }
export function restore() {
  renewal ??= api.post<{accessToken:string}>('/auth/refresh').then(({data})=>setToken(data.accessToken)).finally(()=>{ renewal=undefined })
  return renewal
}
api.interceptors.request.use(config=>{
  config.headers['Accept-Language']=formatLocale()
  if(accessToken && !config.url?.startsWith('/auth/')) config.headers.Authorization='Bearer '+accessToken
  return config
})
api.interceptors.response.use(response=>response,async error=>{
  const config=error.config
  if(error.response?.status!==401 || !config || config.retried || config.url?.startsWith('/auth/') || !accessToken) throw error
  config.retried=true
  await restore().catch(()=>setToken(''))
  if(!accessToken) throw error
  return api.request(config)
})
export async function read<T>(path:string) { return (await api.get<T>(path)).data }
export const errorText=(error:unknown)=>localizedErrorText(error,formatLocale()==='en-US'?'en':'fr')
export type Destination={id:string;slug:string;title:string;country:string;region?:string;description:string;image:string;gallery?:string[];highlights?:string;practicalInfo?:string;fromPrice?:number|null;published:boolean;archived:boolean;seoTitle?:string;seoDescription?:string;contentLanguage?:'fr'|'en';packages?:Pack[]}
export type Departure={id:string;date:string;capacity:number;remaining?:number;published?:boolean}
export type Pack={id:string;slug:string;title:string;description:string;image:string;gallery?:string[];price:number;days:number;capacity:number;service:string;featured:boolean;published:boolean;destinationId:string;destination?:Destination;departure?:string;departures?:Departure[];discount:number;remaining?:number;hotel:string;itinerary:string;conditions:string;inclusions:string;exclusions:string;contentLanguage?:'fr'|'en'}
export type CruiseOffer={id:string;slug:string;title:string;description:string;image:string;gallery:string[];destination:string;departurePort:string;arrivalPort:string;company:string;ship:string;durationDays:number;departureDates:string[];maxTravelers:number|null;price:number|null;promotionText:string;itinerary:string[];cabinTypes:string[];inclusions:string;exclusions:string;conditions:string;featured:boolean;published:boolean;updatedAt:string}
export type FlightOffer={id:string;provider:'duffel'|'serpapi';airline:string|null;airlineCode:string|null;currency:string;totalAmount:number;baseAmount:number|null;taxAmount:number|null;passengerCount:number;expiresAt:string;retrievedAt:string;cabin:string|null;conditions:{change:string|null;refund:string|null};slices:{duration:string|null;stops:number;segments:{flightNumber:string|null;operatingCarrier:string|null;origin:string;destination:string;departure:string;arrival:string;duration:string|null;baggage:string|null}[]}[];requestedReturnDate?:string;returnPending?:boolean}
export type Article={id:string;slug:string;title:string;description:string;body:string;image:string;createdAt:string;published:boolean;contentLanguage?:'fr'|'en'}
export type User={id:string;name:string;phone:string;email:string;role:'CLIENT'|'AGENT'|'ADMIN';verified:boolean}
export const statuses={NOUVEAU:'Nouveau',EN_COURS:'En cours',CONFIRME:'Confirmé',ANNULE:'Annulé',TRAITE:'Traité'}
export const priorities={BASSE:'Basse',NORMALE:'Normale',HAUTE:'Haute'}
export const kinds={CONTACT:'Contact',DEVIS:'Devis',BILLETTERIE:'Billetterie',RESERVATION:'Réservation'}
export type WorkItem={id:string;kind:keyof typeof kinds;status:keyof typeof statuses;priority:keyof typeof priorities;service:string;name:string;email:string;phone:string;message:string;notes:string;createdAt:string;agentId?:string;sourceQuoteId?:string;details?:Record<string,unknown>;destination?:{title:string};package?:{title:string};cruise?:{title:string};departure?:{date:string};seats?:number;unitPrice?:number|null;payments?:{amount:number;status:'EN_ATTENTE'|'REUSSI'|'ECHOUE'|'REMBOURSE'}[]}
export const money=(value:number)=>new Intl.NumberFormat(formatLocale(),{style:'currency',currency:'MAD',maximumFractionDigits:0}).format(value)
export const date=(value:string)=>new Intl.DateTimeFormat(formatLocale(),{dateStyle:'medium'}).format(new Date(value))
