import {BadGatewayException,BadRequestException,HttpException,Injectable,ServiceUnavailableException} from '@nestjs/common'
import {db} from '../../common/runtime'
import {createHash,createHmac} from 'node:crypto'

export type FlightCriteria={origin:string;destination:string;departureDate:string;returnDate?:string;adults:number;childAges:number[];infantAges:number[];cabin:'economy'|'premium_economy'|'business'|'first';directOnly:boolean}
export type FlightSegment={flightNumber:string|null;operatingCarrier:string|null;origin:string;destination:string;departure:string;arrival:string;duration:string|null;baggage:string|null}
export type FlightOffer={id:string;provider:'duffel'|'serpapi';airline:string|null;airlineCode:string|null;currency:string;totalAmount:number;baseAmount:number|null;taxAmount:number|null;passengerCount:number;expiresAt:string;retrievedAt:string;cabin:string|null;conditions:{change:string|null;refund:string|null};slices:{duration:string|null;stops:number;segments:FlightSegment[]}[];requestedReturnDate?:string;returnPending?:boolean}

type Supplier={name:string;enabled:()=>boolean;search:(criteria:FlightCriteria)=>Promise<FlightOffer[]>;offer:(id:string)=>Promise<FlightOffer>}
type Json=Record<string,any>
const isoDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
const text=(value:unknown)=>typeof value==='string'&&value.trim()?value:null
const amount=(value:unknown)=>typeof value==='string'&&/^\d+(?:\.\d{1,2})?$/.test(value)?Number(value):null
const rule=(value:unknown)=>value&&typeof value==='object'&&typeof (value as Json).allowed==='boolean'?((value as Json).allowed?'Autorisé'+(text((value as Json).penalty_amount)?' · pénalité '+(value as Json).penalty_amount+' '+(text((value as Json).penalty_currency)||''):''):'Non autorisé'):null

export function normalizeDuffelOffer(raw:Json,retrievedAt:string):FlightOffer|null {
  if(raw.live_mode!==true||!text(raw.id)||!text(raw.total_currency)||amount(raw.total_amount)===null||!Array.isArray(raw.slices)||!raw.slices.length||!text(raw.expires_at)||Date.parse(raw.expires_at)<=Date.now())return null
  const slices=raw.slices.map((slice:Json)=>({duration:text(slice.duration),stops:Math.max(0,(Array.isArray(slice.segments)?slice.segments.length:0)-1),segments:(Array.isArray(slice.segments)?slice.segments:[]).map((segment:Json)=>({flightNumber:text(segment.operating_carrier_flight_number)||text(segment.marketing_carrier_flight_number),operatingCarrier:text(segment.operating_carrier?.name),origin:text(segment.origin?.iata_code)||'',destination:text(segment.destination?.iata_code)||'',departure:text(segment.departing_at)||'',arrival:text(segment.arriving_at)||'',duration:text(segment.duration),baggage:Array.isArray(segment.passengers?.[0]?.baggages)?segment.passengers[0].baggages.filter((bag:Json)=>typeof bag.type==='string'&&Number.isInteger(bag.quantity)).map((bag:Json)=>bag.quantity+' '+(bag.type==='checked'?'bagage(s) en soute':bag.type==='carry_on'?'bagage(s) cabine':bag.type)).join(', ')||null:null}))}))
  if(slices.some((slice:{segments:FlightSegment[]})=>!slice.segments.length))return null
  return {id:raw.id,provider:'duffel',airline:text(raw.owner?.name),airlineCode:text(raw.owner?.iata_code),currency:raw.total_currency,totalAmount:amount(raw.total_amount)!,baseAmount:amount(raw.base_amount),taxAmount:amount(raw.tax_amount),passengerCount:Array.isArray(raw.passengers)?raw.passengers.length:0,expiresAt:raw.expires_at,retrievedAt,cabin:text(raw.cabin_class),conditions:{change:rule(raw.conditions?.change_before_departure),refund:rule(raw.conditions?.refund_before_departure)},slices}
}

