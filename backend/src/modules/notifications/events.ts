import {Kind,Prisma,Role,Status} from '@prisma/client'
import {origin} from '../../common/runtime'
import {sealEmail} from './crypto'
const emailReady=()=>Boolean(process.env.SMTP_URL&&process.env.MAIL_FROM)
const publicLink=()=>process.env.PREVIEW_ORIGIN||origin

type NewRequest={id:string;kind:Kind;clientId:string|null;email:string}
type ChangedRequest=NewRequest&{agentId:string|null;status:Status}

export async function notifyRequestCreated(tx:Prisma.TransactionClient,item:NewRequest){
 const admins=await tx.user.findMany({where:{role:Role.ADMIN},select:{id:true,email:true,verified:true}})
 const recipients=admins.map(user=>({recipientId:user.id,eventKey:`request:${item.id}`,type:'REQUEST_CREATED',title:item.kind===Kind.RESERVATION?'Nouvelle réservation':'Nouvelle demande',message:`Une demande ${item.id} a été enregistrée.`,titleEn:item.kind===Kind.RESERVATION?'New booking':'New request',messageEn:`Request ${item.id} has been created.`,requestId:item.id}))
 if(item.clientId)recipients.push({recipientId:item.clientId,eventKey:`request:${item.id}`,type:'REQUEST_CREATED',title:'Demande enregistrée',message:`Votre demande ${item.id} a été reçue.`,titleEn:'Request received',messageEn:`Your request ${item.id} has been received.`,requestId:item.id})
 if(recipients.length)await tx.notification.createMany({data:recipients,skipDuplicates:true})
 if(emailReady()){
  const recipients=new Set(admins.filter(user=>user.verified).map(user=>user.email))
  if(item.kind===Kind.CONTACT&&process.env.CONTACT_NOTIFICATION_TO)recipients.add(process.env.CONTACT_NOTIFICATION_TO)
  for(const recipient of recipients){
   await tx.emailDelivery.create({data:{eventKey:`staff-request:${item.id}:${recipient}`,recipient,subject:item.kind===Kind.RESERVATION?'Nouvelle réservation — MAI Tourisme':'Nouvelle demande — MAI Tourisme',body:sealEmail(`Une nouvelle demande a été enregistrée. Référence : ${item.id}\nConsultez le back-office : ${publicLink()}/admin/demandes`)}})
  }
 }
 const booking=item.kind===Kind.RESERVATION
 const subject=booking?'Votre demande de réservation MAI Tourisme':'Votre demande MAI Tourisme a été reçue'
 const follow=item.clientId?`\nSuivez votre demande dans votre espace client : ${publicLink()}/espace-client`:''
 const body=booking
  ?`Votre demande de réservation ${item.id} a été reçue. Notre équipe doit l’examiner avant toute confirmation.${follow}`
  :`Votre demande ${item.id} a été reçue par MAI Tourisme. Un conseiller prendra contact avec vous après examen.${follow}`
 await tx.emailDelivery.create({data:{eventKey:booking?`booking:${item.id}`:`receipt:${item.id}`,recipient:item.email,subject,body:sealEmail(body),lastError:emailReady()?'':'SMTP_NOT_CONFIGURED'}})
}

export async function notifyRequestChanged(tx:Prisma.TransactionClient,before:ChangedRequest,after:ChangedRequest,activityId:string){
 if(after.agentId&&after.agentId!==before.agentId){
  await tx.notification.create({data:{recipientId:after.agentId,eventKey:`assignment:${activityId}`,type:'REQUEST_ASSIGNED',title:'Demande affectée',message:`La demande ${after.id} vous a été attribuée.`,titleEn:'Request assigned',messageEn:`Request ${after.id} has been assigned to you.`,requestId:after.id}})
  const agent=await tx.user.findUnique({where:{id:after.agentId},select:{email:true,verified:true}})
  if(emailReady()&&agent?.verified)await tx.emailDelivery.create({data:{eventKey:`assignment:${activityId}`,recipient:agent.email,subject:'Demande affectée — MAI Tourisme',body:sealEmail(`La demande ${after.id} vous a été attribuée.\nConsultez-la dans le back-office : ${publicLink()}/admin/demandes`)}})
 }
 if(after.clientId&&after.status!==before.status){
  const status={NOUVEAU:'nouvelle',EN_COURS:'en cours',CONFIRME:'confirmée',ANNULE:'annulée',TRAITE:'traitée'}[after.status]
  const statusEn={NOUVEAU:'new',EN_COURS:'in progress',CONFIRME:'confirmed',ANNULE:'cancelled',TRAITE:'processed'}[after.status]
  await tx.notification.create({data:{recipientId:after.clientId,eventKey:`status:${activityId}`,type:'STATUS_CHANGED',title:'Statut mis à jour',message:`Votre demande ${after.id} est ${status}.`,titleEn:'Status updated',messageEn:`Your request ${after.id} is ${statusEn}.`,requestId:after.id}})
  if(emailReady()&&(after.status===Status.CONFIRME||after.status===Status.ANNULE)){
   await tx.emailDelivery.create({data:{eventKey:`status:${activityId}`,recipient:after.email,subject:'Mise à jour de votre demande MAI Tourisme',body:sealEmail(`Le statut de votre demande ${after.id} est ${status}.\nConsultez les détails dans votre espace client : ${publicLink()}/espace-client`)}})
  }
 }
}
