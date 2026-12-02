import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PrismaClient} from '@prisma/client'
import {openEmail} from '../dist/modules/notifications/crypto.js'

const base=process.env.TEST_API_URL
if(!base||process.env.TEST_ALLOW_MUTATIONS!=='1'||!['localhost','127.0.0.1'].includes(new URL(base).hostname)){
 throw new Error('Les tests d’intégration modifient les données : définissez TEST_API_URL sur une instance QA locale isolée et TEST_ALLOW_MUTATIONS=1.')
}
const adminPassword=process.env.DEMO_ADMIN_PASSWORD
const clientPassword=process.env.DEMO_CLIENT_PASSWORD
async function request(path,{body,token,cookie,language,method=body?'POST':'GET'}={}){
 const headers={}
 if(body)headers['Content-Type']='application/json'
 if(token)headers.Authorization='Bearer '+token
 if(cookie)headers.Cookie=cookie
 if(language)headers['Accept-Language']=language
 let response=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined})
 if(response.status===429 && (path.startsWith('/auth/')||path==='/requests'||path.startsWith('/newsletter'))){
  const retryAfter=Math.max(1,Number(response.headers.get('retry-after'))||60)
  await new Promise(resolve=>setTimeout(resolve,retryAfter*1000+250))
  response=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined})
 }
 return response
}
async function login(email,password){
 assert.ok(password,'Configurez les mots de passe du seed')
 const response=await request('/auth/login',{body:{email,password}})
 assert.equal(response.status,201)
 return {...await response.json(),cookie:response.headers.get('set-cookie').split(';')[0]}
}
const sample={kind:'CONTACT',email:'integration@example.test',name:'Camille Intégration',phone:'0600000000',message:'Message de test automatisé.',service:'Contact',consent:true,details:{detail_sujet:'Question sur un voyage'}}

test('le domaine de démonstration est autorisé pour les formulaires',async()=>{
 const allowed=await fetch(base+'/health',{method:'OPTIONS',headers:{Origin:'https://preview.example.test','Access-Control-Request-Method':'POST'}})
 assert.equal(allowed.status,204)
 assert.equal(allowed.headers.get('access-control-allow-origin'),'https://preview.example.test')
 const denied=await fetch(base+'/health',{method:'POST',headers:{Origin:'https://unknown.example.test'}})
 assert.equal(denied.status,403)
})

test('création du compte client, renvoi du lien, validation puis connexion',async()=>{
 const db=new PrismaClient()
 const email=`qa-client-${Date.now()}@example.test`
 const password='Compte-client-de-test-2026!'
 const body={email,name:'Client de test',password}
 try{
  assert.equal((await request('/auth/register',{body})).status,201)
  assert.equal((await request('/auth/login',{body:{email,password}})).status,403)
  const user=await db.user.findUniqueOrThrow({where:{email}})
  assert.equal(user.role,'CLIENT')
  assert.equal(user.verified,false)
  const first=await db.emailDelivery.findFirstOrThrow({where:{recipient:email,eventKey:{startsWith:'auth:VERIFY:'}}})
  const firstToken=new URL(openEmail(first.body)).searchParams.get('token')
  assert.ok(firstToken)
  assert.equal((await request('/auth/register',{body})).status,201)
  assert.equal(await db.challenge.count({where:{userId:user.id,kind:'VERIFY'}}),1)
  assert.equal((await request('/auth/verify-email',{body:{token:firstToken}})).status,400)
  const challenge=await db.challenge.findFirstOrThrow({where:{userId:user.id,kind:'VERIFY'}})
  const latest=await db.emailDelivery.findUniqueOrThrow({where:{eventKey:`auth:VERIFY:${challenge.hash}`}})
  const token=new URL(openEmail(latest.body)).searchParams.get('token')
  assert.ok(token&&token!==firstToken)
  const deadline=Date.now()+20000
  let delivery=latest
  while(delivery.status!=='SENT'&&Date.now()<deadline){
   await new Promise(resolve=>setTimeout(resolve,500))
   delivery=await db.emailDelivery.findUniqueOrThrow({where:{id:latest.id}})
  }
  assert.equal(delivery.status,'SENT')
  assert.equal((await request('/auth/verify-email',{body:{token}})).status,201)
  assert.equal((await request('/auth/login',{body:{email,password}})).status,201)
 }finally{
  await db.user.deleteMany({where:{email}})
  await db.$disconnect()
 }
})

