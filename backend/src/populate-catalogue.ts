import {PrismaClient} from '@prisma/client'
import {cityDestinations} from './city-destinations'
import {destinationGalleries} from './destination-galleries'

const db=new PrismaClient()

const offers=[
 {city:'barcelone',slug:'barcelone-escapade',title:'Escapade à Barcelone',price:7900,days:5,description:'Une idée de séjour entre architecture, quartiers historiques et bord de mer.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte des quartiers historiques.\nJour 3 — Promenade architecturale.\nJour 4 — Temps libre et bord de mer.\nJour 5 — Retour.'},
 {city:'grenade',slug:'grenade-andalouse',title:'Découverte de Grenade',price:7600,days:5,description:'Une idée de voyage autour du patrimoine andalou, des jardins et des panoramas de Grenade.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte du centre historique.\nJour 3 — Jardins et patrimoine andalou.\nJour 4 — Temps libre à Grenade.\nJour 5 — Retour.'},
 {city:'agadir',slug:'agadir-atlantique',title:'Séjour sur la côte d’Agadir',price:5400,days:5,description:'Une idée de séjour au bord de l’Atlantique, avec du temps pour explorer la région du Souss-Massa.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte d’Agadir.\nJour 3 — Journée libre.\nJour 4 — Excursion à organiser selon vos envies.\nJour 5 — Retour.'},
 {city:'casablanca',slug:'casablanca-urbaine',title:'City break à Casablanca',price:3900,days:3,description:'Une courte escapade pour découvrir l’architecture, les quartiers et le littoral de Casablanca.',itinerary:'Jour 1 — Arrivée et promenade en ville.\nJour 2 — Découverte du patrimoine et du littoral.\nJour 3 — Temps libre et retour.'},
 {city:'chefchaouen',slug:'chefchaouen-rif',title:'Escapade à Chefchaouen',price:4900,days:4,description:'Une idée de séjour entre ruelles bleues, artisanat et paysages du Rif.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte de la médina.\nJour 3 — Promenade dans les environs.\nJour 4 — Retour.'},
 {city:'marrakech',slug:'marrakech-culture',title:'Marrakech, jardins et médina',price:5900,days:4,description:'Une idée de voyage autour des jardins, de l’artisanat et des quartiers historiques de Marrakech.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Découverte de la médina.\nJour 3 — Jardins et temps libre.\nJour 4 — Retour.'},
 {city:'rabat',slug:'rabat-patrimoine',title:'Découverte de Rabat',price:3900,days:3,description:'Une courte escapade entre monuments, jardins et promenades près du Bouregreg.',itinerary:'Jour 1 — Arrivée et installation.\nJour 2 — Patrimoine et jardins de Rabat.\nJour 3 — Temps libre et retour.'},
] as const

const articles=[
 {slug:'choisir-sa-destination',title:'Comment choisir sa prochaine destination ?',description:'Quelques repères pour définir un voyage qui vous ressemble.',body:'Commencez par préciser la durée disponible, le budget souhaité et le rythme du séjour. Une escapade urbaine, un voyage culturel et un séjour au bord de la mer ne demandent pas la même organisation. Comparez ensuite les possibilités de transport et d’hébergement, puis demandez un devis adapté à vos dates.',image:'/images/destinations/rabat.webp',published:true},
 {slug:'preparer-un-sejour-sur-mesure',title:'Préparer un séjour sur mesure',description:'Les informations utiles pour construire un itinéraire personnalisé.',body:'Pour préparer une proposition, indiquez vos dates, le nombre de voyageurs, vos préférences d’hébergement et les lieux que vous aimeriez découvrir. Précisez aussi les besoins particuliers du groupe. Le programme, les disponibilités et le prix définitif sont ensuite étudiés avec un conseiller.',image:'/images/destinations/grenade.webp',published:true},
] as const

const faqs=[
 {id:'8a321e49-0ff0-4000-a000-000000000005',title:'Les prix des idées de voyage sont-ils définitifs ?',description:'Non. Les prix affichés pour les idées de voyage sont indicatifs. Un devis personnalisé précise les prestations, les disponibilités et le montant à confirmer.',service:'Voyages',published:true},
 {id:'8a321e49-0ff0-4000-a000-000000000006',title:'Puis-je adapter un programme à mes dates ?',description:'Oui. Indiquez vos dates et vos préférences dans votre demande afin qu’un conseiller étudie les possibilités disponibles.',service:'Voyages',published:true},
 {id:'8a321e49-0ff0-4000-a000-000000000007',title:'Comment choisir un hébergement ?',description:'Précisez le type d’hébergement recherché et votre budget. Les options disponibles seront proposées dans votre devis.',service:'Voyages',published:true},
 {id:'8a321e49-0ff0-4000-a000-000000000008',title:'Une demande envoyée sur le site confirme-t-elle une réservation ?',description:'Non. Une demande permet à l’équipe de préparer une proposition. Une réservation dépend d’une confirmation ultérieure des disponibilités et des conditions.',service:'Voyages',published:true},
] as const

