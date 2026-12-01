import { BadRequestException,NotFoundException } from '@nestjs/common'
import { Kind,Priority,Prisma,Role,Status } from '@prisma/client'
import { admin,db,requestScope,staff,type SessionRequest } from '../../common/runtime'
import { reservationFits } from '../../rules'
import { ChangeRequest } from '../requests/dto'
import {notifyRequestChanged} from '../notifications/events'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AdminRequestsService {
    async requests(req:SessionRequest,q='',status='',page='1',kind='',service='',from='',to='',destinationId='',priority='',agentId='',exportFlag='') {
    staff(req)
    const term = String(q).slice(0,100)
    const start=from?new Date(from):undefined
    const end=to?new Date(to):undefined
    if ((start&&!Number.isFinite(+start)) || (end&&!Number.isFinite(+end)) || (start&&end&&start>=end)) throw new BadRequestException('Période invalide')
    const where:Prisma.RequestWhereInput = {...requestScope(req),createdAt:start||end?{gte:start,lt:end}:undefined,
      kind:Object.values(Kind).includes(kind as Kind)?kind as Kind:undefined,
      priority:Object.values(Priority).includes(priority as Priority)?priority as Priority:undefined,
      service:typeof service==='string'&&service?service:undefined,
      destinationId:typeof destinationId==='string'&&destinationId?destinationId:undefined,agentId:req.user.role===Role.ADMIN&&agentId?agentId:undefined,status:Object.values(Status).includes(status as Status)?status as Status:undefined,
      OR:[{id:{contains:term,mode:'insensitive'}},{name:{contains:term,mode:'insensitive'}},{email:{contains:term,mode:'insensitive'}},{phone:{contains:term}}]}
    const index = Math.max(1,Math.min(10000,Math.floor(Number(page)) || 1))
    const exporting=exportFlag==='1'
    const [rows,total] = await db.$transaction([db.request.findMany({where,include:{destination:{select:{title:true}},package:{select:{title:true}},cruise:{select:{title:true}},departure:{select:{date:true}},payments:{select:{amount:true,status:true}}},orderBy:{createdAt:'desc'},skip:exporting?0:(index-1)*25,take:exporting?5001:25}),db.request.count({where})])
    if(exporting&&total>5000) throw new BadRequestException('Export limité à 5 000 demandes. Affinez les filtres.')
    return {rows,total,page:index}
  }
    async requestActivity(req:SessionRequest,id:string) {
    staff(req)
    if(!await db.request.findFirst({where:{id,...requestScope(req)},select:{id:true}})) throw new NotFoundException()
    return db.requestActivity.findMany({where:{requestId:id},orderBy:{createdAt:'desc'},take:100})
  }
    async update(req:SessionRequest,id:string,body:ChangeRequest) {
    staff(req)
    if (body.agentId) {
      admin(req)
      if (!await db.user.findFirst({where:{id:body.agentId,role:Role.AGENT}})) throw new BadRequestException('Agent introuvable')
    }
    if (body.sourceQuoteId) admin(req)
    return db.$transaction(async tx => {
      const current = await tx.request.findFirst({where:{id,...requestScope(req)}})
      if (!current) throw new NotFoundException()
      if (body.sourceQuoteId) {
        const quote = await tx.request.findFirst({where:{id:body.sourceQuoteId,kind:Kind.DEVIS,clientId:current.clientId}})
        if (!quote || !current.clientId || current.kind!==Kind.RESERVATION) throw new BadRequestException('Devis incompatible')
      }
      if (current.kind===Kind.RESERVATION && current.packageId && body.status===Status.CONFIRME && current.status!==Status.CONFIRME) {
        const pack = await tx.travelPackage.findUniqueOrThrow({where:{id:current.packageId}})
        const departureRecord=current.departureId?await tx.departure.findUniqueOrThrow({where:{id:current.departureId}}):null
        const occupied = await tx.request.aggregate({where:{kind:Kind.RESERVATION,status:Status.CONFIRME,packageId:pack.id,departureId:current.departureId||null},_sum:{seats:true}})
        if (!reservationFits(departureRecord?.capacity||pack.capacity,occupied._sum.seats||0,current.seats)) throw new BadRequestException('Capacité insuffisante')
      }
      const treatedAt = !current.treatedAt && body.status && ([Status.CONFIRME,Status.TRAITE,Status.ANNULE] as Status[]).includes(body.status) ? new Date() : undefined
      const changed = await tx.request.updateMany({where:{id,...requestScope(req)},data:{...body,treatedAt}})
      if (!changed.count) throw new NotFoundException()
      const activity=await tx.requestActivity.create({data:{requestId:id,actorId:req.user.id,action:'UPDATE',beforeStatus:current.status,afterStatus:body.status||current.status,note:body.notes!==undefined&&body.notes!==current.notes?body.notes:''}})
      await tx.auditLog.create({data:{actorId:req.user.id,action:'REQUEST_UPDATED',target:id}})
      const updated=await tx.request.findUniqueOrThrow({where:{id}})
      await notifyRequestChanged(tx,current,updated,activity.id)
      return updated
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable}).catch(error=>{
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034','P2002'].includes(error.code)) throw new BadRequestException('Modification concurrente ou devis déjà utilisé. Rechargez la demande.')
      throw error
    })
  }
    async deleteRequest(req:SessionRequest,id:string) {
    admin(req)
    return db.$transaction(async tx => {
      if (await tx.payment.count({where:{requestId:id}})) throw new BadRequestException('Cette réservation comporte des paiements')
      if (!(await tx.request.deleteMany({where:{id}})).count) throw new NotFoundException()
      await tx.auditLog.create({data:{actorId:req.user.id,action:'REQUEST_DELETED',target:id}})
      return {ok:true}
    })
  }
}
