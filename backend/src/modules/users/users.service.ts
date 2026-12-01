import { BadRequestException,NotFoundException } from '@nestjs/common'
import { Prisma,Role } from '@prisma/client'
import { AdminWrite } from '../../common/admin-write'
import { admin,db,profile,type SessionRequest } from '../../common/runtime'
import { ChangeRole,ClientNoteInput } from '../users/dto'

import { Injectable } from '@nestjs/common'

@Injectable()
export class UsersService extends AdminWrite {
    users(req:SessionRequest) {
    admin(req)
    return db.user.findMany({select:profile,orderBy:{createdAt:'desc'},take:100})
  }
    async clients(req:SessionRequest,q='',page='1') {
    admin(req)
    const term=String(q).slice(0,100)
    const index=Math.max(1,Math.min(10000,Math.floor(Number(page))||1))
    const where:Prisma.UserWhereInput={role:Role.CLIENT,OR:[{name:{contains:term,mode:'insensitive'}},{email:{contains:term,mode:'insensitive'}}]}
    const [rows,total]=await db.$transaction([db.user.findMany({where,select:{...profile,createdAt:true,_count:{select:{requests:true}}},orderBy:{createdAt:'desc'},skip:(index-1)*25,take:25}),db.user.count({where})])
    const metrics=rows.length?await db.$queryRaw<{clientId:string;reservations:number;totalSpent:number}[]>`SELECT r."clientId" AS "clientId",count(DISTINCT r.id) FILTER (WHERE r.kind='RESERVATION')::int AS reservations,coalesce(sum(p.amount) FILTER (WHERE p.status='REUSSI'),0)::int AS "totalSpent" FROM "Request" r LEFT JOIN "Payment" p ON p."requestId"=r.id WHERE r."clientId" IN (${Prisma.join(rows.map(row=>row.id))}) GROUP BY r."clientId"` : []
    return {rows:rows.map(row=>({...row,reservations:metrics.find(metric=>metric.clientId===row.id)?.reservations||0,totalSpent:metrics.find(metric=>metric.clientId===row.id)?.totalSpent||0})),total,page:index}
  }
    async client(req:SessionRequest,id:string) {
    admin(req)
    const user=await db.user.findFirst({where:{id,role:Role.CLIENT},select:{...profile,createdAt:true,requests:{select:{id:true,kind:true,status:true,service:true,createdAt:true},orderBy:{createdAt:'desc'},take:100},clientNotes:{orderBy:{createdAt:'desc'},take:100}}})
    if(!user) throw new NotFoundException()
    const [payments,spent]=await Promise.all([db.payment.findMany({where:{request:{clientId:id}},select:{id:true,amount:true,status:true,method:true,createdAt:true,requestId:true},orderBy:{createdAt:'desc'},take:100}),db.payment.aggregate({where:{request:{clientId:id},status:'REUSSI'},_sum:{amount:true}})])
    return {...user,payments,totalSpent:spent._sum.amount||0}
  }
    async addClientNote(req:SessionRequest,id:string,body:ClientNoteInput) {
    admin(req)
    if(!await db.user.findFirst({where:{id,role:Role.CLIENT},select:{id:true}})) throw new NotFoundException()
    return this.write(req,'CLIENT_NOTE_CREATED',tx=>tx.clientNote.create({data:{clientId:id,authorId:req.user.id,text:body.text.trim()}}))
  }
    async changeRole(req:SessionRequest,id:string,body:ChangeRole) {
    admin(req)
    if (req.user.id===id) throw new BadRequestException('Votre propre rôle ne peut pas être modifié ici')
    return this.write(req,'ROLE_UPDATED',async tx=>{
      const user=await tx.user.update({where:{id},data:body,select:profile})
      if (body.role!==Role.AGENT) await tx.request.updateMany({where:{agentId:id},data:{agentId:null}})
      await tx.refreshToken.deleteMany({where:{userId:id}})
      return user
    })
  }
}
