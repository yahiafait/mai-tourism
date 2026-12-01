import {BadRequestException,Controller,Get,Injectable,Module,Param,ParseUUIDPipe,Patch,Post,Query,Req,UseGuards} from '@nestjs/common'
import {ApiBearerAuth} from '@nestjs/swagger'
import {admin,db,SessionGuard,type SessionRequest} from '../../common/runtime'
import {EmailWorker} from './worker'

@Injectable()
class NotificationsService {
 async list(req:SessionRequest){
  const where={recipientId:req.user.id}
  const [rows,unread]=await db.$transaction([
   db.notification.findMany({where,orderBy:{createdAt:'desc'},take:30,select:{id:true,type:true,title:true,message:true,titleEn:true,messageEn:true,requestId:true,createdAt:true,readAt:true}}),
   db.notification.count({where:{...where,readAt:null}})
  ])
  return {rows,unread}
 }
 async read(req:SessionRequest,id:string){
  await db.notification.updateMany({where:{id,recipientId:req.user.id,readAt:null},data:{readAt:new Date()}})
  return {ok:true}
 }
 async deliveries(req:SessionRequest,page:string){
  admin(req)
  const index=Math.max(1,Math.min(10000,Math.floor(Number(page))||1))
  const [rows,total]=await db.$transaction([
   db.emailDelivery.findMany({orderBy:{createdAt:'desc'},skip:(index-1)*25,take:25,select:{id:true,eventKey:true,recipient:true,subject:true,status:true,attempts:true,nextAttemptAt:true,lastError:true,sentAt:true,createdAt:true}}),
   db.emailDelivery.count()
  ])
  return {rows,total,page:index}
 }
 async retry(req:SessionRequest,id:string){
  admin(req)
  const updated=await db.emailDelivery.updateMany({where:{id,status:'FAILED'},data:{status:'PENDING',attempts:0,nextAttemptAt:new Date(),lockedUntil:null,lastError:''}})
  if(!updated.count)throw new BadRequestException('Seul un e-mail en échec peut être relancé')
  await db.auditLog.create({data:{actorId:req.user.id,action:'EMAIL_RETRIED',target:id}})
  return {ok:true}
 }
}

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller('me/notifications')
export class NotificationsController {
 constructor(private readonly service:NotificationsService){}
 @Get() list(@Req() req:SessionRequest){return this.service.list(req)}
 @Patch(':id/read') read(@Req() req:SessionRequest,@Param('id',new ParseUUIDPipe()) id:string){return this.service.read(req,id)}
}

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller('admin/email-deliveries')
export class EmailDeliveriesController {
 constructor(private readonly service:NotificationsService){}
 @Get() list(@Req() req:SessionRequest,@Query('page') page='1'){return this.service.deliveries(req,page)}
 @Post(':id/retry') retry(@Req() req:SessionRequest,@Param('id',new ParseUUIDPipe()) id:string){return this.service.retry(req,id)}
}

@Module({controllers:[NotificationsController,EmailDeliveriesController],providers:[SessionGuard,NotificationsService,EmailWorker]})
export class NotificationsModule {}
