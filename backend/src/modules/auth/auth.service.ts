import { BadRequestException,ForbiddenException,UnauthorizedException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { compare,hash } from 'bcryptjs'
import type { Request,Response } from 'express'
import { authResult,cookie,db,digest,mail,refreshAge,safePassword,token } from '../../common/runtime'
import { Credentials,Email,Register,Reset,Token } from '../auth/dto'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AuthService {
    async register(body: Register) {
    const email = body.email.toLowerCase()
    try {
      const user = await db.user.create({data:{email,name:body.name,phone:body.phone||'',password:await hash(safePassword(body.password),12)}})
      await mail(email,'Vérification de votre adresse','VERIFY',user.id)
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error
      const existing=await db.user.findUnique({where:{email}})
      if(existing&&!existing.verified&&await compare(safePassword(body.password),existing.password)){
        await mail(email,'Vérification de votre adresse','VERIFY',existing.id)
      }
    }
    return {ok:true}
  }
    async login(body: Credentials,res:Response) {
    const user = await db.user.findUnique({where:{email:body.email.toLowerCase()}})
    const valid = await compare(safePassword(body.password),user?.password || '$2b$12$Ff4P0T3Svv3U/mLHQy6qLueiqZkdDF9bQesQxZQ8ScUf1s1Ml2Gv2')
    if (!user || !valid) throw new UnauthorizedException('Identifiants invalides')
    if (!user.verified) throw new ForbiddenException('Adresse e-mail non vérifiée')
    const raw = token()
    await db.refreshToken.create({data:{hash:digest(raw),expires:new Date(Date.now()+refreshAge),userId:user.id}})
    return authResult(res,user,raw)
  }
    async refresh(req:Request,res:Response) {
    const old = req.cookies.mai_refresh
    if (typeof old !== 'string') throw new UnauthorizedException()
    const raw = token()
    const userId = await db.$transaction(async tx => {
      const record = await tx.refreshToken.findUnique({where:{hash:digest(old)},include:{user:true}})
      if (!record?.user.verified || record.expires < new Date()) throw new UnauthorizedException()
      if (!(await tx.refreshToken.deleteMany({where:{hash:record.hash}})).count) throw new UnauthorizedException()
      await tx.refreshToken.create({data:{hash:digest(raw),expires:new Date(Date.now()+refreshAge),userId:record.userId}})
      return record.userId
    })
    return authResult(res,{id:userId},raw)
  }
    async logout(req:Request,res:Response) {
    if (typeof req.cookies.mai_refresh === 'string') await db.refreshToken.deleteMany({where:{hash:digest(req.cookies.mai_refresh)}})
    res.clearCookie('mai_refresh',cookie)
    return {ok:true}
  }
    async forgot(body:Email) {
    const user = await db.user.findUnique({where:{email:body.email.toLowerCase()}})
    if (user) await mail(user.email,'Réinitialisation du mot de passe','RESET',user.id)
    return {ok:true}
  }
    verify(body:Token) { return this.consume(body.token,'VERIFY') }
    async reset(body:Reset) { return this.consume(body.token,'RESET',await hash(safePassword(body.password),12)) }
    private async consume(raw:string,kind:string,password?:string) {
    await db.$transaction(async tx => {
      const record = await tx.challenge.findUnique({where:{hash:digest(raw)}})
      if (record?.kind !== kind || record.expires < new Date()) throw new BadRequestException('Lien invalide ou expiré')
      if (!(await tx.challenge.deleteMany({where:{hash:record.hash}})).count) throw new BadRequestException('Lien expiré')
      await tx.user.update({where:{id:record.userId},data:password ? {password} : {verified:true}})
      if (password) {
        await tx.refreshToken.deleteMany({where:{userId:record.userId}})
        await tx.challenge.deleteMany({where:{userId:record.userId,kind}})
      }
    })
    return {ok:true}
  }
}