class DuffelSupplier implements Supplier {
  name='duffel'
  enabled=()=>process.env.FLIGHT_LIVE_SEARCH_ENABLED==='1'&&!!process.env.DUFFEL_ACCESS_TOKEN&&!process.env.DUFFEL_ACCESS_TOKEN.startsWith('duffel_test_')
  private async call(path:string,body?:unknown):Promise<Json>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000)
    try{
      const response=await fetch('https://api.duffel.com/air/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.DUFFEL_ACCESS_TOKEN,'Duffel-Version':'v2',Accept:'application/json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:controller.signal})
      if(response.status===429)throw new HttpException('Quota ou limite du fournisseur atteint',429)
      if(!response.ok)throw new BadGatewayException('Le fournisseur de vols est temporairement indisponible')
      return await response.json() as Json
    }catch(error){if(error instanceof HttpException)throw error;throw new BadGatewayException('La recherche de vols a échoué chez le fournisseur')}finally{clearTimeout(timer)}
  }
  async search(criteria:FlightCriteria){
    const slices=[{origin:criteria.origin,destination:criteria.destination,departure_date:criteria.departureDate}]
    if(criteria.returnDate)slices.push({origin:criteria.destination,destination:criteria.origin,departure_date:criteria.returnDate})
    const passengers=[...Array.from({length:criteria.adults},()=>({type:'adult'})),...criteria.childAges.map(age=>({age})),...criteria.infantAges.map(age=>({age}))]
    const response=await this.call('offer_requests?return_offers=true&supplier_timeout=15000',{data:{slices,passengers,cabin_class:criteria.cabin,max_connections:criteria.directOnly?0:2}})
    const now=new Date().toISOString()
    if(response.data?.live_mode!==true)throw new BadGatewayException('Le fournisseur a renvoyé des données de test')
    return (Array.isArray(response.data?.offers)?response.data.offers:[]).map((item:Json)=>normalizeDuffelOffer(item,now)).filter((item:FlightOffer|null):item is FlightOffer=>item!==null).slice(0,120)
  }
  async offer(id:string){const response=await this.call('offers/'+encodeURIComponent(id));const offer=normalizeDuffelOffer(response.data,new Date().toISOString());if(!offer)throw new BadRequestException('Offre expirée ou indisponible');return offer}
}

const serpTime=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)?value.replace(' ','T'):''
const serpDuration=(value:unknown)=>Number.isInteger(value)&&Number(value)>0?'PT'+Math.floor(Number(value)/60)+'H'+Number(value)%60+'M':null
export function normalizeSerpApiFlight(raw:Json,criteria:FlightCriteria,retrievedAt:string,currency:string):FlightOffer|null {
  if(!Number.isFinite(raw.price)||raw.price<=0||!Array.isArray(raw.flights)||!raw.flights.length)return null
  const segments:FlightSegment[]=raw.flights.map((flight:Json)=>({flightNumber:text(flight.flight_number),operatingCarrier:text(flight.plane_and_crew_by)||text(flight.airline),origin:text(flight.departure_airport?.id)||'',destination:text(flight.arrival_airport?.id)||'',departure:serpTime(flight.departure_airport?.time),arrival:serpTime(flight.arrival_airport?.time),duration:serpDuration(flight.duration),baggage:null}))
  if(segments.some(segment=>!segment.origin||!segment.destination||!segment.departure||!segment.arrival))return null
  const id='serp_'+createHash('sha256').update(JSON.stringify({criteria,segments,price:raw.price})).digest('hex').slice(0,24)
  const airlines=[...new Set(raw.flights.map((flight:Json)=>text(flight.airline)).filter(Boolean))]
  return {id,provider:'serpapi',airline:airlines.join(', ')||null,airlineCode:null,currency,totalAmount:raw.price,baseAmount:null,taxAmount:null,passengerCount:criteria.adults+criteria.childAges.length+criteria.infantAges.length,expiresAt:new Date(Date.now()+10*60000).toISOString(),retrievedAt,cabin:criteria.cabin,conditions:{change:null,refund:null},slices:[{duration:serpDuration(raw.total_duration),stops:segments.length-1,segments}],...(criteria.returnDate?{requestedReturnDate:criteria.returnDate,returnPending:true}:{})}
}

