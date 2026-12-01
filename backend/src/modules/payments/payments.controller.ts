import {BadRequestException,Body,Controller,Delete,Get,Module,NotFoundException,Param,Patch,Post,Put,Query,Req,Res,UploadedFile,UseGuards,UseInterceptors} from '@nestjs/common'
import {FileInterceptor} from '@nestjs/platform-express'
import {ApiBearerAuth} from '@nestjs/swagger'
import {Kind,PaymentMethod,PaymentStatus,Prisma,Priority,Role,Status} from '@prisma/client'
import {compare,hash} from 'bcryptjs'
import type {Request,Response} from 'express'
import nodemailer from 'nodemailer'
import {netPrice,passwordFitsBcrypt,reservationFits} from '../../rules'
import {admin,authResult,cookie,db,digest,identity,jwt,mail,origin,profile,refreshAge,requestScope,safePassword,SessionGuard,staff,token,type SessionRequest} from '../../common/runtime'
import {Credentials,Email,Register,Reset,Token} from '../auth/dto'
import {ChangeRequest,Submission} from '../requests/dto'
import {ChangeRole,ClientNoteInput,ProfileInput} from '../users/dto'
import {ArticleInput,FaqInput,HomeContentInput,NewsletterSignup,TestimonialInput} from '../content/dto'
import {PaymentInput,PaymentUpdate} from '../payments/dto'
import {DepartureInput,DestinationInput,PackageInput} from '../catalog/dto'
import {AdminWrite} from '../../common/admin-write'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class PaymentsController extends AdminWrite {
  @Get('payments') payments(@Req() req:SessionRequest) {
    admin(req)
    return db.payment.findMany({include:{request:{select:{name:true}}},orderBy:{createdAt:'desc'},take:100})
  }
  @Post('payments') async createPayment(@Req() req:SessionRequest,@Body() body:PaymentInput) {
    admin(req)
    return this.write(req,'PAYMENT_CREATED',async tx=>{
      const reservation = await tx.request.findFirst({where:{id:body.requestId,kind:Kind.RESERVATION,status:Status.CONFIRME}})
      if (!reservation) throw new BadRequestException('La réservation doit être confirmée')
      return tx.payment.create({data:body})
    })
  }
  @Patch('payments/:id') async updatePayment(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:PaymentUpdate) {
    return this.write(req,'PAYMENT_UPDATED',async tx=>{
      const payment = await tx.payment.findUnique({where:{id},include:{request:true}})
      if (!payment) throw new NotFoundException()
      if (body.status===PaymentStatus.REUSSI && payment.request.status!==Status.CONFIRME) throw new BadRequestException('La réservation doit être confirmée')
      return tx.payment.update({where:{id},data:body})
    })
  }
}

@Module({controllers:[PaymentsController],providers:[SessionGuard]})
export class PaymentsModule {}