const cityEnglish:Record<string,{country:string;region:string;description:string;highlights:string}>={
 barcelone:{country:'Spain',region:'Catalonia',description:'Explore Barcelona through its architecture, lively neighbourhoods and Mediterranean waterfront.',highlights:'The Gothic Quarter, city walks and the seafront.'},
 grenade:{country:'Spain',region:'Andalusia',description:'Granada brings together Andalusian heritage, gardens and views of the Sierra Nevada.',highlights:'The Alhambra, the Albaicín and city viewpoints.'},
 agadir:{country:'Morocco',region:'Souss-Massa',description:'Enjoy the Atlantic coast in Agadir and explore the surrounding Souss-Massa region.',highlights:'The waterfront, the souk and regional excursions.'},
 casablanca:{country:'Morocco',region:'Casablanca-Settat',description:'Discover Casablanca through its heritage, urban life and Atlantic coastline.',highlights:'Hassan II Mosque, city-centre architecture and the corniche.'},
 chefchaouen:{country:'Morocco',region:'Tangier-Tetouan-Al Hoceima',description:'Walk through Chefchaouen’s blue streets and discover the landscapes of the Rif Mountains.',highlights:'The medina, local crafts and Rif landscapes.'},
 marrakech:{country:'Morocco',region:'Marrakech-Safi',description:'Experience Marrakech through its gardens, crafts and historic neighbourhoods.',highlights:'The medina, gardens and historic squares.'},
 rabat:{country:'Morocco',region:'Rabat-Sale-Kenitra',description:'Explore Morocco’s capital through its monuments, gardens and the Bouregreg riverfront.',highlights:'Hassan Tower, the Kasbah of the Udayas and the Bouregreg.'},
 fes:{country:'Morocco',region:'Fes-Meknes',description:'Explore the historic medina of Fes, its gateways and traditional crafts.',highlights:'The medina, Bab Boujloud and craft workshops.'},
 essaouira:{country:'Morocco',region:'Marrakech-Safi',description:'Discover Essaouira between its harbour, medina walls and Atlantic coast.',highlights:'The harbour, medina ramparts and Atlantic walks.'},
 lisbonne:{country:'Portugal',region:'Lisbon Region',description:'Discover Lisbon on foot and by tram, among hills, colourful streets and views of the Tagus.',highlights:'Alfama, historic trams and views over the Tagus.'},
}
const offerEnglish:Record<string,{title:string;description:string}>={
 'barcelone-escapade':{title:'Barcelona city break',description:'An example stay combining architecture, historic neighbourhoods and the Mediterranean coast.'},
 'grenade-andalouse':{title:'Discover Granada',description:'An example trip focused on Andalusian heritage, gardens and Granada’s viewpoints.'},
 'agadir-atlantique':{title:'Agadir Atlantic stay',description:'An example coastal stay with time to explore the Souss-Massa region.'},
 'casablanca-urbaine':{title:'Casablanca city break',description:'A short example trip to discover Casablanca’s architecture, neighbourhoods and coastline.'},
 'chefchaouen-rif':{title:'Chefchaouen and the Rif',description:'An example stay among blue streets, local crafts and Rif landscapes.'},
 'marrakech-culture':{title:'Marrakech, gardens and medina',description:'An example trip around Marrakech’s gardens, crafts and historic neighbourhoods.'},
 'rabat-patrimoine':{title:'Discover Rabat',description:'A short example trip among Rabat’s monuments, gardens and Bouregreg riverfront.'},
}
const articleEnglish:Record<string,{title:string;description:string;body:string}>={
 'choisir-sa-destination':{title:'How to choose your next destination',description:'A few pointers to help shape a trip that suits you.',body:'Start with the time you have available, your preferred budget and the pace of your trip. A city break, cultural journey and seaside stay all call for different plans. Then compare transport and accommodation options and request a quote for your dates.'},
 'preparer-un-sejour-sur-mesure':{title:'Planning a tailor-made trip',description:'The details that help build a personal itinerary.',body:'When requesting a proposal, share your travel dates, the number of travellers, accommodation preferences and places you would like to visit. Mention any particular needs. An advisor can then review the itinerary, availability and final price with you.'},
}
const faqEnglish:Record<string,{title:string;description:string}>={
 '8a321e49-0ff0-4000-a000-000000000005':{title:'Are the prices shown for trip ideas final?',description:'No. Prices shown for trip ideas are indicative. A personalised quote confirms the services, availability and final amount.'},
 '8a321e49-0ff0-4000-a000-000000000006':{title:'Can I adapt a trip to my dates?',description:'Yes. Include your dates and preferences in your request so an advisor can review the available options.'},
 '8a321e49-0ff0-4000-a000-000000000007':{title:'How do I choose accommodation?',description:'Tell us the type of accommodation you prefer and your budget. Available options will be included in your quote.'},
 '8a321e49-0ff0-4000-a000-000000000008':{title:'Does sending a request confirm a booking?',description:'No. A request lets the team prepare a proposal. A booking depends on subsequent confirmation of availability and terms.'},
}
const existingDestinationEnglish=[
 {slug:'italie',title:'Italy',country:'Italy',description:'Colourful villages, coastal trails and Mediterranean food on the Italian Riviera.'},
 {slug:'istanbul',title:'Istanbul',country:'Turkey',description:'From the Bosphorus to historic markets, discover Istanbul between Europe and Asia.'},
 {slug:'dolomites',title:'Dolomites',country:'Italy',description:'Alpine lakes and mountain landscapes for an outdoor getaway.'},
] as const
const existingOfferEnglish=[
 {slug:'italie-decouverte',title:'Cinque Terre villages',description:'An example journey through the colourful villages of the Italian Riviera.'},
 {slug:'istanbul-decouverte',title:'Istanbul and the Bosphorus',description:'An example city break along the Bosphorus and through Istanbul’s historic neighbourhoods.'},
 {slug:'dolomites-decouverte',title:'Dolomites escape',description:'An example outdoor stay among alpine lakes and mountain landscapes.'},
] as const

