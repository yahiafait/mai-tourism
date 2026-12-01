import {BadRequestException,NotFoundException} from '@nestjs/common'
import {db} from '../../common/runtime'

export type TranslationKind='home'|'destinations'|'packages'|'articles'|'faqs'|'testimonials'
export type PublicLocale='fr'|'en'
export const fields:Record<TranslationKind,Record<string,number>>={
 home:{heroTitle:120,heroSubtitle:300,destinationsTitle:120,servicesTitle:120,offersTitle:120,newsletterTitle:120},
 destinations:{title:120,country:100,region:100,description:4000,highlights:4000,practicalInfo:4000,seoTitle:120,seoDescription:300},
 packages:{title:120,description:8000,hotel:4000,conditions:4000,inclusions:4000,exclusions:4000,itinerary:12000},
 articles:{title:120,description:500,body:20000},
 faqs:{title:120,description:4000},
 testimonials:{title:120,description:4000},
}
const required:Record<TranslationKind,string[]>={home:['heroTitle','heroSubtitle','destinationsTitle','servicesTitle','offersTitle','newsletterTitle'],destinations:['title','country','description'],packages:['title','description'],articles:['title','description','body'],faqs:['title','description'],testimonials:['title','description']}
export function checkKind(value:string):TranslationKind{if(Object.hasOwn(fields,value))return value as TranslationKind;throw new BadRequestException('Type de contenu invalide')}
export function checkLocale(value:string):Exclude<PublicLocale,'fr'>{if(value==='en')return value;throw new BadRequestException('Langue de traduction invalide')}
export function requestedLocale(header?:string):PublicLocale{const first=header?.split(',')[0]?.trim().toLowerCase()||'';return first.startsWith('en')?'en':'fr'}
export function cleanDraft(kind:TranslationKind,input:unknown){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new BadRequestException('Brouillon invalide')
 const result:Record<string,string>={}
 for(const [key,value] of Object.entries(input)){
  if(!Object.hasOwn(fields[kind],key)||typeof value!=='string'||value.length>fields[kind][key])throw new BadRequestException('Champ de traduction invalide : '+key)
  result[key]=value.trim()
 }
 return result
}
export function checkComplete(kind:TranslationKind,draft:Record<string,string>){
 if(required[kind].some(key=>!draft[key]?.trim()))throw new BadRequestException('Renseignez tous les champs obligatoires avant publication')
}
export async function assertEntity(kind:TranslationKind,id:string){
 if(kind==='home'){if(id==='home')return;throw new NotFoundException()}
 const found=kind==='destinations'?await db.destination.findUnique({where:{id},select:{id:true}})
  :kind==='packages'?await db.travelPackage.findUnique({where:{id},select:{id:true}})
  :kind==='articles'?await db.article.findUnique({where:{id},select:{id:true}})
  :kind==='faqs'?await db.faq.findUnique({where:{id},select:{id:true}})
  :await db.testimonial.findUnique({where:{id},select:{id:true}})
 if(!found)throw new NotFoundException()
}
export async function localizeRows<T extends {id:string}>(kind:TranslationKind,rows:T[],locale:PublicLocale):Promise<(T&{contentLanguage:PublicLocale})[]>{
 if(locale==='fr'||!rows.length)return rows.map(row=>({...row,contentLanguage:'fr'}))
 const translations=await db.contentTranslation.findMany({where:{kind,locale,entityId:{in:rows.map(row=>row.id)}}})
 const byId=new Map(translations.map(row=>[row.entityId,row.published]))
 return rows.map(row=>{
  const published=byId.get(row.id)
  if(!published||typeof published!=='object'||Array.isArray(published))return {...row,contentLanguage:'fr' as const}
  const translated=Object.fromEntries(Object.entries(published).filter(([key,value])=>Object.hasOwn(fields[kind],key)&&typeof value==='string'&&!!value))
  return {...row,...translated,contentLanguage:locale}
 })
}
export async function localizeOne<T extends {id:string}>(kind:TranslationKind,row:T,locale:PublicLocale){return (await localizeRows(kind,[row],locale))[0]}