class SerpApiSupplier implements Supplier {
  name='serpapi'
  enabled=()=>process.env.FLIGHT_LIVE_SEARCH_ENABLED==='1'&&!!process.env.SERPAPI_API_KEY
  async search(criteria:FlightCriteria):Promise<FlightOffer[]> {
    const params=new URLSearchParams({engine:'google_flights',api_key:process.env.SERPAPI_API_KEY!,departure_id:criteria.origin,arrival_id:criteria.destination,outbound_date:criteria.departureDate,type:criteria.returnDate?'1':'2',travel_class:String(['economy','premium_economy','business','first'].indexOf(criteria.cabin)+1),adults:String(criteria.adults),children:String(criteria.childAges.length),infants_on_lap:String(criteria.infantAges.length),currency:'MAD',gl:'ma',hl:'fr'})
    if(criteria.returnDate)params.set('return_date',criteria.returnDate)
    if(criteria.directOnly)params.set('stops','1')
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),22000)
    try{
      const response=await fetch('https://serpapi.com/search.json?'+params,{signal:controller.signal})
      if(response.status===429)throw new HttpException('Quota SerpApi atteint',429)
      if(!response.ok)throw new BadGatewayException('SerpApi est temporairement indisponible')
      const body=await response.json() as Json
      if(body.error||body.search_metadata?.status==='Error')throw new BadGatewayException('La recherche Google Flights a échoué')
      const now=new Date().toISOString(),currency=text(body.search_parameters?.currency)||'MAD'
      return [...(Array.isArray(body.best_flights)?body.best_flights:[]),...(Array.isArray(body.other_flights)?body.other_flights:[])].map((row:Json)=>normalizeSerpApiFlight(row,criteria,now,currency)).filter((row:FlightOffer|null):row is FlightOffer=>row!==null).slice(0,80)
    }catch(error){if(error instanceof HttpException)throw error;throw new BadGatewayException('La recherche Google Flights a échoué')}finally{clearTimeout(timer)}
  }
  async offer(_id:string):Promise<FlightOffer>{throw new BadRequestException('SerpApi ne fournit pas une offre réservable par MAI Tourisme')}
}

