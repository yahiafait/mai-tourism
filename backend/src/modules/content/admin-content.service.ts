import { BadRequestException,NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { AdminWrite } from '../../common/admin-write'
import { admin,db,token,type SessionRequest } from '../../common/runtime'
import { ArticleInput,FaqInput,HomeContentInput,TestimonialInput } from '../content/dto'
import {assertEntity,checkComplete,checkKind,checkLocale,cleanDraft} from './translations'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AdminContentService extends AdminWrite {
    async translation(req:SessionRequest,kindValue:string,id:string,localeValue:string){
    admin(req)
    const kind=checkKind(kindValue),locale=checkLocale(localeValue)
    await assertEntity(kind,id)
    return db.contentTranslation.findUnique({where:{kind_entityId_locale:{kind,entityId:id,locale}}})
  }
    async saveTranslation(req:SessionRequest,kindValue:string,id:string,localeValue:string,input:unknown){
    admin(req)
    const kind=checkKind(kindValue),locale=checkLocale(localeValue)
    await assertEntity(kind,id)
    const draft=cleanDraft(kind,input)
    return db.$transaction(async tx=>{
      const result=await tx.contentTranslation.upsert({where:{kind_entityId_locale:{kind,entityId:id,locale}},create:{kind,entityId:id,locale,draft},update:{draft}})
      await tx.auditLog.create({data:{actorId:req.user.id,action:'TRANSLATION_DRAFT_SAVED',target:`${kind}:${id}:${locale}`}})
      return result
    })
  }
    async publishTranslation(req:SessionRequest,kindValue:string,id:string,localeValue:string,reviewed:boolean){
    admin(req)
    if(!reviewed)throw new BadRequestException('Confirmez la relecture avant publication')
    const kind=checkKind(kindValue),locale=checkLocale(localeValue)
    await assertEntity(kind,id)
    const current=await db.contentTranslation.findUnique({where:{kind_entityId_locale:{kind,entityId:id,locale}}})
    if(!current)throw new NotFoundException()
    const draft=cleanDraft(kind,current.draft)
    checkComplete(kind,draft)
    return db.$transaction(async tx=>{
      const result=await tx.contentTranslation.update({where:{id:current.id},data:{published:draft,publishedAt:new Date()}})
      await tx.auditLog.create({data:{actorId:req.user.id,action:'TRANSLATION_PUBLISHED',target:`${kind}:${id}:${locale}`}})
      return result
    })
  }
    async homeDraft(req:SessionRequest) {
    admin(req)
    return db.siteContent.findUnique({where:{key:'home'}})
  }
    async saveHomeDraft(req:SessionRequest,body:HomeContentInput) {
    admin(req)
    const draft={...body}
    return db.$transaction(async tx=>{
      const content=await tx.siteContent.upsert({where:{key:'home'},create:{key:'home',draft},update:{draft}})
      await tx.auditLog.create({data:{actorId:req.user.id,action:'HOME_DRAFT_SAVED',target:'home'}})
      return content
    })
  }
    async publishHome(req:SessionRequest) {
    admin(req)
    return db.$transaction(async tx=>{
      const current=await tx.siteContent.findUnique({where:{key:'home'}})
      if(!current) throw new BadRequestException('Enregistrez le brouillon avant publication')
      const content=await tx.siteContent.update({where:{key:'home'},data:{published:current.draft as Prisma.InputJsonObject,publishedAt:new Date()}})
      await tx.auditLog.create({data:{actorId:req.user.id,action:'HOME_PUBLISHED',target:'home'}})
      return content
    })
  }
    subscribers(req:SessionRequest) {
    admin(req)
    return db.newsletterSubscriber.findMany({select:{email:true,createdAt:true,consentedAt:true,source:true},orderBy:{createdAt:'desc'},take:100})
  }
    async catalogue(req:SessionRequest) {
    admin(req)
    const [destinations,packages,articles,faqs,testimonials] = await Promise.all([db.destination.findMany(),db.travelPackage.findMany(),db.article.findMany(),db.faq.findMany(),db.testimonial.findMany()])
    return {destinations,packages,articles,faqs,testimonials}
  }
    mediaList(req:SessionRequest) {
    admin(req)
    return db.media.findMany({select:{id:true,mime:true,filename:true,createdAt:true},orderBy:{createdAt:'desc'},take:100})
  }
    upload(req:SessionRequest,file?:{buffer:Buffer;mimetype:string}) {
    admin(req)
    if (!file) throw new BadRequestException('Image manquante')
    const bytes=file.buffer
    const format=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) ? 'png'
      : bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex')) ? 'jpeg'
      : bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP' ? 'webp' : null
    if (!format || file.mimetype!=='image/'+format) throw new BadRequestException('Formats autorisés : PNG, JPEG et WebP')
    return this.write(req,'MEDIA_CREATED',tx=>tx.media.create({data:{bytes,mime:file.mimetype,filename:token()+'.'+format},select:{id:true,mime:true,filename:true}}))
  }
    createFaq(req:SessionRequest,body:FaqInput) {
    return this.write(req,'FAQ_CREATED',tx=>tx.faq.create({data:body}))
  }
    updateFaq(req:SessionRequest,id:string,body:FaqInput) {
    return this.write(req,'FAQ_UPDATED',tx=>tx.faq.update({where:{id},data:body}))
  }
    createTestimonial(req:SessionRequest,body:TestimonialInput) {
    return this.write(req,'TESTIMONIAL_CREATED',tx=>tx.testimonial.create({data:body}))
  }
    updateTestimonial(req:SessionRequest,id:string,body:TestimonialInput) {
    return this.write(req,'TESTIMONIAL_UPDATED',tx=>tx.testimonial.update({where:{id},data:body}))
  }
    deleteCatalogue(req:SessionRequest,type:string,id:string) {
    return this.write(req,'CATALOGUE_DELETED',async tx=>{
      const where={id}
      const select={id:true} as const
      if(['destinations','packages','articles','faqs','testimonials'].includes(type))await tx.contentTranslation.deleteMany({where:{kind:type,entityId:id}})
      if(type==='destinations') return tx.destination.delete({where,select})
      if(type==='packages') {
        if(await tx.request.count({where:{packageId:id}})) throw new BadRequestException('Dépubliez cette offre pour conserver l’historique des demandes')
        return tx.travelPackage.delete({where,select})
      }
      if(type==='articles') return tx.article.delete({where,select})
      if(type==='faqs') return tx.faq.delete({where,select})
      if(type==='testimonials') return tx.testimonial.delete({where,select})
      throw new NotFoundException()
    })
  }
    createArticle(req:SessionRequest,body:ArticleInput) {
    return this.write(req,'ARTICLE_CREATED',tx=>tx.article.create({data:body}))
  }
    updateArticle(req:SessionRequest,id:string,body:ArticleInput) {
    return this.write(req,'ARTICLE_UPDATED',tx=>tx.article.update({where:{id},data:body}))
  }
}
