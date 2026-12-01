import { NotFoundException } from '@nestjs/common'
import { Kind,Prisma } from '@prisma/client'
import { db,profile,type SessionRequest } from '../../common/runtime'
import { ProfileInput } from '../users/dto'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AccountService {
    me(req:SessionRequest) {return db.user.findUnique({where:{id:req.user.id},select:profile})}
    updateProfile(req:SessionRequest,body:ProfileInput) {
    return db.user.update({where:{id:req.user.id},data:body,select:profile})
  }
    mine(req:SessionRequest) {
    return db.request.findMany({where:{clientId:req.user.id},select:{id:true,kind:true,service:true,status:true,createdAt:true,message:true,package:{select:{title:true}},cruise:{select:{title:true}}},orderBy:{createdAt:'desc'},take:100})
  }
    async myHistory(req:SessionRequest,kind='',page='1') {
    const index=Math.max(1,Math.min(10000,Math.floor(Number(page))||1))
    const where:Prisma.RequestWhereInput={clientId:req.user.id,kind:Object.values(Kind).includes(kind as Kind)?kind as Kind:undefined}
    const [rows,total]=await db.$transaction([
      db.request.findMany({where,select:{id:true,kind:true,service:true,status:true,createdAt:true,updatedAt:true,message:true,package:{select:{title:true}},destination:{select:{title:true}},cruise:{select:{title:true}}},orderBy:{createdAt:'desc'},skip:(index-1)*10,take:10}),
      db.request.count({where})
    ])
    return {rows,total,page:index}
  }
    async myRequest(req:SessionRequest,id:string) {
    const item=await db.request.findFirst({where:{id,clientId:req.user.id},select:{id:true,kind:true,service:true,status:true,createdAt:true,updatedAt:true,message:true,name:true,email:true,phone:true,seats:true,package:{select:{title:true}},destination:{select:{title:true}},cruise:{select:{title:true}},departure:{select:{date:true}}}})
    if(!item) throw new NotFoundException()
    return item
  }
}
