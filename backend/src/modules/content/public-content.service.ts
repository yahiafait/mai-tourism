import { BadRequestException,NotFoundException } from '@nestjs/common'
import type { Response } from 'express'
import { db,digest,origin,token } from '../../common/runtime'
import { Token } from '../auth/dto'
import { NewsletterSignup } from '../content/dto'
import {localizeOne,localizeRows,type PublicLocale} from './translations'

import { Injectable } from '@nestjs/common'

@Injectable()
export class PublicContentService {
    async homeContent(locale:PublicLocale='fr') {
    const content=await db.siteContent.findUnique({where:{key:'home'},select:{published:true}})
    if(!content?.published||typeof content.published!=='object'||Array.isArray(content.published))return null
    const {id,...localized}=await localizeOne('home',{id:'home',...content.published},locale)
    return localized
  }
    async faq(service?:string,locale:PublicLocale='fr') {
    const rows=await db.faq.findMany({where:{published:true,service:typeof service==='string'?service:undefined},take:30})
    return localizeRows('faqs',rows,locale)
  }
    async testimonials(locale:PublicLocale='fr') {return localizeRows('testimonials',await db.testimonial.findMany({where:{published:true},take:12}),locale)}
    async media(id:string,res:Response) {
    const record = await db.media.findUnique({where:{id}})
    if (!record) throw new NotFoundException()
    res.set({'Content-Type':record.mime,'Cache-Control':'public, max-age=31536000, immutable','Content-Security-Policy':"default-src 'none'; sandbox"})
    res.send(record.bytes)
  }
    async health() {
    await db.$queryRaw`SELECT 1`
    return {ok:true}
  }
    async sitemap(res:Response) {
    const [destinations,packages,articles]=await Promise.all([
      db.destination.findMany({where:{published:true},select:{slug:true}}),
      db.travelPackage.findMany({where:{published:true,destination:{published:true}},select:{slug:true}}),
      db.article.findMany({where:{published:true},select:{slug:true}})
    ])
    const paths=['/','/presentation','/destinations','/offres','/billetterie','/voyages','/hadj-omra','/evenementiel','/actualites','/contact',
      ...destinations.map(item=>'/destinations/'+item.slug),...packages.map(item=>'/offres/'+item.slug),...articles.map(item=>'/actualites/'+item.slug)]
    const base=new URL(origin).origin
    res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>'+base+path+'</loc></url>').join('')+'</urlset>')
  }
    async articles(locale:PublicLocale='fr') {
    return localizeRows('articles',await db.article.findMany({where:{published:true},orderBy:{createdAt:'desc'},take:100}),locale)
  }
    async article(slug:string,locale:PublicLocale='fr') {
    const result = await db.article.findFirst({where:{slug,published:true}})
    if (!result) throw new NotFoundException()
    return localizeOne('articles',result,locale)
  }
    async newsletter(body:NewsletterSignup) {
    if (!body.consent) throw new BadRequestException('Votre accord est nécessaire pour vous inscrire')
    const email = body.email.toLowerCase()
    const raw=token()
    const data={consentedAt:new Date(),unsubscribeHash:digest(raw),source:'home'}
    await db.newsletterSubscriber.upsert({where:{email},create:{email,...data},update:data})
    return {ok:true,unsubscribeToken:raw}
  }
    async unsubscribe(body:Token) {
    await db.newsletterSubscriber.deleteMany({where:{unsubscribeHash:digest(body.token)}})
    return {ok:true}
  }
}