test('les cinq sections du catalogue enregistrent leurs modifications',async()=>{
 const {accessToken}=await login('admin@example.test',adminPassword)
 const suffix=Date.now().toString(36)
 const created=[]
 const cases=[
  {kind:'destinations',body:{slug:'qa-destination-'+suffix,title:'Destination QA',country:'Maroc',region:'Test',description:'Destination pour vérifier la modification.',image:'/images/hero.jpg',gallery:[],published:false},change:{title:'Destination QA modifiée',region:'Région modifiée'}},
  {kind:'packages',body:{slug:'qa-package-'+suffix,title:'Offre QA',description:'Offre pour vérifier la modification.',image:'/images/hero.jpg',gallery:[],service:'Voyages',price:1000,days:3,capacity:4,discount:0,featured:false,published:false},change:{title:'Offre QA modifiée',price:1250}},
  {kind:'articles',body:{slug:'qa-article-'+suffix,title:'Article QA',description:'Article pour vérifier la modification.',body:'Contenu de l’article QA.',image:'/images/hero.jpg',published:false},change:{title:'Article QA modifié',body:'Contenu modifié de l’article QA.'}},
  {kind:'faqs',body:{title:'Question QA',description:'Réponse de test.',service:'Voyages',published:false},change:{title:'Question QA modifiée',description:'Réponse modifiée.'}},
  {kind:'testimonials',body:{title:'Témoignage QA',description:'Avis de test.',published:false},change:{title:'Témoignage QA modifié',description:'Avis modifié.'}},
 ]
 try{
  for(const entry of cases){
   const body=entry.kind==='packages'?{...entry.body,destinationId:created[0].id}:entry.body
   const response=await request('/admin/'+entry.kind,{body,token:accessToken})
   assert.equal(response.status,201,entry.kind+' création')
   const item=await response.json()
   created.push({kind:entry.kind,id:item.id})
   const updated=await request('/admin/'+entry.kind+'/'+item.id,{method:'PATCH',body:{...body,...entry.change},token:accessToken})
   assert.equal(updated.status,200,entry.kind+' modification')
   const catalogue=await (await request('/admin/catalogue',{token:accessToken})).json()
   const saved=catalogue[entry.kind].find(row=>row.id===item.id)
   assert.ok(saved,entry.kind+' visible dans le catalogue')
   for(const [key,value] of Object.entries(entry.change))assert.equal(saved[key],value,entry.kind+' '+key)
  }
 }finally{
  for(const {kind,id} of created.reverse())await request('/admin/catalogue/'+kind+'/'+id,{method:'DELETE',token:accessToken})
 }
})

test('chaque réponse API porte un identifiant de requête distinct',async()=>{
 const first=await request('/health')
 const second=await request('/health')
 assert.equal(first.status,200)
 assert.equal(second.status,200)
 assert.match(first.headers.get('x-request-id')||'',/^[0-9a-f-]{36}$/)
 assert.notEqual(first.headers.get('x-request-id'),second.headers.get('x-request-id'))
})

