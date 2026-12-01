import { BadRequestException,UnauthorizedException } from '@nestjs/common'
import { Kind } from '@prisma/client'
import type { Request } from 'express'
import { db,identity } from '../../common/runtime'
import { netPrice } from '../../rules'
import { Submission } from '../requests/dto'
import {notifyRequestCreated} from '../notifications/events'
import {FlightsService} from '../flights/flights.service'

import { Injectable } from '@nestjs/common'

@Injectable()
export class PublicRequestsService {
    constructor(private readonly flights:FlightsService){}
    async submit(req:Request,body:Submission) {
    const {website,packageId,destinationId,departureId,cruiseId,consent,...data} = body
    if (website) return {ok:true}
    const user = await identity(req)
    if (data.kind === Kind.RESERVATION && !user) throw new UnauthorizedException('Connectez-vous pour suivre votre réservation')
    const pack = packageId ? await db.travelPackage.findFirst({where:{id:packageId,published:true,destination:{published:true}}}) : null
    if(cruiseId&&(data.kind!==Kind.BILLETTERIE||packageId||departureId||destinationId))throw new BadRequestException('Offre de croisière incompatible')
    const cruise=cruiseId?await db.cruiseOffer.findFirst({where:{id:cruiseId,published:true}}):null
    if(cruiseId&&!cruise)throw new BadRequestException('Croisière indisponible')
    if ((packageId && !pack) || (pack && destinationId && pack.destinationId !== destinationId)) throw new BadRequestException('Offre indisponible')
    const departureRecord=pack&&departureId?await db.departure.findFirst({where:{id:departureId,packageId:pack.id,published:true,date:{gte:new Date()}}}):null
    const hasDepartures=pack?await db.departure.count({where:{packageId:pack.id}})>0:false
    if (departureId&&!departureRecord || data.kind===Kind.RESERVATION&&hasDepartures&&!departureRecord) throw new BadRequestException('Sélectionnez un départ disponible')
    const target = pack?.destinationId || destinationId
    if (target && !await db.destination.findFirst({where:{id:target,published:true}})) throw new BadRequestException('Destination indisponible')
    if (data.details && (Object.keys(data.details).length>20 || Object.entries(data.details).some(([key,value])=>!/^detail_[a-z_]+$/.test(key)||typeof value!=='string'||value.length>300))) {
      throw new BadRequestException('Détails invalides')
    }
    if(data.details?.detail_offer_id){
      if(data.kind!==Kind.BILLETTERIE||typeof data.details.detail_offer_id!=='string')throw new BadRequestException('Offre de vol invalide')
      const offer=await this.flights.offer(data.details.detail_offer_id)
      if(data.details.detail_offer_amount!==offer.totalAmount.toFixed(2)||data.details.detail_offer_currency!==offer.currency)throw new BadRequestException('Le tarif du vol a changé. Relancez la recherche avant d’envoyer votre demande.')
      const outbound=offer.slices[0],inbound=offer.slices[1]
      const cabin:Record<string,string>={economy:'Économique',premium_economy:'Économique premium',business:'Affaires',first:'Première'}
      data.details={...data.details,detail_transport:'AVION',detail_depart:outbound.segments[0].origin,detail_destination:outbound.segments.at(-1)!.destination,detail_date:outbound.segments[0].departure.slice(0,10),detail_trajet:inbound?'Aller-retour':'Aller simple',detail_classe:cabin[offer.cabin||'economy']||'Économique',detail_voyageurs:String(offer.passengerCount),detail_compagnie:offer.airline||'Information non disponible',detail_prix_fournisseur:offer.totalAmount.toFixed(2)+' '+offer.currency,detail_tarif_releve:offer.retrievedAt,detail_tarif_expire:offer.expiresAt,...(inbound?{detail_retour:inbound.segments[0].departure.slice(0,10)}:{detail_retour:''})}
    }
    if(data.kind===Kind.CONTACT && (!consent||typeof data.details?.detail_sujet!=='string'||!data.details.detail_sujet.trim())) throw new BadRequestException('Sujet et accord nécessaires pour le contact')
    let ticketLabel=''
    if (data.kind===Kind.BILLETTERIE) {
      const {detail_transport='AVION',detail_depart,detail_destination,detail_date,detail_retour,detail_trajet,detail_classe}=data.details||{}
      const classes:Record<string,string[]>={AVION:['Économique','Économique premium','Affaires','Première'],TRAIN:['Seconde','Première'],BUS:['Standard','Confort'],CROISIERE:['Cabine intérieure','Vue mer','Balcon','Suite']}
      const labels:Record<string,string>={AVION:'Avion',TRAIN:'Train',BUS:'Bus',CROISIERE:'Croisière'}
      const customMaritime=!cruise&&detail_transport==='CROISIERE'
      const validDate=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
      if (typeof detail_depart!=='string'||!detail_depart.trim()||typeof detail_destination!=='string'||!detail_destination.trim()||
          (!customMaritime||detail_date)&&!validDate(detail_date) ||
          !['Aller simple','Aller-retour'].includes(String(detail_trajet)) || !(cruise?String(detail_transport)==='CROISIERE':customMaritime&&detail_classe==='À définir'||classes[String(detail_transport)]?.includes(String(detail_classe))) ||
          (detail_retour&&!validDate(detail_retour)) ||
          (detail_trajet==='Aller-retour'&&!customMaritime&&!detail_retour) ||
          (detail_retour&&detail_date&&detail_retour<detail_date)) {
        throw new BadRequestException('Vérifiez les villes et les dates du trajet')
      }
      ticketLabel=labels[String(detail_transport)]
      if(cruise){
        const selectedDate=String(detail_date)
        if(detail_transport!=='CROISIERE'||detail_depart!==cruise.departurePort||detail_destination!==cruise.destination||
          (cruise.departureDates.length>0&&!cruise.departureDates.includes(selectedDate))||
          (cruise.cabinTypes.length>0&&!cruise.cabinTypes.includes(String(detail_classe)))||selectedDate<new Date().toISOString().slice(0,10)){
          throw new BadRequestException('Sélection de croisière invalide')
        }
      }
    }
    if(data.service==='Événementiel' && (typeof data.details?.detail_societe!=='string'||!data.details.detail_societe.trim()||!['Séminaire','Congrès','Voyage d’affaires','Incentive','Autre'].includes(String(data.details.detail_type)))) throw new BadRequestException('Précisez la société et le type d’événement')
    const seats = Number(data.details?.detail_voyageurs || 1)
    if (!Number.isInteger(seats) || seats < 1 || seats > 500) throw new BadRequestException('Nombre de voyageurs invalide')
    if (data.kind === Kind.RESERVATION && (!pack || seats > (departureRecord?.capacity||pack.capacity))) throw new BadRequestException('Sélectionnez une offre adaptée au nombre de voyageurs')
    const unitPrice = pack ? netPrice(pack.price,pack.discount) : undefined
    const created = await db.$transaction(async tx=>{
      const item=await tx.request.create({data:{...data,service:ticketLabel?'Billetterie · '+ticketLabel:data.service,seats,unitPrice,consentedAt:consent?new Date():null,email:user?.email || data.email.toLowerCase(),clientId:user?.id,packageId:pack?.id,departureId:departureRecord?.id,destinationId:target,cruiseId:cruise?.id}})
      await notifyRequestCreated(tx,item)
      return item
    })
    return {ok:true,id:created.id}
  }
}