@Injectable()
export class FlightsService {
  private suppliers:Supplier[]=[new DuffelSupplier(),new SerpApiSupplier()]
  private cache=new Map<string,{expires:number,offers:FlightOffer[]}>()
  status(){return {liveAvailable:this.suppliers.some(supplier=>supplier.enabled()),providers:this.suppliers.map(supplier=>({name:supplier.name,enabled:supplier.enabled()}))}}
  async overview(){
    const now=new Date(),day=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())),month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)),week=new Date(day.getTime()-6*86400000)
    const [today,sevenDays,thisMonth,providerCalls,requests,routes]=await Promise.all([
      db.flightSearch.count({where:{createdAt:{gte:day}}}),db.flightSearch.count({where:{createdAt:{gte:week}}}),db.flightSearch.count({where:{createdAt:{gte:month}}}),db.flightSearch.count({where:{createdAt:{gte:month},cached:false}}),db.request.count({where:{kind:'BILLETTERIE',service:'Billetterie · Avion'}}),db.flightSearch.groupBy({by:['origin','destination'],_count:{_all:true},orderBy:{_count:{id:'desc'}},take:5})
    ])
    return {...this.status(),today,sevenDays,thisMonth,providerCalls,requests,monthlyCap:this.monthlyCap(),topRoutes:routes.map(route=>({origin:route.origin,destination:route.destination,count:route._count._all}))}
  }
  private monthlyCap(){const value=Number(process.env.FLIGHT_MONTHLY_SEARCH_CAP||100);return Number.isInteger(value)&&value>0&&value<=10000?value:100}
  private async log(input:FlightCriteria,provider:string,resultCount:number,cached:boolean,visitorHash:string){await db.flightSearch.create({data:{origin:input.origin,destination:input.destination,departureDate:input.departureDate,returnDate:input.returnDate,passengers:input.adults+input.childAges.length+input.infantAges.length,cabin:input.cabin,provider,resultCount,cached,visitorHash}})}
  private async reserve(input:FlightCriteria,visitorHash:string,provider:string){
    return db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(20261202::bigint)`
      const now=new Date(),monthStart=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1))
      const monthly=await tx.flightSearch.count({where:{createdAt:{gte:monthStart},cached:false}})
      if(monthly>=this.monthlyCap())throw new HttpException('Plafond mensuel de recherches atteint',429)
      const daily=await tx.flightSearch.count({where:{visitorHash,createdAt:{gte:new Date(now.getTime()-86400000)},cached:false}})
      const visitorMonthly=await tx.flightSearch.count({where:{visitorHash,createdAt:{gte:monthStart},cached:false}})
      if(daily>=5||visitorMonthly>=15)throw new HttpException('Limite de recherches atteinte. Réessayez plus tard ou contactez un conseiller.',429)
      return tx.flightSearch.create({data:{origin:input.origin,destination:input.destination,departureDate:input.departureDate,returnDate:input.returnDate,passengers:input.adults+input.childAges.length+input.infantAges.length,cabin:input.cabin,provider,resultCount:0,cached:false,visitorHash}})
    })
  }
  validate(input:FlightCriteria){
    if(!/^[A-Z]{3}$/.test(input.origin)||!/^[A-Z]{3}$/.test(input.destination)||input.origin===input.destination||!isoDate(input.departureDate)||input.departureDate<new Date().toISOString().slice(0,10)||input.returnDate&&(!isoDate(input.returnDate)||input.returnDate<input.departureDate)||!Number.isInteger(input.adults)||input.adults<1||input.adults>9||!Array.isArray(input.childAges)||!Array.isArray(input.infantAges)||input.childAges.some(age=>!Number.isInteger(age)||age<2||age>17)||input.infantAges.some(age=>!Number.isInteger(age)||age<0||age>1)||input.adults+input.childAges.length+input.infantAges.length>9||input.infantAges.length>input.adults||!['economy','premium_economy','business','first'].includes(input.cabin)||typeof input.directOnly!=='boolean')throw new BadRequestException('Critères de recherche invalides')
  }
  async search(input:FlightCriteria,visitorId='unknown'){
    this.validate(input)
    const visitorHash=createHmac('sha256',process.env.JWT_SECRET!).update(visitorId).digest('hex')
    const active=this.suppliers.filter(supplier=>supplier.enabled())
    if(!active.length)throw new ServiceUnavailableException('Recherche de vols en direct non configurée ; utilisez le formulaire de demande')
    const key=JSON.stringify(input),cached=this.cache.get(key),now=Date.now()
    if(cached&&cached.expires>now){const offers=cached.offers.filter(offer=>Date.parse(offer.expiresAt)>now);await this.log(input,'cache',offers.length,true,visitorHash);return {offers,cached:true}}
    const provider=active.map(item=>item.name).join(',')
    const reservation=await this.reserve(input,visitorHash,provider)
    const responses=await Promise.allSettled(active.map(supplier=>supplier.search(input)))
    if(responses.every(response=>response.status==='rejected')){await db.flightSearch.update({where:{id:reservation.id},data:{error:true}});throw (responses[0] as PromiseRejectedResult).reason}
    const unique=new Map<string,FlightOffer>()
    for(const response of responses)if(response.status==='fulfilled')for(const offer of response.value)unique.set(offer.provider+':'+offer.id,offer)
    const offers=[...unique.values()].sort((a,b)=>a.totalAmount-b.totalAmount)
    if(this.cache.size>100)this.cache.clear()
    this.cache.set(key,{offers,expires:now+60000})
    await db.flightSearch.update({where:{id:reservation.id},data:{resultCount:offers.length}})
    return {offers,cached:false}
  }
  async offer(id:string){if(!/^off_[A-Za-z0-9]+$/.test(id))throw new BadRequestException('Identifiant d’offre invalide');const supplier=this.suppliers.find(item=>item.name==='duffel'&&item.enabled());if(!supplier)throw new ServiceUnavailableException('Recherche de vols en direct non configurée');return supplier.offer(id)}
}