test('la demande maritime libre et la fiche croisière directe fonctionnent',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const db=new PrismaClient()
 const slug='qa-croisiere-'+Date.now().toString(36)
 const offer={slug,title:'Croisière maritime QA',description:'Offre de test pour vérifier le lien direct et le parcours maritime.',image:'/images/hero.jpg',gallery:[],destination:'Méditerranée',departurePort:'Casablanca',arrivalPort:'Barcelone',company:'Compagnie QA',ship:'',durationDays:5,departureDates:[],maxTravelers:null,price:null,promotionText:'',itinerary:['Barcelone'],cabinTypes:[],inclusions:'',exclusions:'',conditions:'',featured:false,published:true}
 let cruiseId='',requestId=''
 try{
  const created=await request('/admin/cruises',{body:offer,token:admin.accessToken})
  assert.equal(created.status,201,created.status===201?'':await created.text())
  cruiseId=(await created.json()).id
  const direct=await fetch('http://web:3000/croisieres/'+slug)
  assert.equal(direct.status,200)
  assert.match(await direct.text(),/Croisière maritime QA/)
  const free={kind:'BILLETTERIE',email:'integration@example.test',name:'Camille Intégration',phone:'+212600000000',message:'Je souhaite rejoindre Barcelone et recevoir une proposition maritime.',service:'Billetterie',details:{detail_transport:'CROISIERE',detail_trajet:'Aller simple',detail_depart:'Casablanca',detail_destination:'Barcelone',detail_date:'',detail_retour:'',detail_duree:'Une semaine',detail_classe:'À définir',detail_voyageurs:'2'}}
  const submitted=await request('/requests',{body:free})
  assert.equal(submitted.status,201,submitted.status===201?'':await submitted.text())
  requestId=(await submitted.json()).id
  const saved=await db.request.findUniqueOrThrow({where:{id:requestId}})
  assert.equal(saved.service,'Billetterie · Croisière')
  assert.equal(saved.seats,2)
  assert.equal(saved.cruiseId,null)
  assert.equal(saved.details.detail_destination,'Barcelone')
 }finally{
  if(requestId)await request('/admin/requests/'+requestId,{method:'DELETE',token:admin.accessToken})
  if(cruiseId)await request('/admin/cruises/'+cruiseId,{method:'DELETE',token:admin.accessToken})
  await db.$disconnect()
 }
})

