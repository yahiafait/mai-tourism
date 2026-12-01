import { NotFoundException } from '@nestjs/common'
import { Kind,Prisma,Status } from '@prisma/client'
import { db } from '../../common/runtime'
import { netPrice } from '../../rules'
import {localizeOne,localizeRows,type PublicLocale} from '../content/translations'

import { Injectable } from '@nestjs/common'

@Injectable()
export class PublicCatalogService {
    async destinations(q = '',locale:PublicLocale='fr') {
    return localizeRows('destinations',await db.destination.findMany({where:{published:true,title:{contains:String(q).slice(0,100),mode:'insensitive'}},orderBy:{title:'asc'},take:100}),locale)
  }
    async destinationSearch(q='',country='',region='',minPrice='',maxPrice='',minDays='',maxDays='',sort='title',page='1',locale:PublicLocale='fr') {
    const term=String(q).slice(0,100)
    const destinations=await db.destination.findMany({where:{published:true,country:country?{equals:String(country).slice(0,100),mode:'insensitive'}:undefined,region:region?{equals:String(region).slice(0,100),mode:'insensitive'}:undefined,
      OR:[{title:{contains:term,mode:'insensitive'}},{country:{contains:term,mode:'insensitive'}},{region:{contains:term,mode:'insensitive'}}]},
      include:{packages:{where:{published:true},select:{price:true,discount:true,days:true}}},orderBy:{title:'asc'}})
    const minP=Math.max(0,Number(minPrice)||0),maxP=Math.max(0,Number(maxPrice)||0),minD=Math.max(0,Number(minDays)||0),maxD=Math.max(0,Number(maxDays)||0)
    const matching=destinations.map(({packages,...destination})=>({
      ...destination,fromPrice:packages.length?Math.min(...packages.map(pack=>netPrice(pack.price,pack.discount))):null,
      matches:packages.some(pack=>{const price=netPrice(pack.price,pack.discount);return (!minP||price>=minP)&&(!maxP||price<=maxP)&&(!minD||pack.days>=minD)&&(!maxD||pack.days<=maxD)})
    })).filter(destination=>(!minP&&!maxP&&!minD&&!maxD)||destination.matches)
    matching.sort((a,b)=>sort==='title-desc'?b.title.localeCompare(a.title,'fr'):sort==='country'?a.country.localeCompare(b.country,'fr')||a.title.localeCompare(b.title,'fr'):a.title.localeCompare(b.title,'fr'))
    const index=Math.max(1,Math.min(Math.max(1,Math.ceil(matching.length/9)),Math.floor(Number(page))||1))
    const rows=matching.slice((index-1)*9,index*9).map(({matches,...destination})=>destination)
    return {rows:await localizeRows('destinations',rows,locale),total:matching.length,page:index}
  }
    async destinationFilters() {
    const rows=await db.destination.findMany({where:{published:true},select:{country:true,region:true}})
    return {countries:[...new Set(rows.map(row=>row.country))].sort(),regions:[...new Set(rows.map(row=>row.region).filter(Boolean))].sort()}
  }
    async destination(slug:string,locale:PublicLocale='fr') {
    const result = await db.destination.findFirst({where:{slug,published:true},include:{packages:{where:{published:true}}}})
    if (!result) throw new NotFoundException()
    const localized=await localizeOne('destinations',result,locale)
    return {...localized,packages:await localizeRows('packages',result.packages,locale),fromPrice:result.packages.length?Math.min(...result.packages.map(pack=>netPrice(pack.price,pack.discount))):null}
  }
    async packages(q = '',service?:string,budget?:string,depart?:string,voyageurs?:string,locale:PublicLocale='fr') {
    const price = Number(budget)
    const maxPrice=price > 0 && price <= 2147483647 ? Math.floor(price) : null
    const departure = depart ? new Date(depart) : null
    const seats = Math.min(500,Math.max(1,Math.floor(Number(voyageurs)) || 1))
    const where:Prisma.TravelPackageWhereInput={published:true,destination:{published:true},service:typeof service === 'string' && service ? service : undefined,
      OR:[{title:{contains:String(q).slice(0,100),mode:'insensitive'}},{destination:{title:{contains:String(q).slice(0,100),mode:'insensitive'}}}]}
    const available:Array<Prisma.TravelPackageGetPayload<{include:{destination:true}}>&{remaining:number;departures:{id:string;date:Date;capacity:number;remaining:number}[]}>=[]
    let cursor:string|undefined
    while (available.length<100) {
      const batch=await db.travelPackage.findMany({where,include:{destination:true,departures:{where:{published:true},select:{id:true,date:true,capacity:true},orderBy:{date:'asc'}},_count:{select:{departures:true}}},orderBy:[{featured:'desc'},{title:'asc'},{id:'asc'}],take:100,...(cursor?{cursor:{id:cursor},skip:1}:{})})
      if (!batch.length) break
      const occupied=await db.request.groupBy({by:['packageId','departureId'],where:{packageId:{in:batch.map(pack=>pack.id)},kind:Kind.RESERVATION,status:Status.CONFIRME},_sum:{seats:true}})
      const used=new Map(occupied.map(row=>[row.departureId||row.packageId,row._sum.seats||0]))
      for(const pack of batch) {
        if(maxPrice!==null && netPrice(pack.price,pack.discount)>maxPrice) continue
        const {_count,departures,...base}=pack
        if(_count.departures) {
          const options=departures.filter(item=>item.date>=new Date() && (!departure||!Number.isFinite(+departure)||item.date>=departure)).map(item=>({...item,remaining:Math.max(0,item.capacity-(used.get(item.id)||0))}))
          const first=options.find(item=>item.remaining>=seats)
          if(first)available.push({...base,departure:first.date,remaining:first.remaining,departures:options})
        } else {
          const remaining=Math.max(0,pack.capacity-(used.get(pack.id)||0))
          if(remaining>=seats && (!departure||!Number.isFinite(+departure)||!pack.departure||pack.departure>=departure))available.push({...base,remaining,departures:[]})
        }
      }
      cursor=batch[batch.length-1].id
      if (batch.length<100) break
    }
    return localizeRows('packages',available.slice(0,100),locale)
  }
    async pack(slug:string,locale:PublicLocale='fr') {
    const result = await db.travelPackage.findFirst({where:{slug,published:true,destination:{published:true}},include:{destination:true,departures:{where:{published:true},orderBy:{date:'asc'}},_count:{select:{departures:true}}}})
    if (!result) throw new NotFoundException()
    await db.travelPackage.update({where:{id:result.id},data:{views:{increment:1}}})
    const occupied = await db.request.groupBy({by:['departureId'],where:{packageId:result.id,kind:Kind.RESERVATION,status:Status.CONFIRME},_sum:{seats:true}})
    const used=new Map(occupied.map(row=>[row.departureId,row._sum.seats||0]))
    const departures=result.departures.filter(item=>item.date>=new Date()).map(item=>({...item,remaining:Math.max(0,item.capacity-(used.get(item.id)||0))}))
    const remaining=result._count.departures?departures.reduce((sum,item)=>sum+item.remaining,0):Math.max(0,result.capacity-(used.get(null)||0))
    const {_count,...publicResult}=result
    return {...await localizeOne('packages',publicResult,locale),destination:await localizeOne('destinations',result.destination,locale),departures,remaining}
  }
}
