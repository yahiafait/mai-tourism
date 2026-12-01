import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {ClientOnly} from './client'
import {optimizedImage} from '../../src/image'
import {cookies} from 'next/headers'
import {fr} from '../../src/i18n/fr'
import {en} from '../../src/i18n/en'

export const dynamic='force-dynamic'

type Props={params:Promise<{slug?:string[]}>}
type PublicItem={slug:string;title:string;description:string;image?:string;seoTitle?:string;seoDescription?:string;body?:string;contentLanguage?:'fr'|'en'}
type Info={title:string;description:string;api?:'destinations'|'packages'|'articles'|'cruises';index?:boolean}
type Locale='fr'|'en'
const messages={fr,en}
async function activeLocale():Promise<Locale>{const value=(await cookies()).get('mai_locale')?.value;return value==='en'?'en':'fr'}
const routes:Record<string,Info>={
 '/':{title:'Voyages et services',description:'Découvrez les destinations, voyages et services de MAI Tourisme à Casablanca.'},
 '/presentation':{title:'Notre agence',description:'Découvrez MAI Tourisme et son accompagnement pour vos voyages.'},
 '/destinations':{title:'Destinations',description:'Explorez les destinations proposées par MAI Tourisme.',api:'destinations'},
 '/offres':{title:'Offres et promotions',description:'Découvrez les voyages et offres de MAI Tourisme.',api:'packages'},
 '/actualites':{title:'Actualités',description:'Retrouvez les actualités et conseils de MAI Tourisme.',api:'articles'},
 '/billetterie':{title:'Billetterie avion, train, bus et croisière',description:'Demandez une proposition de billets d’avion, de train ou de bus, ou pour une croisière maritime avec MAI Tourisme.'},
 '/croisieres':{title:'Croisières maritimes',description:'Décrivez votre voyage maritime à MAI Tourisme pour recevoir une proposition personnalisée, ou consultez les croisières publiées.',api:'cruises'},
 '/voyages':{title:'Voyages',description:'Circuits, séjours et voyages sur mesure avec MAI Tourisme.'},
 '/hadj-omra':{title:'Hadj et Omra',description:'Un accompagnement pour préparer votre Hadj ou votre Omra.'},
 '/evenementiel':{title:'Événementiel',description:'Organisez congrès, séminaires et voyages professionnels.'},
 '/devis':{title:'Demander un devis',description:'Décrivez votre projet de voyage à un conseiller MAI Tourisme.'},
 '/contact':{title:'Contact',description:'Contactez les conseillers MAI Tourisme à Casablanca.'},
}
const pathOf=(slug?:string[])=>'/'+(slug||[]).join('/')
function detailRoute(slug?:string[]){
 if(slug?.length!==2)return null
 const api={'destinations':'destinations','offres':'packages','actualites':'articles','croisieres':'cruises'}[slug[0]]
 return api?{api,slug:slug[1]}:null
}
async function getApi<T>(path:string):Promise<T|null>{
 const response=await fetch(`${process.env.API_INTERNAL_ORIGIN||'http://localhost:3000'}/api/v1/${path}`,{cache:'no-store',headers:{'Accept-Language':await activeLocale()}})
 if(response.status===404)return null
 if(!response.ok)throw new Error(`API ${response.status}`)
 const body=await response.text()
 return body.trim()?JSON.parse(body) as T:null
}
async function routeData(slug?:string[]){
 const path=pathOf(slug),detail=detailRoute(slug)
 if(detail){
  const item=await getApi<PublicItem>(`${detail.api}/${encodeURIComponent(detail.slug)}`)
  if(!item)notFound()
  return {path,item,info:{title:item.seoTitle||item.title,description:item.seoDescription||item.description,api:detail.api} as Info}
 }
 const info=routes[path]
 if(info)return {path,info,item:null}
 if(['/admin','/espace-client','/verification','/reinitialiser','/newsletter'].some(prefix=>path===prefix||path.startsWith(prefix+'/')))
  return {path,info:{title:'Espace personnel',description:'',index:false} as Info,item:null}
 notFound()
}
function imageUrl(image?:string){
 if(!image)return undefined
 try{const url=new URL(image,process.env.PUBLIC_ORIGIN||'http://localhost:8080');return ['http:','https:'].includes(url.protocol)?url.href:undefined}catch{return undefined}
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {path,info,item}=await routeData((await params).slug)
 const locale=await activeLocale()
 if(locale!=='fr'){
  const key:Record<string,keyof typeof fr>={'/':'home','/presentation':'presentation','/destinations':'destinations','/offres':'offers','/actualites':'news','/contact':'contact','/devis':'quote'}
  return {title:(key[path]?messages[locale][key[path]]:info.title)+' | MAI Tourisme',description:item?.description||undefined,alternates:info.index===false?undefined:{canonical:path},robots:{index:false,follow:false}}
 }
 const title=info.title+' | MAI Tourisme',image=imageUrl(item?.image)
 return {title,description:info.description||undefined,
  alternates:info.index===false?undefined:{canonical:path},robots:info.index===false?{index:false,follow:false}:undefined,
  openGraph:info.index===false?undefined:{type:'website',locale:'fr_FR',siteName:'MAI Tourisme',url:path,title,description:info.description,images:image?[{url:image}]:undefined}}
}
export default async function Page({params}:Props){
 const locale=await activeLocale()
 const {path,info,item}=await routeData((await params).slug)
 const home=path==='/'?await getApi<{heroTitle:string;heroSubtitle:string;contentLanguage?:Locale}>('content/home'):null
 const homeListings=path==='/'?await Promise.all([getApi<PublicItem[]>('destinations'),getApi<PublicItem[]>('packages')]):null
 const listings=info.api&&!item?await getApi<PublicItem[]>(info.api)||[]:[]
 const fallback=info.index===false?null:<div className="seo-preview" lang="fr" dir="ltr">
  <header><a href="/" aria-label="Accueil MAI Tourisme"><img src="/images/logo-color.png" alt="MAI Tourisme" width="150" height="50"/></a><nav aria-label="Navigation principale"><a href="/destinations">Destinations</a><a href="/offres">Offres</a><a href="/actualites">Actualités</a><a href="/contact">Contact</a></nav></header>
  <main><h1 lang={home?.contentLanguage||item?.contentLanguage||'fr'}>{home?.heroTitle||item?.title||info.title}</h1><p lang={home?.contentLanguage||item?.contentLanguage||'fr'}>{home?.heroSubtitle||item?.description||info.description}</p>
   {path==='/presentation'&&<img className="seo-preview-image" src="/images/mai-agence.webp" alt="Siège de Maroc Assistance Internationale à Casablanca" width="960" height="720"/>}
   {item?.image&&<img className="seo-preview-image" src={optimizedImage(item.image)} alt={item.title} width="960" height="540"/>}
   {item?.body&&<p lang={item.contentLanguage||'fr'}>{item.body}</p>}
   {!!listings.length&&<div className="seo-preview-list">{listings.map(entry=><article key={entry.slug} lang={entry.contentLanguage||'fr'}><h2><a href={`${path}/${entry.slug}`}>{entry.title}</a></h2><p>{entry.description}</p></article>)}</div>}
   {homeListings?.map((entries,index)=><section className="seo-preview-home-section" key={index}><h2>{index===0?messages[locale].homeDestinationsTitle:messages[locale].homeOffersTitle}</h2><div className="seo-preview-list">{entries?.map(entry=><article key={entry.slug} lang={entry.contentLanguage||'fr'}>{entry.image&&<img src={optimizedImage(entry.image)} alt="" width="360" height="220" loading="lazy"/>}<h3><a href={`${index===0?'/destinations':'/offres'}/${entry.slug}`}>{entry.title}</a></h3><p>{entry.description}</p></article>)}</div></section>)}
   <p><a href="/devis">Demander un devis</a></p>
  </main>
 </div>
 return <ClientOnly fallback={fallback} initialLocale={locale}/>
}