test('notifications internes : destinataires, lecture et affectation',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const agent=await login('agent@example.test',adminPassword)
 const client=await login('client@example.test',clientPassword)
 assert.equal((await request('/me/notifications')).status,401)
 const agentId=(await (await request('/me',{token:agent.accessToken})).json()).id
 assert.equal((await request('/admin/email-deliveries',{token:client.accessToken})).status,403)
 assert.equal((await request('/admin/email-deliveries',{token:admin.accessToken})).status,200)
 const created=await request('/requests',{body:sample,token:client.accessToken})
 assert.equal(created.status,201)
 const {id}=await created.json()
 try{
  const clientInbox=await (await request('/me/notifications',{token:client.accessToken})).json()
  const received=clientInbox.rows.find(row=>row.requestId===id&&row.type==='REQUEST_CREATED')
  assert.ok(received)
  assert.equal(received.titleEn,'Request received')
  assert.ok(clientInbox.unread>0)
  const adminInbox=await (await request('/me/notifications',{token:admin.accessToken})).json()
  assert.ok(adminInbox.rows.some(row=>row.requestId===id&&row.type==='REQUEST_CREATED'))
  assert.equal((await request('/me/notifications/'+received.id+'/read',{method:'PATCH',token:agent.accessToken})).status,200)
  assert.equal((await (await request('/me/notifications',{token:client.accessToken})).json()).rows.find(row=>row.id===received.id).readAt,null)
  assert.equal((await request('/me/notifications/'+received.id+'/read',{method:'PATCH',token:client.accessToken})).status,200)
  assert.ok((await (await request('/me/notifications',{token:client.accessToken})).json()).rows.find(row=>row.id===received.id).readAt)
  assert.equal((await request('/admin/requests/'+id,{method:'PATCH',body:{agentId,status:'EN_COURS'},token:admin.accessToken})).status,200)
  const agentInbox=await (await request('/me/notifications',{token:agent.accessToken})).json()
  assert.ok(agentInbox.rows.some(row=>row.requestId===id&&row.type==='REQUEST_ASSIGNED'))
  const updatedClientInbox=await (await request('/me/notifications',{token:client.accessToken})).json()
  assert.ok(updatedClientInbox.rows.some(row=>row.requestId===id&&row.type==='STATUS_CHANGED'&&row.messageEn.includes('in progress')))
  assert.equal((await request('/admin/requests/'+id,{method:'PATCH',body:{notes:'Suivi interne'},token:admin.accessToken})).status,200)
  const afterNotes=await (await request('/me/notifications',{token:client.accessToken})).json()
  assert.equal(afterNotes.rows.filter(row=>row.requestId===id&&row.type==='STATUS_CHANGED').length,1)
 }finally{await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('traduction éditoriale : brouillon privé, relecture et retour au français',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const baseContent={slug:'traduction-test-'+Date.now(),title:'Destination française',country:'Maroc',description:'Contenu français de référence.',image:'/images/hero.jpg',published:true}
 const created=await request('/admin/destinations',{body:baseContent,token:admin.accessToken})
 assert.equal(created.status,201)
 const {id}=await created.json()
 const path='/admin/translations/destinations/'+id+'/en'
 try{
  assert.equal((await request(path)).status,401)
  assert.equal((await (await request('/destinations/'+baseContent.slug,{language:'en'})).json()).contentLanguage,'fr')
  const draft={title:'Atlas Mountains',country:'Morocco',description:'An editorially reviewed destination description.'}
  assert.equal((await request(path,{method:'PUT',body:{draft},token:admin.accessToken})).status,200)
  assert.equal((await (await request('/destinations/'+baseContent.slug,{language:'en'})).json()).title,baseContent.title)
  assert.equal((await request(path+'/publish',{body:{reviewed:false},token:admin.accessToken})).status,400)
  assert.equal((await request('/admin/translations/destinations/'+id+'/ar',{method:'PUT',body:{draft},token:admin.accessToken})).status,400)
  assert.equal((await request(path+'/publish',{body:{reviewed:true},token:admin.accessToken})).status,201)
  const english=await (await request('/destinations/'+baseContent.slug,{language:'en'})).json()
  assert.equal(english.title,draft.title)
  assert.equal(english.contentLanguage,'en')
  assert.equal((await (await request('/destinations/'+baseContent.slug,{language:'ar'})).json()).contentLanguage,'fr')
  assert.equal((await (await request('/destinations/'+baseContent.slug,{language:'fr'})).json()).title,baseContent.title)
 }finally{await request('/admin/catalogue/destinations/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('priorité et historique des demandes restent réservés à l’équipe',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const client=await login('client@example.test',clientPassword)
 const created=await request('/requests',{body:sample})
 assert.equal(created.status,201)
 const {id}=await created.json()
 try{
  assert.equal((await request('/admin/requests/'+id+'/activity',{token:client.accessToken})).status,403)
  const changed=await request('/admin/requests/'+id,{method:'PATCH',body:{status:'EN_COURS',priority:'HAUTE',notes:'Appel prévu demain'},token:admin.accessToken})
  assert.equal(changed.status,200)
  const filtered=await (await request('/admin/requests?priority=HAUTE&q=integration%40example.test',{token:admin.accessToken})).json()
  assert.ok(filtered.rows.some(row=>row.id===id))
  const history=await (await request('/admin/requests/'+id+'/activity',{token:admin.accessToken})).json()
  assert.equal(history[0].afterStatus,'EN_COURS')
  assert.equal(history[0].note,'Appel prévu demain')
 }finally{await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('contenu de l’accueil : brouillon privé puis publication',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const client=await login('client@example.test',clientPassword)
 assert.equal((await request('/admin/content/home',{token:client.accessToken})).status,403)
 assert.equal((await request('/admin/clients',{token:client.accessToken})).status,403)
 const copy={heroTitle:'Explorez le monde avec MAI Tourisme',heroSubtitle:'Des voyages, séjours et expériences pensés pour vous accompagner vers de nouveaux horizons.',heroImage:'/images/hero.jpg',destinationsTitle:'Des idées pour partir',servicesTitle:'Un accompagnement pour chaque projet',offersTitle:'Les voyages du moment',newsletterTitle:'Recevez nos prochaines offres',contactAddress:'25 bis Boulevard Rachidi, Casablanca',contactEmail:'maitourisme@mai.cpm.ma'}
 const before=await (await request('/content/home')).text()
 assert.equal((await request('/admin/content/home',{method:'PUT',body:copy,token:admin.accessToken})).status,200)
 assert.equal(await (await request('/content/home')).text(),before)
 assert.equal((await request('/admin/content/home/publish',{method:'POST',body:{},token:admin.accessToken})).status,201)
 assert.equal((await (await request('/content/home')).json()).heroTitle,copy.heroTitle)
})

test('profil client et détail des demandes limités au propriétaire',async()=>{
 const client=await login('client@example.test',clientPassword)
 const admin=await login('admin@example.test',adminPassword)
 const original=await (await request('/me',{token:client.accessToken})).json()
 const own=await request('/requests',{body:sample,token:client.accessToken})
 const other=await request('/requests',{body:{...sample,email:'autre-integration@example.test'}})
 assert.equal(own.status,201)
 assert.equal(other.status,201)
 const ownId=(await own.json()).id
 const otherId=(await other.json()).id
 try{
  const updated=await request('/me',{method:'PATCH',body:{name:'Client Intégration',phone:'+212 600 000 000'},token:client.accessToken})
  assert.equal(updated.status,200)
  assert.equal((await updated.json()).phone,'+212 600 000 000')
  assert.equal((await request('/me/requests/'+ownId,{token:client.accessToken})).status,200)
  assert.equal((await request('/me/requests/'+otherId,{token:client.accessToken})).status,404)
  const history=await (await request('/me/requests/history?kind=CONTACT',{token:client.accessToken})).json()
  assert.ok(history.rows.some(row=>row.id===ownId))
  assert.ok(!history.rows.some(row=>row.id===otherId))
  assert.ok(!('notes' in history.rows[0]))
 }finally{
  await request('/me',{method:'PATCH',body:{name:original.name,phone:original.phone||''},token:client.accessToken})
  await request('/admin/requests/'+ownId,{method:'DELETE',token:admin.accessToken})
  await request('/admin/requests/'+otherId,{method:'DELETE',token:admin.accessToken})
 }
})

test('authentification, rotation du cookie et révocation',async()=>{
 assert.equal((await request('/auth/login',{body:{email:'client@example.test',password:'incorrect-long'}})).status,401)
 const loginResult=await login('client@example.test',clientPassword)
 assert.equal((await request('/me',{token:loginResult.accessToken})).status,200)
 const rotated=await request('/auth/refresh',{body:{},cookie:loginResult.cookie})
 assert.equal(rotated.status,201)
 const rotatedAccess=(await rotated.json()).accessToken
 assert.equal((await request('/me',{token:loginResult.accessToken})).status,401)
 assert.equal((await request('/me',{token:rotatedAccess})).status,200)
 assert.equal((await request('/auth/refresh',{body:{},cookie:loginResult.cookie})).status,401)
 const cookie=rotated.headers.get('set-cookie').split(';')[0]
 assert.equal((await request('/auth/logout',{body:{},cookie})).status,201)
 assert.equal((await request('/me',{token:rotatedAccess})).status,401)
 assert.equal((await request('/auth/refresh',{body:{},cookie})).status,401)
})

test('le dépôt de média exige une session et refuse un faux fichier image',async()=>{
 const endpoint=base+'/media'
 const form=()=>{
  const data=new FormData()
  data.append('image',new Blob(['contenu invalide'],{type:'image/png'}),'image.png')
  return data
 }
 assert.equal((await fetch(endpoint,{method:'POST',body:form()})).status,401)
 const admin=await login('admin@example.test',adminPassword)
 assert.equal((await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+admin.accessToken},body:form()})).status,400)
})

test('un formulaire public valide est persisté et les entrées invalides sont rejetées',async()=>{
 assert.equal((await request('/requests',{body:{...sample,email:'invalide'}})).status,400)
 const response=await request('/requests',{body:sample})
 assert.equal(response.status,201)
 const {id}=await response.json()
 assert.match(id,/^[0-9a-f-]{36}$/)
 const admin=await login('admin@example.test',adminPassword)
 try {
  const found=await request('/admin/requests?q=integration%40example.test',{token:admin.accessToken})
  assert.ok((await found.json()).rows.some(row=>row.id===id))
 } finally {
  await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})
 }
})