async function publishEnglish(kind:string,entityId:string,draft:Record<string,string>){
 const where={kind_entityId_locale:{kind,entityId,locale:'en'}}
 if(await db.contentTranslation.findUnique({where,select:{id:true}}))return false
 await db.contentTranslation.create({data:{kind,entityId,locale:'en',draft,published:draft,publishedAt:new Date()}})
 return true
}

async function populate(){
 if(process.env.PUBLIC_ORIGIN?.startsWith('https:')&&process.env.DEMO_PREVIEW!=='1')throw new Error('Alimentation de démonstration désactivée en production')
 let destinationsCreated=0,offersCreated=0,articlesCreated=0,faqsCreated=0,translationsCreated=0
 if(await publishEnglish('home','home',{
  heroTitle:'Travel with MAI Tourisme',
  heroSubtitle:'Explore published destinations and offers, then speak with our advisors.',
  destinationsTitle:'Destinations to explore',
  servicesTitle:'Travel services for every plan',
  offersTitle:'Current offers',
  newsletterTitle:'Get our latest offers',
 }))translationsCreated++
 for(const city of cityDestinations){
  const existing=await db.destination.findUnique({where:{slug:city.slug}})
  if(!existing){
   await db.destination.create({data:{...city,gallery:destinationGalleries[city.slug],published:true,practicalInfo:'Séjour personnalisable : dates, transport, hébergement et visites à définir avec un conseiller MAI Tourisme.',seoTitle:`Voyage à ${city.title} | MAI Tourisme`,seoDescription:city.description}})
   destinationsCreated++
  }else{
   const fields:Record<string,string|string[]>={}
   if(!existing.gallery.length)fields.gallery=destinationGalleries[city.slug]
   if(!existing.practicalInfo)fields.practicalInfo='Séjour personnalisable : dates, transport, hébergement et visites à définir avec un conseiller MAI Tourisme.'
   if(!existing.seoTitle)fields.seoTitle=`Voyage à ${city.title} | MAI Tourisme`
   if(!existing.seoDescription)fields.seoDescription=city.description
   if(Object.keys(fields).length)await db.destination.update({where:{id:existing.id},data:fields})
  }
  const destination=await db.destination.findUniqueOrThrow({where:{slug:city.slug}})
  const english=cityEnglish[city.slug]
  if(await publishEnglish('destinations',destination.id,{title:city.title,country:english.country,region:english.region,description:english.description,highlights:english.highlights,practicalInfo:'A customisable trip. Dates, transport, accommodation and visits can be planned with a MAI Tourisme advisor.',seoTitle:`Travel to ${city.title} | MAI Tourisme`,seoDescription:english.description}))translationsCreated++
 }
 for(const slug of ['italie','istanbul','dolomites']){
  const existing=await db.destination.findUnique({where:{slug},select:{id:true,gallery:true,image:true}})
  if(existing){
   const image=slug==='dolomites'&&existing.image==='/images/hero.jpg'?'/images/destinations/dolomites-ciel.jpg':undefined
   if(image||!existing.gallery.length)await db.destination.update({where:{id:existing.id},data:{...(image?{image}:{}),...(!existing.gallery.length?{gallery:destinationGalleries[slug]}:{})}})
  }
 }
 for(const offer of offers){
  const destination=await db.destination.findUniqueOrThrow({where:{slug:offer.city}})
  let item=await db.travelPackage.findUnique({where:{slug:offer.slug}})
  if(!item){
   item=await db.travelPackage.create({data:{slug:offer.slug,title:offer.title,description:offer.description+' Prix indicatif de démonstration : les prestations et le tarif définitif sont à confirmer par devis.',image:destination.image,service:'Voyages',price:offer.price,days:offer.days,capacity:20,featured:false,published:true,destinationId:destination.id,itinerary:offer.itinerary,hotel:'Hébergement à choisir selon vos préférences et les disponibilités.',inclusions:'Prestations à préciser dans le devis personnalisé.',exclusions:'Prestations non indiquées dans le devis personnalisé.',conditions:'Programme et prix indicatifs de démonstration. Aucune disponibilité ou réservation n’est garantie avant confirmation par un conseiller.'}})
   offersCreated++
  }
  const english=offerEnglish[offer.slug]
  if(await publishEnglish('packages',item.id,{title:english.title,description:english.description+' Indicative demonstration price: services and the final amount must be confirmed by quote.',itinerary:'Day 1 — Arrival and check-in.\nFollowing days — Explore the destination and enjoy free time.\nFinal day — Return.',hotel:'Accommodation to be selected according to your preferences and availability.',inclusions:'Services to be specified in your personalised quote.',exclusions:'Services not listed in your personalised quote.',conditions:'Indicative demonstration itinerary and price. Availability and bookings must be confirmed by an advisor.'}))translationsCreated++
 }
 for(const article of articles){let item=await db.article.findUnique({where:{slug:article.slug}});if(!item){item=await db.article.create({data:article});articlesCreated++}if(await publishEnglish('articles',item.id,articleEnglish[article.slug]))translationsCreated++}
 for(const faq of faqs){let item=await db.faq.findUnique({where:{id:faq.id}});if(!item){item=await db.faq.create({data:faq});faqsCreated++}if(await publishEnglish('faqs',item.id,faqEnglish[faq.id]))translationsCreated++}
 for(const entry of existingDestinationEnglish){
  const item=await db.destination.findUnique({where:{slug:entry.slug}})
  if(item&&await publishEnglish('destinations',item.id,{title:entry.title,country:entry.country,description:entry.description,highlights:'Places and experiences to choose with your advisor.',practicalInfo:'Dates, transport, accommodation and visits can be adapted to your needs.'}))translationsCreated++
 }
 for(const entry of existingOfferEnglish){
  const item=await db.travelPackage.findUnique({where:{slug:entry.slug}})
  if(item&&await publishEnglish('packages',item.id,{title:entry.title,description:entry.description+' Indicative demonstration price, subject to availability and a personalised quote.',itinerary:'Day 1 — Arrival and check-in.\nFollowing days — Guided discovery and free time.\nFinal day — Return.',hotel:'Comfort-category accommodation, subject to availability.',inclusions:'Accommodation, stated transfers and visits included in the proposed programme.',exclusions:'Personal expenses and services not mentioned in the quote.',conditions:'Demonstration offer. An advisor will confirm the proposal after reviewing your request.'}))translationsCreated++
 }
 const existingArticle=await db.article.findUnique({where:{slug:'preparer-votre-voyage'}})
 if(existingArticle&&await publishEnglish('articles',existingArticle.id,{title:'Prepare for your next trip',description:'Key points to check before travelling.',body:'Start by checking that your travel documents are valid. Then plan your itinerary, transport needs and accommodation preferences. An advisor can help coordinate these steps.'}))translationsCreated++
 const existingFaq=await db.faq.findUnique({where:{id:'8a321e49-0ff0-4000-a000-000000000004'}})
 if(existingFaq&&await publishEnglish('faqs',existingFaq.id,{title:'When will I receive a flight proposal?',description:'An advisor checks availability and contacts you with options suited to your request.'}))translationsCreated++
 console.log(JSON.stringify({destinationsCreated,offersCreated,articlesCreated,faqsCreated,translationsCreated}))
}

populate().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect())
