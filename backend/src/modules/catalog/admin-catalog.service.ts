import { BadRequestException,NotFoundException } from '@nestjs/common'
import { Kind,Status } from '@prisma/client'
import { AdminWrite } from '../../common/admin-write'
import { admin,db,type SessionRequest } from '../../common/runtime'
import { DepartureInput,DestinationInput,PackageInput } from '../catalog/dto'

import { Injectable } from '@nestjs/common'

@Injectable()
export class AdminCatalogService extends AdminWrite {
    createDestination(req:SessionRequest,body:DestinationInput) {
    return this.write(req,'DESTINATION_CREATED',tx=>tx.destination.create({data:body}))
  }
    updateDestination(req:SessionRequest,id:string,body:DestinationInput) {
    return this.write(req,'DESTINATION_UPDATED',tx=>tx.destination.update({where:{id},data:{...body,...(body.published?{archived:false}:{})}}))
  }
    archiveDestination(req:SessionRequest,id:string) {
    return this.write(req,'DESTINATION_ARCHIVED',tx=>tx.destination.update({where:{id},data:{archived:true,published:false}}))
  }
    createPackage(req:SessionRequest,body:PackageInput) {
    return this.write(req,'PACKAGE_CREATED',tx=>tx.travelPackage.create({data:{...body,departure:body.departure?new Date(body.departure):null}}))
  }
    updatePackage(req:SessionRequest,id:string,body:PackageInput) {
    return this.write(req,'PACKAGE_UPDATED',async tx=>{
      const occupied=await tx.request.aggregate({where:{packageId:id,departureId:null,kind:Kind.RESERVATION,status:Status.CONFIRME},_sum:{seats:true}})
      if((occupied._sum.seats||0)>body.capacity) throw new BadRequestException('Capacité inférieure aux places déjà confirmées')
      return tx.travelPackage.update({where:{id},data:{...body,departure:body.departure?new Date(body.departure):null}})
    },true)
  }
    listDepartures(req:SessionRequest,id:string) {
    admin(req)
    return db.departure.findMany({where:{packageId:id},orderBy:{date:'asc'}})
  }
    createDeparture(req:SessionRequest,id:string,body:DepartureInput) {
    if(body.published&&new Date(body.date)<new Date()) throw new BadRequestException('Le départ publié doit être à venir')
    return this.write(req,'DEPARTURE_CREATED',tx=>tx.departure.create({data:{packageId:id,date:new Date(body.date),capacity:body.capacity,published:body.published}}))
  }
    updateDeparture(req:SessionRequest,id:string,body:DepartureInput) {
    return this.write(req,'DEPARTURE_UPDATED',async tx=>{
      const current=await tx.departure.findUnique({where:{id}})
      if(!current) throw new NotFoundException()
      const occupied=await tx.request.aggregate({where:{departureId:id,kind:Kind.RESERVATION,status:Status.CONFIRME},_sum:{seats:true}})
      if((occupied._sum.seats||0)>body.capacity) throw new BadRequestException('Capacité inférieure aux places confirmées')
      if((occupied._sum.seats||0)>0 && current.date.getTime()!==new Date(body.date).getTime()) throw new BadRequestException('Départ confirmé : la date ne peut pas être modifiée')
      return tx.departure.update({where:{id},data:{date:new Date(body.date),capacity:body.capacity,published:body.published}})
    },true)
  }
    deleteDeparture(req:SessionRequest,id:string) {
    return this.write(req,'DEPARTURE_DELETED',async tx=>{
      if(await tx.request.count({where:{departureId:id}})) throw new BadRequestException('Ce départ est lié à des demandes : dépubliez-le')
      return tx.departure.delete({where:{id}})
    })
  }
}
