import {BadRequestException,Body,Controller,Delete,Get,Injectable,Module,NotFoundException,Param,Patch,Post,Query,Req,UseGuards} from '@nestjs/common'
import {ApiBearerAuth} from '@nestjs/swagger'
import {Prisma} from '@prisma/client'
import {AdminWrite} from '../../common/admin-write'
import {admin,db,SessionGuard,type SessionRequest} from '../../common/runtime'
import {CruiseOfferInput} from './dto'

function validDate(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value}
function cleanInput(body:CruiseOfferInput){
  const dates=[...new Set(body.departureDates)].sort()
  if(dates.some(value=>!validDate(value)))throw new BadRequestException('Dates de départ invalides')
  if(body.published&&(!body.itinerary.length||!body.image))throw new BadRequestException('Ajoutez un itinéraire et une photographie avant publication')
  if([...body.itinerary,...body.cabinTypes].some(value=>!value.trim()||value.length>120))throw new BadRequestException('Escales ou cabines invalides')
  if(body.price===0)body.price=null
  return {...body,departureDates:dates,itinerary:body.itinerary.map(value=>value.trim()),cabinTypes:body.cabinTypes.map(value=>value.trim())}
}

@Injectable()
class CruiseAdminService extends AdminWrite {
  list(req:SessionRequest){admin(req);return db.cruiseOffer.findMany({orderBy:{updatedAt:'desc'},take:500})}
  create(req:SessionRequest,body:CruiseOfferInput){return this.write(req,'CRUISE_CREATED',tx=>tx.cruiseOffer.create({data:cleanInput(body)}))}
  update(req:SessionRequest,id:string,body:CruiseOfferInput){return this.write(req,'CRUISE_UPDATED',tx=>tx.cruiseOffer.update({where:{id},data:cleanInput(body)}))}
  hide(req:SessionRequest,id:string){return this.write(req,'CRUISE_HIDDEN',tx=>tx.cruiseOffer.update({where:{id},data:{published:false}}))}
  remove(req:SessionRequest,id:string){return this.write(req,'CRUISE_DELETED',async tx=>{
    if(await tx.request.count({where:{cruiseId:id}}))throw new BadRequestException('Cette croisière comporte des demandes : masquez-la plutôt')
    return tx.cruiseOffer.delete({where:{id}})
  })}
}

@Controller('cruises')
class PublicCruisesController {
  @Get('filters') async filters(){
    const rows=await db.cruiseOffer.findMany({where:{published:true},select:{destination:true,departurePort:true,arrivalPort:true,company:true,durationDays:true}})
    const unique=(key:'destination'|'departurePort'|'arrivalPort'|'company')=>[...new Set(rows.map(row=>row[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))
    return {destinations:unique('destination'),departurePorts:unique('departurePort'),arrivalPorts:unique('arrivalPort'),companies:unique('company'),durations:[...new Set(rows.map(row=>row.durationDays))].sort((a,b)=>a-b)}
  }
  @Get() async list(@Query('destination') destination='',@Query('departurePort') departurePort='',@Query('arrivalPort') arrivalPort='',@Query('company') company='',@Query('date') date='',@Query('duration') duration='',@Query('travelers') travelers='',@Query('sort') sort='recommended'){
    const where:Prisma.CruiseOfferWhereInput={published:true,destination:destination?{equals:destination.slice(0,120),mode:'insensitive'}:undefined,departurePort:departurePort?{equals:departurePort.slice(0,120),mode:'insensitive'}:undefined,arrivalPort:arrivalPort?{equals:arrivalPort.slice(0,120),mode:'insensitive'}:undefined,company:company?{equals:company.slice(0,120),mode:'insensitive'}:undefined,durationDays:duration?Number(duration):undefined}
    if(date&&!validDate(date))throw new BadRequestException('Date invalide')
    const count=travelers?Number(travelers):1
    if(!Number.isInteger(count)||count<1||count>500)throw new BadRequestException('Nombre de voyageurs invalide')
    if(duration&&(!Number.isInteger(Number(duration))||Number(duration)<1))throw new BadRequestException('Durée invalide')
    if(travelers)where.OR=[{maxTravelers:null},{maxTravelers:{gte:count}}]
    const rows=await db.cruiseOffer.findMany({where,orderBy:[{featured:'desc'},{title:'asc'}],take:500})
    const today=new Date().toISOString().slice(0,10)
    const matching=rows.map(row=>({...row,departureDates:row.departureDates.filter(value=>value>=today)})).filter(row=>!date||row.departureDates.some(value=>value>=date))
    if(sort==='duration')matching.sort((a,b)=>a.durationDays-b.durationDays||a.title.localeCompare(b.title,'fr'))
    if(sort==='price')matching.sort((a,b)=>(a.price??Infinity)-(b.price??Infinity)||a.title.localeCompare(b.title,'fr'))
    if(sort==='title')matching.sort((a,b)=>a.title.localeCompare(b.title,'fr'))
    return matching
  }
  @Get(':slug') async one(@Param('slug') slug:string){
    const row=await db.cruiseOffer.findFirst({where:{slug,published:true}})
    if(!row)throw new NotFoundException('Croisière indisponible')
    return {...row,departureDates:row.departureDates.filter(value=>value>=new Date().toISOString().slice(0,10))}
  }
}

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller('admin/cruises')
class AdminCruisesController {
  constructor(private readonly service:CruiseAdminService){}
  @Get() list(@Req() req:SessionRequest){return this.service.list(req)}
  @Post() create(@Req() req:SessionRequest,@Body() body:CruiseOfferInput){return this.service.create(req,body)}
  @Patch(':id') update(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:CruiseOfferInput){return this.service.update(req,id,body)}
  @Patch(':id/hide') hide(@Req() req:SessionRequest,@Param('id') id:string){return this.service.hide(req,id)}
  @Delete(':id') remove(@Req() req:SessionRequest,@Param('id') id:string){return this.service.remove(req,id)}
}

@Module({controllers:[PublicCruisesController,AdminCruisesController],providers:[CruiseAdminService,SessionGuard]})
export class CruisesModule{}