test('réservation suivie par le client, agent non affecté et contrôle des rôles',async()=>{
 const client=await login('client@example.test',clientPassword)
 const admin=await login('admin@example.test',adminPassword)
 const agent=await login('agent@example.test',adminPassword)
 const packages=await (await request('/packages')).json()
 const body={...sample,kind:'RESERVATION',service:'Voyages',packageId:packages[0].id,details:{detail_voyageurs:'2'}}
 assert.equal((await request('/requests',{body})).status,401)
 assert.equal((await request('/admin/requests',{token:client.accessToken})).status,403)
 assert.equal((await request('/dashboard/overview',{token:agent.accessToken})).status,403)
 const created=await request('/requests',{body,token:client.accessToken})
 assert.equal(created.status,201)
 const {id}=await created.json()
 try {
  const deliveries=await request('/admin/email-deliveries',{token:admin.accessToken})
  assert.equal(deliveries.status,200)
  const bookingEmail=(await deliveries.json()).rows.find(row=>row.eventKey===`booking:${id}`)
  assert.equal(bookingEmail?.recipient,'client@example.test')
  assert.ok(['PENDING','PROCESSING','SENT'].includes(bookingEmail?.status))
  assert.notEqual(bookingEmail?.lastError,'SMTP_NOT_CONFIGURED')
  const mine=await request('/me/requests',{token:client.accessToken})
  assert.ok((await mine.json()).some(row=>row.id===id))
  const change={method:'PATCH',body:{status:'CONFIRME'}}
  assert.equal((await request('/admin/requests/'+id,{...change,token:agent.accessToken})).status,404)
  assert.equal((await request('/admin/requests/'+id,{...change,token:admin.accessToken})).status,200)
 } finally {
  await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})
 }
})

