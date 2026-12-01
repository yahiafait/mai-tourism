import { BadRequestException } from '@nestjs/common'
import { Kind,PaymentStatus,Role,Status } from '@prisma/client'
import { admin,db,type SessionRequest } from '../../common/runtime'

import { Injectable } from '@nestjs/common'

@Injectable()
export class DashboardService {
    async overview(req:SessionRequest,from?:string,to?:string) {
    admin(req)
    const start = from ? new Date(from) : new Date(Date.now()-30*86400000)
    const end = to ? new Date(to) : new Date()
    if (!Number.isFinite(+start) || !Number.isFinite(+end) || +start >= +end || +end - +start > 367*86400000) throw new BadRequestException('Période invalide')
    const createdAt = {gte:start,lt:end}
    const where = {createdAt}
    const previousStart=new Date(+start-(+end-+start))
    const previousCreatedAt={gte:previousStart,lt:start}
    const [clients,kinds,statuses,services,destinations,packages,latest,trends,previousRequests,previousClients] = await Promise.all([
      db.user.count({where:{createdAt,role:Role.CLIENT}}),
      db.request.groupBy({by:['kind'],where,_count:{_all:true}}),
      db.request.groupBy({by:['status'],where,_count:{_all:true}}),
      db.request.groupBy({by:['service'],where,_count:{_all:true}}),
      db.request.groupBy({by:['destinationId'],where:{createdAt,destinationId:{not:null}},_count:{destinationId:true},orderBy:{_count:{destinationId:'desc'}},take:10}),
      db.travelPackage.findMany({orderBy:{views:'desc'},take:10,select:{title:true,views:true}}),
      db.request.findMany({where,orderBy:{createdAt:'desc'},take:8,select:{id:true,name:true,kind:true,service:true,status:true,createdAt:true}}),
      db.$queryRaw<{day:string;total:number}[]>`SELECT to_char("createdAt",'YYYY-MM-DD') AS day, count(*)::int AS total FROM "Request" WHERE "createdAt" >= ${start} AND "createdAt" < ${end} GROUP BY 1 ORDER BY 1`,
      db.request.count({where:{createdAt:previousCreatedAt}}),
      db.user.count({where:{createdAt:previousCreatedAt,role:Role.CLIENT}})
    ])
    const names = await db.destination.findMany({where:{id:{in:destinations.flatMap(item=>item.destinationId?[item.destinationId]:[])}},select:{id:true,title:true}})
    const [payments,converted,agents,processing,booked,pending,capacity,pendingRequests,confirmedReservations,reservationTrends,revenueTrends] = await Promise.all([
      db.payment.aggregate({where:{createdAt,status:PaymentStatus.REUSSI},_sum:{amount:true}}),
      db.request.count({where:{createdAt,kind:Kind.DEVIS,convertedReservation:{is:{status:Status.CONFIRME}}}}),
      db.request.groupBy({by:['agentId'],where:{createdAt,agentId:{not:null},treatedAt:{not:null}},_count:{agentId:true},orderBy:{_count:{agentId:'desc'}},take:10}),
      db.$queryRaw<{hours:number|null}[]>`SELECT avg(extract(epoch FROM ("treatedAt"-"createdAt"))/3600)::float8 AS hours FROM "Request" WHERE "createdAt" >= ${start} AND "createdAt" < ${end} AND "treatedAt" IS NOT NULL`,
      db.request.groupBy({by:['packageId'],where:{createdAt,kind:Kind.RESERVATION,status:Status.CONFIRME,packageId:{not:null}},_sum:{seats:true},orderBy:{_sum:{seats:'desc'}},take:10}),
      db.request.count({where:{createdAt,kind:Kind.RESERVATION,status:{in:[Status.NOUVEAU,Status.EN_COURS]}}}),
      db.$queryRaw<{title:string;used:number;capacity:number}[]>`SELECT p.title, sum(r.seats)::int AS used, p.capacity FROM "TravelPackage" p JOIN "Request" r ON r."packageId"=p.id WHERE p.published AND (p.departure IS NULL OR p.departure>=now()) AND r.kind='RESERVATION' AND r.status='CONFIRME' GROUP BY p.id HAVING sum(r.seats) >= p.capacity * 0.8 ORDER BY used DESC LIMIT 10`,
      db.request.count({where:{createdAt,status:{in:[Status.NOUVEAU,Status.EN_COURS]}}}),
      db.request.count({where:{createdAt,kind:Kind.RESERVATION,status:Status.CONFIRME}}),
      db.$queryRaw<{day:string;total:number}[]>`SELECT to_char("createdAt",'YYYY-MM-DD') AS day, count(*)::int AS total FROM "Request" WHERE "createdAt" >= ${start} AND "createdAt" < ${end} AND kind='RESERVATION' AND status='CONFIRME' GROUP BY 1 ORDER BY 1`,
      db.$queryRaw<{day:string;total:number}[]>`SELECT to_char("createdAt",'YYYY-MM-DD') AS day, sum(amount)::int AS total FROM "Payment" WHERE "createdAt" >= ${start} AND "createdAt" < ${end} AND status='REUSSI' GROUP BY 1 ORDER BY 1`
    ])
    const agentNames = await db.user.findMany({where:{id:{in:agents.flatMap(row=>row.agentId?[row.agentId]:[])}},select:{id:true,name:true}})
    const bookedNames = await db.travelPackage.findMany({where:{id:{in:booked.flatMap(row=>row.packageId?[row.packageId]:[])}},select:{id:true,title:true}})
    const [publishedCruises,cruiseRequests,cruiseRanking]=await Promise.all([
      db.cruiseOffer.count({where:{published:true}}),
      db.request.count({where:{createdAt,cruiseId:{not:null}}}),
      db.request.groupBy({by:['cruiseId'],where:{createdAt,cruiseId:{not:null}},_count:{cruiseId:true},orderBy:{_count:{cruiseId:'desc'}},take:6})
    ])
    const cruiseNames=await db.cruiseOffer.findMany({where:{id:{in:cruiseRanking.flatMap(row=>row.cruiseId?[row.cruiseId]:[])}},select:{id:true,title:true}})
    const quotes = kinds.find(row=>row.kind===Kind.DEVIS)?._count._all || 0
    return {clients,kinds,statuses,services,packages,latest,trends,reservationTrends,revenueTrends,pending,pendingRequests,confirmedReservations,capacity,publishedCruises,cruiseRequests,cruiseRanking:cruiseRanking.map(row=>({title:cruiseNames.find(cruise=>cruise.id===row.cruiseId)?.title||'Croisière supprimée',total:row._count.cruiseId})),comparison:{requests:kinds.reduce((sum,row)=>sum+row._count._all,0),previousRequests,clients,previousClients},revenue:payments._sum.amount||0,conversion:quotes?converted/quotes:0,averageHours:processing[0]?.hours??null,
      agents:agents.map(row=>({title:agentNames.find(agent=>agent.id===row.agentId)?.name,total:row._count.agentId})),
      booked:booked.map(row=>({title:bookedNames.find(pack=>pack.id===row.packageId)?.title,total:row._sum.seats||0})),destinations:destinations.map(item=>({title:names.find(row=>row.id===item.destinationId)?.title,total:item._count.destinationId}))}
  }
}
