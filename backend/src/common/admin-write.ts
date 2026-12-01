import {BadRequestException,NotFoundException} from '@nestjs/common'
import {Prisma} from '@prisma/client'
import {admin,db,type SessionRequest} from './runtime'

export abstract class AdminWrite {
  protected async write<T extends {id:string}>(req:SessionRequest,action:string,save:(tx:Prisma.TransactionClient)=>Promise<T>,serializable=false) {
    admin(req)
    try {
      return await db.$transaction(async tx => {
        const record = await save(tx)
        await tx.auditLog.create({data:{actorId:req.user.id,action,target:record.id}})
        return record
      },serializable?{isolationLevel:Prisma.TransactionIsolationLevel.Serializable}:{})
    } catch(error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') throw new NotFoundException()
        if (error.code === 'P2034') throw new BadRequestException('Modification concurrente. Rechargez les données.')
        if (['P2002','P2003','P2020'].includes(error.code)) throw new BadRequestException('Identifiant déjà utilisé ou valeur invalide')
      }
      throw error
    }
  }
}