test('dashboard et encaissement contrôlé en base',async()=>{
 const client=await login('client@example.test',clientPassword)
 const admin=await login('admin@example.test',adminPassword)
 const token=admin.accessToken
 const [pack]=await (await request('/packages')).json()
 const created=await request('/requests',{body:{...sample,kind:'RESERVATION',service:'Voyages',packageId:pack.id},token:client.accessToken})
 assert.equal(created.status,201)
 const {id}=await created.json()
 const payment={requestId:id,method:'VIREMENT',status:'REUSSI',amount:650}
 let paymentId
 try {
  const baseline=await request('/dashboard/overview',{token})
  assert.equal(baseline.status,200)
  const before=await baseline.json()
  assert.ok(Array.isArray(before.destinations))
  assert.equal((await request('/payments',{body:payment,token})).status,400)
  assert.equal((await request('/admin/requests/'+id,{method:'PATCH',body:{status:'CONFIRME'},token})).status,200)
  const registered=await request('/payments',{body:payment,token})
  assert.equal(registered.status,201)
  paymentId=(await registered.json()).id
  const after=await (await request('/dashboard/overview',{token})).json()
  assert.equal(after.revenue-before.revenue,650)
 } finally {
  if(paymentId)await request('/payments/'+paymentId,{method:'PATCH',body:{status:'REMBOURSE'},token})
  await request('/admin/requests/'+id,{method:paymentId?'PATCH':'DELETE',body:paymentId?{status:'ANNULE'}:undefined,token})
 }
})

test('la recherche exclut une offre sans assez de places restantes',async()=>{
 const client=await login('client@example.test',clientPassword)
 const admin=await login('admin@example.test',adminPassword)
 const [pack]=await (await request('/packages')).json()
 assert.ok(pack,'Une offre publiée est nécessaire pour ce test')
 const created=await request('/requests',{body:{...sample,kind:'RESERVATION',service:'Voyages',packageId:pack.id,details:{detail_voyageurs:'1'}},token:client.accessToken})
 assert.equal(created.status,201)
 const {id}=await created.json()
 try {
  assert.equal((await request('/admin/requests/'+id,{method:'PATCH',body:{status:'CONFIRME'},token:admin.accessToken})).status,200)
  const filtered=await request('/packages?voyageurs='+pack.capacity)
  assert.equal(filtered.status,200)
  assert.equal((await filtered.json()).some(item=>item.id===pack.id),false)
 } finally {
  await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})
 }
})

