import {Injectable,OnModuleDestroy,OnModuleInit} from '@nestjs/common'
import nodemailer from 'nodemailer'
import {db} from '../../common/runtime'
import {openEmail,sealEmail} from './crypto'

@Injectable()
export class EmailWorker implements OnModuleInit,OnModuleDestroy {
 private timer?:NodeJS.Timeout
 private busy=false
 async onModuleInit(){
  await this.encryptLegacyBodies()
  this.timer=setInterval(()=>void this.tick(),15000)
  this.timer.unref()
  void this.tick()
 }
 onModuleDestroy(){if(this.timer)clearInterval(this.timer)}
 private async encryptLegacyBodies(){
  for(;;){
   const rows=await db.emailDelivery.findMany({where:{NOT:{body:{startsWith:'v1.'}}},select:{id:true,body:true},take:100})
   if(!rows.length)return
   for(const row of rows)await db.emailDelivery.updateMany({where:{id:row.id,body:row.body},data:{body:sealEmail(row.body)}})
  }
 }
 private async tick(){
  if(this.busy||!process.env.SMTP_URL||!process.env.MAIL_FROM)return
  this.busy=true
  try{
   const now=new Date()
   const due={OR:[{status:'PENDING',nextAttemptAt:{lte:now}},{status:'PROCESSING',lockedUntil:{lt:now}}]}
   const jobs=await db.emailDelivery.findMany({where:due,orderBy:{createdAt:'asc'},take:10})
   const transport=nodemailer.createTransport(process.env.SMTP_URL)
   for(const job of jobs){
    if(job.eventKey.startsWith('auth:')||job.eventKey.startsWith('newsletter:confirm:')){
     const hash=job.eventKey.split(':')[2]
     const challenge=hash?(job.eventKey.startsWith('auth:')
       ?await db.challenge.findUnique({where:{hash},select:{expires:true}})
       :await db.newsletterSignupChallenge.findUnique({where:{hash},select:{expires:true}})):null
     if(!challenge||challenge.expires<=now){
      await db.emailDelivery.updateMany({where:{id:job.id,...due},data:{status:'FAILED',lockedUntil:null,lastError:'EXPIRED_LINK'}})
      continue
     }
    }
    if(job.attempts>=5){
     await db.emailDelivery.updateMany({where:{id:job.id,...due},data:{status:'FAILED',lockedUntil:null,lastError:'MAX_ATTEMPTS'}})
     continue
    }
    const claimed=await db.emailDelivery.updateMany({where:{id:job.id,...due},data:{status:'PROCESSING',attempts:{increment:1},lockedUntil:new Date(Date.now()+300000)}})
    if(!claimed.count)continue
    const attempts=job.attempts+1
    try{
     await transport.sendMail({from:process.env.MAIL_FROM,to:job.recipient,subject:job.subject,text:openEmail(job.body)})
     await db.emailDelivery.update({where:{id:job.id},data:{status:'SENT',sentAt:new Date(),lockedUntil:null,lastError:''}})
    }catch(error){
     const terminal=attempts>=5
     await db.emailDelivery.update({where:{id:job.id},data:{status:terminal?'FAILED':'PENDING',lockedUntil:null,nextAttemptAt:new Date(Date.now()+Math.min(3600000,60000*2**(attempts-1))),lastError:error instanceof Error?error.name.slice(0,100):'SMTP_ERROR'}})
     console.error('Échec de livraison e-mail',job.id,`tentative ${attempts}/5`)
    }
   }
  }catch(error){console.error('Échec du traitement de la file e-mail',error instanceof Error?error.name:'UNKNOWN')}
  finally{this.busy=false}
 }
}
