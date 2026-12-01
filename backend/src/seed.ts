import {Kind, PrismaClient, Role, Status} from '@prisma/client'
import {hash} from 'bcryptjs'
import {destinationGalleries} from './destination-galleries'

const db=new PrismaClient()
async function seed(){
 if(process.env.PUBLIC_ORIGIN?.startsWith('https:')) throw new Error('Seed de démonstration désactivé en production')
 const adminPassword=process.env.DEMO_ADMIN_PASSWORD
 const clientPassword=process.env.DEMO_CLIENT_PASSWORD
 if(!adminPassword||!clientPassword||[adminPassword,clientPassword].some(p=>Buffer.byteLength(p)>72)) throw new Error('Définissez deux mots de passe de démonstration non vides et de 72 octets au maximum')
 for(const entry of [
  {email:'admin@example.test',name:'Administration démo',role:Role.ADMIN,password:adminPassword},
  {email:'agent@example.test',name:'Conseiller démo',role:Role.AGENT,password:adminPassword},
  {email:'client@example.test',name:'Camille Voyage',role:Role.CLIENT,password:clientPassword}
 ]) {
  const {password,...identity}=entry
  await db.user.upsert({where:{email:entry.email},update:{},create:{...identity,verified:true,password:await hash(password,12)}})
 }
 const client=await db.user.findUniqueOrThrow({where:{email:'client@example.test'}})
 const agent=await db.user.findUniqueOrThrow({where:{email:'agent@example.test'}})
 for(const entry of [
  {slug:'italie',title:'Italie',country:'Italie',image:'/images/italie.jpg',description:'Villages colorés, chemins côtiers et cuisine méditerranéenne sur la Riviera italienne.',offer:'Les villages des Cinque Terre',price:8900,days:6},
  {slug:'istanbul',title:'Istanbul',country:'Turquie',image:'/images/istanbul.jpg',description:'Des rives du Bosphore aux marchés historiques, découvrez Istanbul entre Europe et Asie.',offer:'Istanbul et le Bosphore',price:6900,days:5},
  {slug:'dolomites',title:'Dolomites',country:'Italie',image:'/images/hero.jpg',description:'Lacs alpins et paysages de montagne pour un séjour au grand air.',offer:'Échappée dans les Dolomites',price:11900,days:7}
 ]){
  const {offer,price,days,...destination}=entry
  const departure=new Date(Date.now()+(35+days*4)*86400000)
  const dest=await db.destination.upsert({where:{slug:entry.slug},update:{},create:{...destination,gallery:destinationGalleries[entry.slug],published:true}})
  const slug=entry.slug+'-decouverte'
  await db.travelPackage.upsert({where:{slug},update:{},create:{slug,title:offer,description:entry.description+' Tarif indicatif de démonstration, sous réserve de disponibilité.',image:entry.image,price,days,capacity:20,departure,discount:entry.slug==='istanbul'?10:0,hotel:'Hôtel de catégorie confort, sous réserve de disponibilité.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte guidée et temps libre.\nJours suivants — Excursions et expériences locales.\nDernier jour — Transfert de retour.',inclusions:'Hébergement, transferts indiqués et visites prévues au programme.',exclusions:'Dépenses personnelles et prestations non mentionnées.',conditions:'Offre de démonstration. Confirmation par un conseiller après étude de la demande.',featured:true,published:true,service:'Voyages',destinationId:dest.id}})
 }
 const faqId='8a321e49-0ff0-4000-a000-000000000004'
 await db.faq.upsert({where:{id:faqId},update:{},create:{id:faqId,title:'Quand recevrai-je une proposition de vol ?',description:'Un conseiller vérifie les disponibilités et vous contacte avec les options correspondant à votre demande.',service:'Billetterie',published:true}})
 const slug='preparer-votre-voyage'
 await db.article.upsert({where:{slug},update:{},create:{slug,title:'Préparer son prochain départ',description:'Les points à vérifier avant de voyager.',body:'Commencez par vérifier la validité de vos documents. Préparez ensuite votre itinéraire, vos besoins de transport et vos préférences d’hébergement. Un conseiller peut vous aider à coordonner ces étapes.',image:'/images/hero.jpg',published:true}})
 const pack=await db.travelPackage.findUniqueOrThrow({where:{slug:'istanbul-decouverte'}})
 for(const [id,kind,status] of [
  ['8a321e49-0ff0-4000-a000-000000000001',Kind.DEVIS,Status.EN_COURS],
  ['8a321e49-0ff0-4000-a000-000000000002',Kind.RESERVATION,Status.CONFIRME],
  ['8a321e49-0ff0-4000-a000-000000000003',Kind.CONTACT,Status.NOUVEAU],
 ] as const) await db.request.upsert({where:{id},update:{},create:{id,kind,status,name:client.name,email:client.email,phone:'0600000000',service:'Voyages',message:'Demande fictive pour la démonstration.',clientId:client.id,agentId:agent.id,packageId:pack.id,destinationId:pack.destinationId}})
}
seed().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect())