test('la newsletter confirme l’adresse avant inscription et garde le lien de désinscription privé',async()=>{
 const db=new PrismaClient()
 const email='newsletter-'+Date.now()+'@example.test'
 try {
  assert.equal((await request('/newsletter',{body:{email,consent:false}})).status,400)
  const first=await request('/newsletter',{body:{email,consent:true}})
  assert.equal(first.status,201)
  assert.deepEqual(await first.json(),{ok:true})
  const admin=await login('admin@example.test',adminPassword)
  const before=await (await request('/admin/newsletter',{token:admin.accessToken})).json()
  assert.equal(before.some(row=>row.email===email),false)
  const pending=await db.newsletterSignupChallenge.findUniqueOrThrow({where:{email}})
  const confirmation=await db.emailDelivery.findUniqueOrThrow({where:{eventKey:'newsletter:confirm:'+pending.hash}})
  const confirmToken=new URL(openEmail(confirmation.body).match(/https?:\/\/\S+/)[0]).searchParams.get('token')
  assert.match(confirmToken,/^[a-f0-9]{64}$/)
  assert.equal((await request('/newsletter',{body:{email,consent:true}})).status,201)
  assert.equal((await db.newsletterSignupChallenge.findUniqueOrThrow({where:{email}})).hash,pending.hash)
  assert.equal((await request('/newsletter/confirm',{body:{token:confirmToken}})).status,201)
  assert.equal((await request('/newsletter/confirm',{body:{token:confirmToken}})).status,400)
  const list=await (await request('/admin/newsletter',{token:admin.accessToken})).json()
  assert.equal(list.filter(row=>row.email===email).length,1)
  const welcome=await db.emailDelivery.findUniqueOrThrow({where:{eventKey:'newsletter:welcome:'+pending.hash}})
  const unsubscribeToken=new URL(openEmail(welcome.body).match(/https?:\/\/\S+/)[0]).searchParams.get('token')
  assert.match(unsubscribeToken,/^[a-f0-9]{64}$/)
  assert.equal((await request('/newsletter',{body:{email,consent:true}})).status,201)
  assert.equal((await request('/newsletter/unsubscribe',{body:{token:unsubscribeToken}})).status,201)
  assert.equal(await db.newsletterSubscriber.count({where:{email}}),0)
 } finally {
  await db.newsletterSignupChallenge.deleteMany({where:{email}})
  await db.newsletterSubscriber.deleteMany({where:{email}})
  await db.$disconnect()
 }
})

test('le budget de recherche utilise le prix remisé affiché',async()=>{
 const packs=await (await request('/packages')).json()
 const discounted=packs.find(pack=>pack.discount>0)
 assert.ok(discounted,'Une offre remisée est nécessaire pour ce test')
 const budget=Math.round(discounted.price*(100-discounted.discount)/100)
 const filtered=await request('/packages?budget='+budget)
 assert.equal(filtered.status,200)
 assert.ok((await filtered.json()).some(pack=>pack.id===discounted.id))
})

test('un contact exige un sujet et le consentement',async()=>{
 assert.equal((await request('/requests',{body:{...sample,consent:false}})).status,400)
 assert.equal((await request('/requests',{body:{...sample,details:{}}})).status,400)
})

test('la billetterie enregistre une demande, jamais une réservation confirmée',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const details={detail_depart:'Casablanca',detail_destination:'Paris',detail_date:'2027-06-10',detail_retour:'2027-06-20',detail_trajet:'Aller-retour',detail_classe:'Économique',detail_voyageurs:'2'}
 assert.equal((await request('/requests',{body:{...sample,kind:'BILLETTERIE',service:'Billetterie',details:{...details,detail_trajet:'Inconnu'}}})).status,400)
 const response=await request('/requests',{body:{...sample,kind:'BILLETTERIE',service:'Billetterie',details}})
 assert.equal(response.status,201)
 const {id}=await response.json()
 try {
  const list=await (await request('/admin/requests?q=integration%40example.test',{token:admin.accessToken})).json()
  assert.equal(list.rows.find(row=>row.id===id)?.status,'NOUVEAU')
 } finally {await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('les départs multiples ont leur propre capacité',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const client=await login('client@example.test',clientPassword)
 const [pack]=await (await request('/packages')).json()
 const created=await request('/admin/packages/'+pack.id+'/departures',{body:{date:new Date(Date.now()+200*86400000).toISOString(),capacity:2,published:true},token:admin.accessToken})
 assert.equal(created.status,201)
 const departure=await created.json()
 let requestId
 try {
  const detail=await (await request('/packages/'+pack.slug)).json()
  assert.ok(detail.departures.some(row=>row.id===departure.id))
  const response=await request('/requests',{body:{...sample,kind:'RESERVATION',service:'Voyages',packageId:pack.id,departureId:departure.id,details:{detail_voyageurs:'2'}},token:client.accessToken})
  assert.equal(response.status,201)
  requestId=(await response.json()).id
  assert.equal((await request('/admin/requests/'+requestId,{method:'PATCH',body:{status:'CONFIRME'},token:admin.accessToken})).status,200)
  const after=await (await request('/packages/'+pack.slug)).json()
  assert.equal(after.departures.find(row=>row.id===departure.id).remaining,0)
  assert.equal((await request('/admin/departures/'+departure.id,{method:'PATCH',body:{date:departure.date,capacity:1,published:true},token:admin.accessToken})).status,400)
 } finally {
  if(requestId)await request('/admin/requests/'+requestId,{method:'DELETE',token:admin.accessToken})
  await request('/admin/departures/'+departure.id,{method:'DELETE',token:admin.accessToken})
 }
})

test('catalogue destinations : région, prix, pagination et galerie',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const slug='audit-destination-'+Date.now()
 const response=await request('/admin/destinations',{body:{slug,title:'Destination de test',country:'Maroc',region:'Région test',description:'Destination temporaire pour vérifier les filtres.',image:'/images/hero.jpg',gallery:['/images/italie.jpg'],highlights:'Point de test',practicalInfo:'Information de test',published:true},token:admin.accessToken})
 assert.equal(response.status,201)
 const {id}=await response.json()
 try {
  const found=await (await request('/destinations/search?region='+encodeURIComponent('Région test')+'&page=1')).json()
  assert.equal(found.page,1)
  assert.ok(found.rows.some(row=>row.id===id))
  const excluded=await (await request('/destinations/search?region='+encodeURIComponent('Région test')+'&maxPrice=100')).json()
  assert.equal(excluded.rows.some(row=>row.id===id),false)
  const detail=await (await request('/destinations/'+slug)).json()
  assert.deepEqual(detail.gallery,['/images/italie.jpg'])
 } finally {await request('/admin/catalogue/destinations/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('une demande événementielle garde son type et sa société',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const response=await request('/requests',{body:{...sample,kind:'DEVIS',service:'Événementiel',details:{detail_type:'Séminaire',detail_societe:'Société test',detail_voyageurs:'12'}}})
 assert.equal(response.status,201)
 const {id}=await response.json()
 try {
  const list=await (await request('/admin/requests?q=integration%40example.test',{token:admin.accessToken})).json()
  assert.equal(list.rows.find(row=>row.id===id)?.details?.detail_type,'Séminaire')
 } finally {await request('/admin/requests/'+id,{method:'DELETE',token:admin.accessToken})}
})

test('une offre publie sa galerie sans modifier les offres existantes',async()=>{
 const admin=await login('admin@example.test',adminPassword)
 const [destination]=await (await request('/destinations')).json()
 const slug='offre-galerie-'+Date.now()
 const response=await request('/admin/packages',{body:{slug,title:'Offre galerie test',description:'Offre temporaire pour tester les images.',image:'/images/hero.jpg',gallery:['/images/italie.jpg'],service:'Voyages',price:1000,days:3,capacity:4,featured:false,published:true,destinationId:destination.id},token:admin.accessToken})
 assert.equal(response.status,201)
 const {id}=await response.json()
 try {
  const detail=await (await request('/packages/'+slug)).json()
  assert.deepEqual(detail.gallery,['/images/italie.jpg'])
 } finally {await request('/admin/catalogue/packages/'+id,{method:'DELETE',token:admin.accessToken})}
})
