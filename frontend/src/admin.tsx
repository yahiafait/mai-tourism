import {Component,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react'
import {Link,Route,Routes,useLocation,useSearchParams} from 'react-router-dom'
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query'
import {api,date,kinds,money,priorities,read,setToken,statuses,type Article,type Departure,type Destination,type Pack,type User,type WorkItem} from './api'
import {homeDefaults,type HomeContent} from './content'
import {useMe} from './app/query'
import {Busy,Message} from './components/feedback'
import {NotificationInbox,notificationQuery,type NotificationList} from './components/notifications'
import {AdminLayout} from './admin-layout'
import {AdminDashboard} from './admin-dashboard'
import {AdminCruises} from './admin-cruises'
import './admin.css'
import './admin-theme.css'

export function Admin() {
 const location=useLocation()
 const me=useMe()
 const inbox=useQuery<NotificationList>({queryKey:['notifications'],queryFn:notificationQuery,enabled:!!me.data&&me.data.role!=='CLIENT',refetchInterval:30000})
 const newRequests=useQuery({queryKey:['admin-new-requests',me.data?.id],queryFn:()=>read<{total:number}>('/admin/requests?status=NOUVEAU&page=1'),enabled:!!me.data&&me.data.role!=='CLIENT',refetchInterval:30000})
 if(me.isLoading)return <section className="admin-auth"><Busy/></section>
 if(!me.data)return <AdminLogin/>
 if(me.data.role==='CLIENT')return <AdminError code="403" title="Accès réservé" detail="Ce compte ne dispose pas des droits d’administration."/>
 const admin=me.data.role==='ADMIN'
 return <AdminLayout user={me.data} unread={inbox.data?.unread} newRequests={newRequests.data?.total}><div className="adminbody"><AdminCrashBoundary key={location.pathname+location.search}><Routes>
 <Route index element={admin?<AdminDashboard/>:<Requests admin={false}/>}/><Route path="recherche" element={<AdminSearch admin={admin}/>}/><Route path="demandes" element={<Requests admin={admin}/>}/><Route path="notifications" element={<NotificationInbox staff/>}/>
  {admin&&<><Route path="emails" element={<EmailDeliveries/>}/><Route path="clients" element={<Clients/>}/><Route path="accueil" element={<HomeEditor/>}/><Route path="croisieres" element={<AdminCruises/>}/><Route path="vols" element={<AdminFlights/>}/>{(['destinations','packages','articles','faqs','testimonials'] as const).map(kind=><Route key={kind} path={kind} element={<Editor key={kind} kind={kind}/>}/>)}<Route path="media" element={<MediaLibrary/>}/><Route path="paiements" element={<Payments/>}/><Route path="utilisateurs" element={<Users/>}/><Route path="newsletter" element={<Directory endpoint="/admin/newsletter" title="Newsletter"/>}/><Route path="audit" element={<Directory endpoint="/audit-logs" title="Journal d’activité"/>}/><Route path="parametres" element={<AdminSettings user={me.data}/>}/></>}
 <Route path="*" element={<AdminError code={admin?'404':'403'} title={admin?'Page introuvable':'Accès réservé'} detail={admin?'Cette rubrique n’existe pas.':'Votre rôle ne permet pas d’ouvrir cette rubrique.'}/>}/></Routes></AdminCrashBoundary></div></AdminLayout>
}
class AdminCrashBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true}}render(){return this.state.failed?<AdminError code="500" title="Une erreur est survenue" detail="Rechargez la page pour réessayer. Si le problème persiste, contactez l’administrateur technique."/>:this.props.children}}
function AdminError({code,title,detail}:{code:string;title:string;detail:string}){return <section className="admin-error"><span>{code}</span><h1>{title}</h1><p>{detail}</p><Link className="btn" to="/admin">Retour au back-office</Link></section>}
function AdminSettings({user}:{user:User}){return <><h1>Paramètres</h1><div className="panel"><h2>Votre accès</h2><p><strong>Nom :</strong> {user.name}</p><p><strong>E-mail :</strong> {user.email}</p><p><strong>Rôle :</strong> {user.role==='ADMIN'?'Administrateur':'Agent'}</p><p>Les réglages du serveur, du courrier et des sauvegardes sont définis dans la configuration de déploiement.</p></div></>}
function AdminFlights(){
 const overview=useQuery({queryKey:['admin-flights-overview'],queryFn:()=>read<{liveAvailable:boolean;providers:{name:string;enabled:boolean}[];today:number;sevenDays:number;thisMonth:number;providerCalls:number;requests:number;monthlyCap:number;topRoutes:{origin:string;destination:string;count:number}[]}>('/admin/flights/overview')})
 const data=overview.data
 return <><h1>Vols en direct</h1><p>Suivi des recherches aériennes et de la connexion aux fournisseurs.</p><Message error={overview.error}/>{data&&<><div className="admin-flight-stats">{[['Aujourd’hui',data.today],['7 derniers jours',data.sevenDays],['Ce mois',data.thisMonth],['Recherches fournisseurs',data.providerCalls],['Demandes avion',data.requests]].map(([label,value])=><div className="panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="panel"><h2>Connexion fournisseur</h2>{data.providers.map(provider=><p key={provider.name}><strong>{provider.name==='serpapi'?'Google Flights via SerpApi':'Duffel'} :</strong> {provider.enabled?'Activé':'Non activé'}</p>)}<p>Plafond local configuré : {data.monthlyCap} recherches par mois. Recherches transmises : {data.providerCalls}. Consultez aussi le quota réel dans chaque compte fournisseur.</p><p>Les clés et l’activation se configurent sur le serveur. Aucun secret n’est affiché ici.</p></div><div className="panel"><h2>Trajets recherchés</h2>{data.topRoutes.length?data.topRoutes.map(route=><p key={route.origin+route.destination}>{route.origin} → {route.destination} · {route.count} recherche(s)</p>):<p>Aucune recherche enregistrée.</p>}</div><Link className="btn" to="/admin/demandes?kind=BILLETTERIE">Voir les demandes de billetterie</Link></>}</>
}
function AdminSearch({admin}:{admin:boolean}){
 const [params]=useSearchParams()
 const q=(params.get('q')||'').trim().slice(0,100)
 const requests=useQuery({queryKey:['admin-search-requests',q],queryFn:()=>read<{rows:WorkItem[];total:number}>('/admin/requests?q='+encodeURIComponent(q)),enabled:!!q})
 const clients=useQuery({queryKey:['admin-search-clients',q],queryFn:()=>read<{rows:ClientRow[];total:number}>('/admin/clients?q='+encodeURIComponent(q)),enabled:admin&&!!q})
 const catalog=useQuery({queryKey:['admin-catalogue'],queryFn:()=>read<Catalog>('/admin/catalogue'),enabled:admin&&!!q})
 const destinations=catalog.data?.destinations.filter(row=>[row.title,row.country,row.region].some(value=>value?.toLocaleLowerCase('fr').includes(q.toLocaleLowerCase('fr'))))||[]
 const packages=catalog.data?.packages.filter(row=>[row.title,catalog.data?.destinations.find(destination=>destination.id===row.destinationId)?.title].some(value=>value?.toLocaleLowerCase('fr').includes(q.toLocaleLowerCase('fr'))))||[]
 return <><h1>Recherche globale</h1>{!q?<p className="empty">Saisissez un nom, un e-mail, une référence ou une destination dans la barre de recherche.</p>:<><p>Résultats pour « {q} »</p><Message error={requests.error||clients.error||catalog.error}/>{requests.isLoading||clients.isLoading||catalog.isLoading?<Busy/>:<div className="admin-search-grid"><section className="panel"><h2>Demandes ({requests.data?.total||0})</h2>{requests.data?.rows.slice(0,8).map(row=><p key={row.id}><Link to={'/admin/demandes?q='+encodeURIComponent(row.id)}>{row.name} · {kinds[row.kind]} · #{row.id.slice(0,8)}</Link></p>)}{!requests.data?.total&&<p>Aucune demande.</p>}{(requests.data?.total||0)>8&&<Link className="textlink" to={'/admin/demandes?q='+encodeURIComponent(q)}>Voir toutes les demandes →</Link>}</section>{admin&&<><section className="panel"><h2>Clients ({clients.data?.total||0})</h2>{clients.data?.rows.slice(0,8).map(row=><p key={row.id}><Link to={'/admin/clients?q='+encodeURIComponent(row.email)}>{row.name} · {row.email}</Link></p>)}{!clients.data?.total&&<p>Aucun client.</p>}</section><section className="panel"><h2>Destinations ({destinations.length})</h2>{destinations.slice(0,8).map(row=><p key={row.id}><Link to={'/admin/destinations?q='+encodeURIComponent(row.title)}>{row.title} · {row.country}</Link></p>)}{!destinations.length&&<p>Aucune destination.</p>}</section><section className="panel"><h2>Offres ({packages.length})</h2>{packages.slice(0,8).map(row=><p key={row.id}><Link to={'/admin/packages?q='+encodeURIComponent(row.title)}>{row.title}</Link></p>)}{!packages.length&&<p>Aucune offre.</p>}</section></>}</div>}</>}</>
}
function AdminLogin(){
 const cache=useQueryClient()
 const login=useMutation({mutationFn:async(values:{email:string;password:string})=>{const {data}=await api.post<{accessToken:string}>('/auth/login',values);setToken(data.accessToken);await cache.invalidateQueries({queryKey:['me']})}})
 return <section className="admin-auth"><div className="panel form auth"><p className="eyebrow">MAI TOURISME</p><h1>Connexion au back-office</h1><p>Connectez-vous avec un compte administrateur ou agent.</p><form className="form" onSubmit={event=>{event.preventDefault();const values=new FormData(event.currentTarget);login.mutate({email:String(values.get('email')),password:String(values.get('password'))})}}><label>E-mail<input name="email" type="email" autoComplete="username" required/></label><label>Mot de passe<input name="password" type="password" autoComplete="current-password" required/></label><button className="btn" disabled={login.isPending}>{login.isPending?'Connexion…':'Se connecter'}</button><Message error={login.error}/></form></div></section>
}
type EmailDeliveryList={rows:{id:string;eventKey:string;recipient:string;subject:string;status:string;attempts:number;nextAttemptAt:string;lastError:string;sentAt:string|null;createdAt:string}[];total:number;page:number}
function EmailDeliveries(){
 const [page,setPage]=useState(1)
 const cache=useQueryClient()
 const list=useQuery({queryKey:['email-deliveries',page],queryFn:()=>read<EmailDeliveryList>('/admin/email-deliveries?page='+page)})
 const retry=useMutation({mutationFn:(id:string)=>api.post('/admin/email-deliveries/'+id+'/retry'),onSuccess:()=>void cache.invalidateQueries({queryKey:['email-deliveries']})})
 return <><h1>Livraison des e-mails</h1><p>Les e-mails sont envoyés uniquement si SMTP est configuré. Un échec est relancé jusqu’à cinq fois ; les échecs définitifs peuvent être relancés ici.</p>{list.isLoading?<Busy/>:<Message error={list.error}/>}<div className="table-scroll" tabIndex={0}><table><thead><tr><th>Créé le</th><th>Destinataire</th><th>Objet</th><th>Statut</th><th>Tentatives</th><th>Action</th></tr></thead><tbody>{list.data?.rows.map(item=><tr key={item.id}><td>{date(item.createdAt)}</td><td>{item.recipient}</td><td>{item.subject}</td><td>{item.status==='SENT'?'Envoyé':item.status==='FAILED'?'Échec':item.status==='PROCESSING'?'En cours':'En attente'}{item.lastError&&<small> · {item.lastError==='SMTP_NOT_CONFIGURED'?'SMTP non configuré':item.lastError}</small>}</td><td>{item.attempts}/5</td><td>{item.status==='FAILED'&&<button className="btn secondary small" type="button" disabled={retry.isPending} onClick={()=>retry.mutate(item.id)}>Relancer</button>}</td></tr>)}</tbody></table></div>{list.data?.rows.length===0&&<p className="empty">Aucun e-mail dans la file.</p>}<Message error={retry.error}/>{(list.data?.total||0)>25&&<div className="pagination"><button className="btn secondary small" disabled={page<=1} onClick={()=>setPage(page-1)}>Précédent</button><span>Page {page} sur {Math.ceil((list.data?.total||0)/25)}</span><button className="btn secondary small" disabled={page*25>=(list.data?.total||0)} onClick={()=>setPage(page+1)}>Suivant</button></div>}</>
}
function Requests({admin}:{admin:boolean}){
 const reservationTotal=(row:WorkItem)=>row.unitPrice==null?null:row.unitPrice*(row.seats||1)
 const paid=(row:WorkItem)=>row.payments?.filter(payment=>payment.status==='REUSSI').reduce((sum,payment)=>sum+payment.amount,0)||0
 const queryClient=useQueryClient()
 const [searchParams,setSearchParams]=useSearchParams()
 const routeQuery=searchParams.toString()
 const [filters,setFilters]=useState({q:searchParams.get('q')||'',status:'',kind:searchParams.get('kind')||'',service:'',from:'',to:'',destinationId:'',priority:'',agentId:'',page:'1'})
 useEffect(()=>{const params=new URLSearchParams(routeQuery);setFilters(current=>({...current,q:params.get('q')||'',kind:params.get('kind')||'',page:'1'}))},[routeQuery])
 const query=useQuery({queryKey:['work',filters],queryFn:()=>read<{rows:WorkItem[];total:number;page:number}>('/admin/requests?'+new URLSearchParams(filters))})
 const destinations=useQuery({queryKey:['destinations','filter'],queryFn:()=>read<Destination[]>('/destinations')})
 const users=useQuery({queryKey:['users'],queryFn:()=>read<User[]>('/admin/users'),enabled:admin})
 const [view,setView]=useState<'list'|'cards'>('list')
 const [selected,select]=useState<WorkItem>()
 const [success,setSuccess]=useState('')
 const activity=useQuery({queryKey:['request-activity',selected?.id],queryFn:()=>read<{id:string;action:string;beforeStatus:string|null;afterStatus:string|null;note:string;createdAt:string}[]>('/admin/requests/'+selected?.id+'/activity'),enabled:!!selected})
 const mutation=useMutation({mutationFn:async({id,body}:{id:string;body?:Record<string,string>})=>body?api.patch('/admin/requests/'+id,body):api.delete('/admin/requests/'+id),onSuccess:(_result,variables)=>{setSuccess(variables.body?'Demande mise à jour.':'Demande supprimée.');select(undefined);void queryClient.invalidateQueries({queryKey:['work']});void queryClient.invalidateQueries({queryKey:['request-activity']});void queryClient.invalidateQueries({queryKey:['admin-new-requests']});void queryClient.invalidateQueries({queryKey:['dashboard']})}})
 const [exportError,setExportError]=useState('')
 const [exporting,setExporting]=useState(false)
 async function exportRequests(format:'csv'|'xlsx'){
  setExportError('');setExporting(true)
  try{
   const result=await read<{rows:WorkItem[]}>('/admin/requests?'+new URLSearchParams({...filters,export:'1'}))
   const rows=result.rows.map(row=>[row.id,row.name,row.email,row.phone,kinds[row.kind],row.service,statuses[row.status],priorities[row.priority],row.createdAt,row.notes])
   const header=['Référence','Nom','E-mail','Téléphone','Type','Service','Statut','Priorité','Date','Notes internes']
   let blob:Blob
   if(format==='csv'){
    const safe=(value:string)=>'"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(value)?"'":'')+value.replaceAll('"','""')+'"'
    blob=new Blob(['\ufeff'+[header,...rows].map(line=>line.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})
   }else{
    const ExcelJS=(await import('exceljs')).default
    const book=new ExcelJS.Workbook();const sheet=book.addWorksheet('Demandes')
    sheet.addRow(header);for(const row of rows)sheet.addRow(row)
    sheet.getRow(1).font={bold:true};sheet.columns.forEach(column=>{column.width=22})
    const bytes=await book.xlsx.writeBuffer()
    blob=new Blob([bytes as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
   }
   const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='demandes-'+new Date().toISOString().slice(0,10)+'.'+format;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }catch(error){setExportError(error instanceof Error?error.message:'Export impossible. Réessayez.')}
  finally{setExporting(false)}
 }
 function update(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(!selected)return
  const fields=new FormData(e.currentTarget)
   const body={status:String(fields.get('status')),priority:String(fields.get('priority')),notes:String(fields.get('notes'))}
  const agent=String(fields.get('agentId')||'')
  const quote=String(fields.get('sourceQuoteId')||'')
  mutation.mutate({id:selected.id,body:{...body,...(agent?{agentId:agent}:{}),...(quote?{sourceQuoteId:quote}:{})}})
 }
 return <><h1>{filters.kind&&filters.kind in kinds?`Demandes · ${kinds[filters.kind as keyof typeof kinds]}`:'Toutes les demandes'}</h1><form className="inlineform" key={routeQuery+JSON.stringify(filters)} onSubmit={e=>{e.preventDefault();const fields=new FormData(e.currentTarget);select(undefined);setFilters({...Object.fromEntries([...fields].map(([key,value])=>[key,String(value)])) as Omit<typeof filters,'page'>,page:'1'})}}><label>Nom, e-mail, téléphone ou référence<input name="q" defaultValue={filters.q}/></label><label>Statut<select name="status" defaultValue={filters.status}><option value="">Tous</option>{Object.entries(statuses).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Priorité<select name="priority" defaultValue={filters.priority}><option value="">Toutes</option>{Object.entries(priorities).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Type<select name="kind" defaultValue={filters.kind}><option value="">Tous</option>{Object.entries(kinds).map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Service<input name="service" defaultValue={filters.service}/></label><label>Destination<select name="destinationId" defaultValue={filters.destinationId}><option value="">Toutes</option>{destinations.data?.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>{admin&&<label>Agent<select name="agentId" defaultValue={filters.agentId}><option value="">Tous</option>{users.data?.filter(user=>user.role==='AGENT').map(user=><option key={user.id} value={user.id}>{user.name}</option>)}</select></label>}<label>Début<input name="from" type="date" defaultValue={filters.from}/></label><label>Fin exclue<input name="to" type="date" defaultValue={filters.to}/></label><button className="btn small">Rechercher</button><button className="btn secondary small" type="button" onClick={()=>{setSearchParams(new URLSearchParams());setFilters({q:'',status:'',kind:'',service:'',from:'',to:'',destinationId:'',priority:'',agentId:'',page:'1'})}}>Réinitialiser</button><button className="btn secondary small" type="button" disabled={exporting} onClick={()=>void exportRequests('csv')}>Exporter CSV</button><button className="btn secondary small" type="button" disabled={exporting} onClick={()=>void exportRequests('xlsx')}>Exporter Excel</button></form>{exportError&&<p role="alert">{exportError}</p>}
 {success&&<p className="admin-toast" role="status">{success}<button type="button" aria-label="Fermer le message" onClick={()=>setSuccess('')}>×</button></p>}{query.isLoading?<Busy/>:<Message error={query.error}/>}<Message error={mutation.error}/>
 {query.data&&<><div className="admin-list-heading"><strong>{query.data.total} demande{query.data.total>1?'s':''}</strong><div role="group" aria-label="Mode d’affichage"><button type="button" className={view==='list'?'active':''} aria-pressed={view==='list'} onClick={()=>setView('list')}>Liste</button><button type="button" className={view==='cards'?'active':''} aria-pressed={view==='cards'} onClick={()=>setView('cards')}>Cartes</button></div></div>{view==='list'?<div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr><th>Référence</th><th>Client</th><th>Type / service</th><th>Destination / offre</th><th>Agent</th>{filters.kind==='RESERVATION'&&<><th>Voyageurs</th><th>Montant</th><th>Payé</th><th>Solde</th><th>Départ</th></>}<th>Statut</th><th>Date</th><th>Action</th></tr></thead><tbody>{query.data.rows.map(row=><tr key={row.id}><td><code title={row.id}>{row.id.slice(0,8)}</code></td><td><strong>{row.name}</strong><br/><small>{row.email}<br/>{row.phone}</small></td><td>{kinds[row.kind]}<br/><small>{row.service}</small></td><td>{row.destination?.title||row.package?.title||row.cruise?.title||'—'}</td><td>{users.data?.find(user=>user.id===row.agentId)?.name||'—'}</td>{filters.kind==='RESERVATION'&&<><td>{row.seats||1}</td><td>{reservationTotal(row)===null?'—':money(reservationTotal(row)!)}</td><td>{money(paid(row))}</td><td>{reservationTotal(row)===null?'—':money(Math.max(0,reservationTotal(row)!-paid(row)))}</td><td>{row.departure?.date?date(row.departure.date):'—'}</td></>}<td><span className="pill">{statuses[row.status]}</span></td><td>{date(row.createdAt)}</td><td><button className="textlink" onClick={()=>select(row)}>Voir</button></td></tr>)}</tbody></table></div>:<div className="admin-request-cards">{query.data.rows.map(row=><article className="admin-request-card" key={row.id}><div><small>#{row.id.slice(0,8)} · {date(row.createdAt)}</small><span className="pill">{statuses[row.status]}</span></div><h3>{row.name}</h3><p>{kinds[row.kind]} · {row.service}</p><p>{row.destination?.title||row.package?.title||row.cruise?.title||'Destination non précisée'}</p><small>{row.email} · {row.phone}</small><button className="textlink" onClick={()=>select(row)}>Voir la demande →</button></article>)}</div>}{!query.data.rows.length&&<p className="empty">Aucune demande trouvée. Ajustez les filtres pour élargir la recherche.</p>}<div className="actions"><button className="btn secondary small" disabled={query.data.page<=1} onClick={()=>setFilters({...filters,page:String(Number(filters.page)-1)})}>Précédent</button><span>{query.data.total} résultats · Page {query.data.page}</span><button className="btn secondary small" disabled={query.data.page*25>=query.data.total} onClick={()=>setFilters({...filters,page:String(Number(filters.page)+1)})}>Suivant</button></div></>}
 {selected&&<><form className="panel form" key={selected.id} onSubmit={update}><h3>{selected.name} · {kinds[selected.kind]}</h3><p>{selected.email} · {selected.phone}</p><p>Référence <code>{selected.id}</code></p><p>{selected.destination?.title} {selected.package?.title}</p><p className="prose">{selected.message}</p>{Object.entries(selected.details||{}).map(([key,value])=><p key={key}>{key.replace('detail_','')} · {String(value)}</p>)}<label>Statut<select name="status" defaultValue={selected.status}>{Object.entries(statuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Priorité<select name="priority" defaultValue={selected.priority}>{Object.entries(priorities).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Notes internes<textarea name="notes" rows={4} maxLength={4000} defaultValue={selected.notes}/></label>{admin&&<label>Agent<select name="agentId" defaultValue={selected.agentId||''}><option value="">Conserver l’affectation</option>{users.data?.filter(user=>user.role==='AGENT').map(user=><option key={user.id} value={user.id}>{user.name}</option>)}</select></label>}{admin&&selected.kind==='RESERVATION'&&<label>Référence du devis associé<input name="sourceQuoteId" defaultValue={selected.sourceQuoteId||''}/></label>}<div className="actions"><button className="btn" disabled={mutation.isPending}>Enregistrer</button><button type="button" className="btn secondary" onClick={()=>select(undefined)}>Fermer</button>{admin&&<button type="button" className="btn danger" disabled={mutation.isPending} onClick={()=>{if(window.confirm('Supprimer cette demande définitivement ?'))mutation.mutate({id:selected.id})}}>Supprimer</button>}</div></form><div className="panel"><h3>Historique</h3>{activity.isLoading?<Busy/>:<Message error={activity.error}/ >}{activity.data?.length?activity.data.map(row=><p key={row.id}>{date(row.createdAt)} · {row.beforeStatus&&row.afterStatus&&row.beforeStatus!==row.afterStatus?statuses[row.afterStatus as keyof typeof statuses]:'Mise à jour'}{row.note&&<> · {row.note}</>}</p>):<p>Aucune modification enregistrée.</p>}</div></>}
 </>
}
type EditableCopy={id:string;title:string;description:string;published:boolean;service?:string}
type ClientRow=User&{createdAt:string;reservations:number;totalSpent:number;_count:{requests:number}}
type ClientDetail=User&{createdAt:string;totalSpent:number;requests:{id:string;kind:keyof typeof kinds;status:keyof typeof statuses;service:string;createdAt:string}[];payments:{id:string;amount:number;status:string;method:string;createdAt:string;requestId:string}[];clientNotes:{id:string;text:string;createdAt:string}[]}
function Clients(){
 const cache=useQueryClient()
 const [params]=useSearchParams()
 const [q,setQ]=useState(params.get('q')||'')
 const [page,setPage]=useState(1)
 const [id,setId]=useState('')
 const list=useQuery({queryKey:['clients',q,page],queryFn:()=>read<{rows:ClientRow[];total:number;page:number}>('/admin/clients?'+new URLSearchParams({q,page:String(page)}))})
 const detail=useQuery({queryKey:['client',id],queryFn:()=>read<ClientDetail>('/admin/clients/'+id),enabled:!!id})
 const note=useMutation({mutationFn:(text:string)=>api.post('/admin/clients/'+id+'/notes',{text}),onSuccess:()=>void cache.invalidateQueries({queryKey:['client',id]})})
 return <><h1>Clients</h1><form className="inlineform" onSubmit={e=>{e.preventDefault();setPage(1);setQ(String(new FormData(e.currentTarget).get('q')||''))}}><label>Nom ou e-mail<input name="q" defaultValue={q}/></label><button className="btn small">Rechercher</button><button className="btn secondary small" type="button" onClick={event=>{setQ('');setPage(1);event.currentTarget.closest('form')?.reset()}}>Réinitialiser</button></form>{list.isLoading?<Busy/>:<Message error={list.error}/>}<div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr><th>Client</th><th>Téléphone</th><th>Demandes</th><th>Réservations</th><th>Paiements réussis</th><th>Compte</th><th>Inscription</th><th>Action</th></tr></thead><tbody>{list.data?.rows.map(row=><tr key={row.id}><td><div className="admin-client-name"><span className="admin-avatar">{row.name.slice(0,1).toUpperCase()}</span><span><strong>{row.name}</strong><br/><small>{row.email}</small></span></div></td><td>{row.phone||'—'}</td><td>{row._count.requests}</td><td>{row.reservations}</td><td>{money(row.totalSpent)}</td><td><span className="pill">{row.verified?'Vérifié':'Non vérifié'}</span></td><td>{date(row.createdAt)}</td><td><button className="textlink" onClick={()=>setId(row.id)}>Voir</button></td></tr>)}</tbody></table></div>{!list.data?.rows.length&&<p className="empty">Aucun client trouvé.</p>}<div className="actions"><button className="btn secondary small" disabled={page<=1} onClick={()=>setPage(page-1)}>Précédent</button><span>{list.data?.total||0} clients · Page {page}</span><button className="btn secondary small" disabled={page*25>=(list.data?.total||0)} onClick={()=>setPage(page+1)}>Suivant</button></div>{id&&<div className="panel"><button className="textlink" onClick={()=>setId('')}>Fermer</button>{detail.isLoading?<Busy/>:<Message error={detail.error}/ >}{detail.data&&<><h2>{detail.data.name}</h2><p>{detail.data.email} · {detail.data.phone||'Téléphone non renseigné'}</p><p>Compte {detail.data.verified?'vérifié':'non vérifié'} · Inscrit le {date(detail.data.createdAt)} · Paiements réussis : {money(detail.data.totalSpent)}</p><h3>Demandes et réservations</h3>{detail.data.requests.length?detail.data.requests.map(row=><p key={row.id}>{date(row.createdAt)} · {kinds[row.kind]} · {row.service} · {statuses[row.status]} · <code>{row.id.slice(0,8)}</code></p>):<p>Aucune demande.</p>}<h3>Paiements</h3>{detail.data.payments.length?detail.data.payments.map(row=><p key={row.id}>{date(row.createdAt)} · {money(row.amount)} · {row.method} · {row.status}</p>):<p>Aucun paiement.</p>}<h3>Notes internes</h3>{detail.data.clientNotes.length?detail.data.clientNotes.map(row=><p key={row.id}>{date(row.createdAt)} · {row.text}</p>):<p>Aucune note.</p>}<form className="form" onSubmit={e=>{e.preventDefault();const text=String(new FormData(e.currentTarget).get('text')||'').trim();if(text.length>=2){note.mutate(text);e.currentTarget.reset()}}}><label>Ajouter une note<textarea name="text" required minLength={2} maxLength={2000}/></label><button className="btn small" disabled={note.isPending}>Ajouter</button></form><Message error={note.error}/></>}</div>}</>
}
function HomeEditor(){
 const cache=useQueryClient()
 const content=useQuery({queryKey:['admin-home'],queryFn:()=>read<{draft:HomeContent;published:HomeContent|null;publishedAt:string|null}|null>('/admin/content/home')})
 const save=useMutation({mutationFn:(body:HomeContent)=>api.put('/admin/content/home',body),onSuccess:()=>void cache.invalidateQueries({queryKey:['admin-home']})})
 const publish=useMutation({mutationFn:()=>api.post('/admin/content/home/publish'),onSuccess:()=>{void cache.invalidateQueries({queryKey:['admin-home']});void cache.invalidateQueries({queryKey:['home-content']})}})
 const fields:[keyof HomeContent,string][]=[['heroTitle','Titre principal'],['heroSubtitle','Texte principal'],['heroImage','Image principale (chemin /images/... ou média)'],['destinationsTitle','Titre des destinations'],['servicesTitle','Titre des services'],['offersTitle','Titre des offres'],['newsletterTitle','Titre de la newsletter'],['contactAddress','Adresse de contact'],['contactEmail','E-mail de contact']]
 const draft=content.data?.draft||homeDefaults
 return <><h1>Contenu de l’accueil</h1><p>Enregistrez le brouillon, puis publiez-le quand il est prêt. La page publique conserve la dernière version publiée.</p>{content.isLoading?<Busy/>:<Message error={content.error}/>}<form className="panel form" key={JSON.stringify(draft)} onSubmit={e=>{e.preventDefault();save.mutate(Object.fromEntries(new FormData(e.currentTarget)) as HomeContent)}}>{fields.map(([key,label])=><label key={key}>{label}<input name={key} defaultValue={draft[key]} required maxLength={key==='heroSubtitle'?300:200}/></label>)}<div className="actions"><button className="btn" disabled={save.isPending}>Enregistrer le brouillon</button><button className="btn secondary" type="button" disabled={!content.data||publish.isPending} onClick={()=>publish.mutate()}>Publier le brouillon</button></div><Message error={save.error||publish.error}/></form><div className="panel"><h3>Version publique</h3><p>{content.data?.publishedAt?'Publiée le '+date(content.data.publishedAt):'Contenu initial affiché tant qu’aucune version n’est publiée.'}</p><p>{content.data?.published?.heroTitle||homeDefaults.heroTitle}</p></div><TranslationEditor kind="home" id="home"/></>
}
type Catalog={destinations:Destination[];packages:Pack[];articles:Article[];faqs:EditableCopy[];testimonials:EditableCopy[]}
type TranslationKind='home'|keyof Catalog
const translationFields:Record<TranslationKind,[string,string,boolean][]>= {
 home:[['heroTitle','Titre principal',true],['heroSubtitle','Texte principal',true],['destinationsTitle','Titre des destinations',true],['servicesTitle','Titre des services',true],['offersTitle','Titre des offres',true],['newsletterTitle','Titre de la newsletter',true]],
 destinations:[['title','Titre',true],['country','Pays',true],['region','Région',false],['description','Description',true],['highlights','Points d’intérêt',false],['practicalInfo','Informations pratiques',false],['seoTitle','Titre SEO',false],['seoDescription','Description SEO',false]],
 packages:[['title','Titre',true],['description','Description',true],['itinerary','Itinéraire',false],['hotel','Hébergement',false],['conditions','Conditions',false],['inclusions','Inclus',false],['exclusions','Non inclus',false]],
 articles:[['title','Titre',true],['description','Description',true],['body','Article',true]],
 faqs:[['title','Question',true],['description','Réponse',true]],
 testimonials:[['title','Titre',true],['description','Témoignage',true]],
}
function TranslationEditor({kind,id}:{kind:TranslationKind;id:string}){
 const cache=useQueryClient()
 const locale='en' as const
 const [reviewed,setReviewed]=useState(false)
 useEffect(()=>setReviewed(false),[kind,id])
 const path='/admin/translations/'+kind+'/'+id+'/'+locale
 const record=useQuery({queryKey:['translation',kind,id,locale],queryFn:()=>read<{draft:Record<string,string>;published:Record<string,string>|null;publishedAt:string|null}|null>(path)})
 const save=useMutation({mutationFn:(draft:Record<string,string>)=>api.put(path,{draft}),onSuccess:()=>{setReviewed(false);void cache.invalidateQueries({queryKey:['translation',kind,id,locale]})}})
 const publish=useMutation({mutationFn:()=>api.post(path+'/publish',{reviewed}),onSuccess:()=>{setReviewed(false);void cache.invalidateQueries({queryKey:['translation',kind,id,locale]});void cache.invalidateQueries({queryKey:['admin-catalogue']})}})
 return <section className="panel translation-editor" lang="fr" dir="ltr"><h3>Traduction anglaise du contenu</h3><p>Rédigez et faites relire les textes. Le brouillon n’apparaît pas sur le site avant publication.</p>
  {record.isLoading?<Busy/>:<form className="form" key={kind+id+record.data?.publishedAt} onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);save.mutate(Object.fromEntries(data.entries()) as Record<string,string>)}}>{translationFields[kind].map(([key,label,required])=><label key={key}>{label}{required?' *':''}<textarea name={key} rows={key==='body'||key==='itinerary'?7:3} defaultValue={record.data?.draft?.[key]||''}/></label>)}<button className="btn" disabled={save.isPending}>Enregistrer le brouillon</button></form>}
  <Message error={record.error||save.error||publish.error}/><p>{record.data?.publishedAt?'Version publiée le '+date(record.data.publishedAt):'Aucune traduction publiée.'}</p><label className="check"><input type="checkbox" checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/> J’ai relu et validé tous les champs obligatoires.</label><button className="btn secondary" type="button" disabled={!record.data||!reviewed||publish.isPending} onClick={()=>publish.mutate()}>Publier cette traduction</button>
 </section>
}
function Editor({kind}:{kind:keyof Catalog}){
 const cache=useQueryClient()
 const editorRef=useRef<HTMLFormElement>(null)
 const [searchParams]=useSearchParams()
 const catalog=useQuery({queryKey:['admin-catalogue'],queryFn:()=>read<Catalog>('/admin/catalogue')})
 const [search,setSearch]=useState(searchParams.get('q')||'')
 useEffect(()=>{setSearch(searchParams.get('q')||'');setPage(1)},[searchParams])
 const [status,setStatus]=useState('all')
 const [sort,setSort]=useState<'recent'|'name'>('recent')
 const [page,setPage]=useState(1)
 const [id,setId]=useState('')
 const item=catalog.data?.[kind].find(row=>row.id===id)
 const [shown,setShown]=useState(false)
 useEffect(()=>{if(!shown)return;const frame=requestAnimationFrame(()=>{editorRef.current?.focus();editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'})});return ()=>cancelAnimationFrame(frame)},[shown,id])
 function openEditor(targetId:string){if(shown&&id===targetId)editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'});setId(targetId);setShown(true);mutation.reset()}
 const [success,setSuccess]=useState('')
 const [exportError,setExportError]=useState('')
 const [exporting,setExporting]=useState(false)
 const mutation=useMutation({mutationFn:(body:Record<string,unknown>)=>id?api.patch('/admin/'+kind+'/'+id,body):api.post('/admin/'+kind,body),onSuccess:()=>{setSuccess('Contenu enregistré.');setShown(false);setId('');setPage(1);void cache.invalidateQueries()}})
 function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const fields=new FormData(e.currentTarget)
  const body:Record<string,unknown>=Object.fromEntries(fields)
  body.published=fields.has('published')
  if(kind==='packages'){
   body.featured=fields.has('featured')
   for(const key of ['price','days','capacity','discount'])body[key]=Number(fields.get(key))
   if(!body.departure)delete body.departure
  }
   if(kind==='destinations'||kind==='packages')body.gallery=String(fields.get('gallery')||'').split('\n').map(value=>value.trim()).filter(Boolean)
  mutation.mutate(body)
 }
 const remove=useMutation({mutationFn:(target:string)=>api.delete('/admin/catalogue/'+kind+'/'+target),onSuccess:()=>{setSuccess('Contenu supprimé.');setShown(false);setId('');setPage(1);void cache.invalidateQueries()}})
 const archive=useMutation({mutationFn:(target:string)=>api.patch('/admin/destinations/'+target+'/archive'),onSuccess:()=>{setSuccess('Destination archivée.');setShown(false);setId('');setPage(1);void cache.invalidateQueries()}})
 const editorial=kind==='faqs'||kind==='testimonials'
 const title={destinations:'Destinations',packages:'Offres',articles:'Actualités',faqs:'FAQ',testimonials:'Témoignages'}[kind]
 const promotionOnly=kind==='packages'&&searchParams.get('promotion')==='1'
 const rows=(catalog.data?.[kind]||[]).filter(row=>{
  const name=[row.title,kind==='destinations'&&'country'in row?row.country:'',kind==='packages'&&'destinationId'in row?catalog.data?.destinations.find(destination=>destination.id===row.destinationId)?.title:''].join(' ').toLocaleLowerCase('fr')
  if(search&&!name.includes(search.toLocaleLowerCase('fr')))return false
  if(status==='published'&&!row.published)return false
  if(status==='draft'&&(row.published||('archived'in row&&row.archived)))return false
  if(status==='archived'&&(!('archived'in row)||!row.archived))return false
  if(promotionOnly&&(!('discount'in row)||!row.discount))return false
  return true
 }).sort((a,b)=>sort==='name'?a.title.localeCompare(b.title,'fr'):String('createdAt'in b?b.createdAt:'').localeCompare(String('createdAt'in a?a.createdAt:'')))
 const visible=rows.slice((page-1)*12,page*12)
 async function exportCatalog(format:'csv'|'xlsx'){
  setExportError('');setExporting(true)
  try{
   const header=['Titre','Statut','Pays / destination','Prix MAD','Promotion %','Capacité']
   const data=rows.map(row=>{const pack=kind==='packages'?row as Pack:null;const destination=kind==='destinations'?row as Destination:null;return [row.title,'archived'in row&&row.archived?'Archivé':row.published?'Publié':'Brouillon',destination?.country||catalog.data?.destinations.find(item=>item.id===pack?.destinationId)?.title||'',pack?.price||'',pack?.discount||'',pack?.capacity||'']})
   let blob:Blob
   if(format==='csv'){
    const safe=(value:string|number)=>{const text=String(value);return '"'+(/^[\s]*[=+@-]|^[\t\r\n]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'}
    blob=new Blob(['\ufeff'+[header,...data].map(line=>line.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})
   }else{
    const ExcelJS=(await import('exceljs')).default
    const book=new ExcelJS.Workbook(),sheet=book.addWorksheet(title)
    sheet.addRow(header);data.forEach(line=>sheet.addRow(line));sheet.getRow(1).font={bold:true};sheet.columns.forEach(column=>{column.width=24})
    blob=new Blob([await book.xlsx.writeBuffer() as BlobPart],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
   }
   const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=kind+'-'+new Date().toISOString().slice(0,10)+'.'+format;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }catch(error){setExportError(error instanceof Error?error.message:'Export impossible. Réessayez.')}
  finally{setExporting(false)}
 }
 return <><div className="heading"><div><p className="eyebrow">CATALOGUE ET CONTENUS</p><h1>{promotionOnly?'Promotions':title}</h1><p>{rows.length} élément{rows.length>1?'s':''} affiché{rows.length>1?'s':''}</p></div><div className="admin-heading-actions"><button className="btn secondary small" type="button" disabled={exporting||!rows.length} onClick={()=>void exportCatalog('csv')}>Export CSV</button><button className="btn secondary small" type="button" disabled={exporting||!rows.length} onClick={()=>void exportCatalog('xlsx')}>Export Excel</button><button className="btn small" onClick={()=>openEditor('')}>Ajouter {kind==='destinations'?'une destination':kind==='packages'?'une offre':'un contenu'}</button></div></div>
 {success&&<p className="admin-toast" role="status">{success}<button type="button" aria-label="Fermer le message" onClick={()=>setSuccess('')}>×</button></p>}{exportError&&<p role="alert">{exportError}</p>}{catalog.isLoading?<Busy/>:<Message error={catalog.error}/>}
 <div className="admin-catalog-filters"><label>Rechercher<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder={kind==='destinations'?'Nom, ville ou pays':'Titre ou destination'}/></label><label>Statut<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="all">Tous</option><option value="published">Publiés</option><option value="draft">Brouillons</option>{kind==='destinations'&&<option value="archived">Archivés</option>}</select></label><label>Tri<select value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="recent">Plus récents</option><option value="name">Nom A–Z</option></select></label><button type="button" className="btn secondary small" onClick={()=>{setSearch('');setStatus('all');setSort('recent');setPage(1)}}>Réinitialiser</button></div>
 <div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr>{(kind==='destinations'||kind==='packages'||kind==='articles')&&<th>Image</th>}<th>Titre</th>{kind==='destinations'&&<><th>Pays</th><th>Région</th><th>Offres</th></>}{kind==='packages'&&<><th>Destination</th><th>Prix</th><th>Promotion</th><th>Capacité</th></>}<th>Publication</th><th>Action</th></tr></thead><tbody>{visible.map(row=><tr key={row.id}>{'image'in row&&<td><img className="admin-table-thumb" src={row.image} alt="" loading="lazy"/></td>}<td><strong>{row.title}</strong></td>{kind==='destinations'&&'country'in row&&<><td>{row.country}</td><td>{row.region||'—'}</td><td>{catalog.data?.packages.filter(pack=>pack.destinationId===row.id).length||0}</td></>}{kind==='packages'&&'price'in row&&<><td>{catalog.data?.destinations.find(destination=>destination.id===(row as Pack).destinationId)?.title||'—'}</td><td>{money((row as Pack).price)}</td><td>{(row as Pack).discount?`${(row as Pack).discount} %`:'—'}</td><td>{(row as Pack).capacity}</td></>}<td><span className="pill">{'archived'in row&&row.archived?'Archivé':row.published?'Publié':'Brouillon'}</span></td><td><button type="button" className="textlink" onClick={()=>openEditor(row.id)}>Modifier</button> {kind==='destinations'&&!('archived'in row&&row.archived)&&<button className="textlink" disabled={archive.isPending} onClick={()=>{if(window.confirm('Archiver et dépublier cette destination ?'))archive.mutate(row.id)}}>Archiver</button>} <button className="textlink" disabled={remove.isPending} onClick={()=>{if(window.confirm('Supprimer ce contenu ?'))remove.mutate(row.id)}}>Supprimer</button></td></tr>)}</tbody></table></div>
 <Message error={remove.error||archive.error}/>
 {rows.length===0&&<p className="empty">Aucun contenu trouvé. Ajustez les filtres ou ajoutez un élément.</p>}{rows.length>12&&<div className="actions"><button className="btn secondary small" disabled={page<=1} onClick={()=>setPage(page-1)}>Précédent</button><span>Page {page} sur {Math.ceil(rows.length/12)}</span><button className="btn secondary small" disabled={page*12>=rows.length} onClick={()=>setPage(page+1)}>Suivant</button></div>}
 {shown&&<form ref={editorRef} tabIndex={-1} className="panel form admin-edit-form" key={id} onSubmit={submit}><h3>{id?'Modifier : '+(item?.title||'contenu'):'Nouveau contenu'}</h3>
 <label>Titre<input name="title" defaultValue={item?.title} required maxLength={120}/></label>{!editorial&&<label>Identifiant URL<input name="slug" defaultValue={item&&'slug'in item?item.slug:undefined} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80}/></label>}<label>Description<textarea name="description" defaultValue={item?.description} required rows={4}/></label>{!editorial&&<label>URL de l’image<input name="image" defaultValue={item&&'image'in item?item.image:undefined} placeholder="https://… ou /api/v1/media/…" required/></label>}{kind==='faqs'&&<label>Service<select name="service" defaultValue={item&&'service'in item?item.service:'Voyages'}>{['Voyages','Billetterie','Hadj et Omra','Événementiel'].map(service=><option key={service}>{service}</option>)}</select></label>}
  {kind==='destinations'&&<><div className="pair"><label>Pays<input name="country" defaultValue={item&&'country'in item?item.country:''} required/></label><label>Région<input name="region" defaultValue={item&&'region'in item?item.region:''}/></label></div><label>Titre SEO<input name="seoTitle" maxLength={120} defaultValue={item&&'seoTitle'in item?item.seoTitle:''}/></label><label>Description SEO<textarea name="seoDescription" maxLength={300} defaultValue={item&&'seoDescription'in item?item.seoDescription:''}/></label><label>Images de la galerie, une URL par ligne<textarea name="gallery" rows={3} defaultValue={item&&'gallery'in item?item.gallery?.join('\n'):''}/></label><label>Points d’intérêt<textarea name="highlights" rows={3} defaultValue={item&&'highlights'in item?item.highlights:''}/></label><label>Informations pratiques<textarea name="practicalInfo" rows={3} defaultValue={item&&'practicalInfo'in item?item.practicalInfo:''}/></label></>}
 {kind==='articles'&&<label>Article<textarea name="body" defaultValue={item&&'body'in item?item.body:''} required rows={8}/></label>}
  {kind==='packages'&&<><label>Destination<select name="destinationId" required defaultValue={item&&'destinationId'in item?item.destinationId:''}><option value="">Sélectionner</option>{catalog.data?.destinations.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}</select></label><label>Service<select name="service" defaultValue={item&&'service'in item?item.service:'Voyages'}>{['Voyages','Billetterie','Hadj et Omra','Événementiel'].map(service=><option key={service}>{service}</option>)}</select></label><div className="pair">{(['price','days','capacity'] as const).map((key,i)=><label key={key}>{['Prix en MAD','Durée en jours','Capacité'][i]}<input name={key} type="number" min={key==='price'?0:1} required defaultValue={item&&'price'in item?item[key]:undefined}/></label>)}</div><div className="pair"><label>Départ unique historique<input name="departure" type="date" defaultValue={item&&'price'in item?item.departure?.slice(0,10):undefined}/></label><label>Réduction (%)<input name="discount" type="number" min={0} max={95} defaultValue={item&&'price'in item?item.discount:0}/></label></div><label>Images de l’offre, une URL par ligne<textarea name="gallery" rows={3} defaultValue={item&&'gallery'in item?item.gallery?.join('\n'):''}/></label>{(['itinerary','hotel','conditions','inclusions','exclusions'] as const).map((key,index)=><label key={key}>{['Itinéraire jour par jour','Hébergement','Conditions','Inclus','Non inclus'][index]}<textarea name={key} rows={3} defaultValue={item&&'price'in item?item[key]:''}/></label>)}<label className="check"><input type="checkbox" name="featured" defaultChecked={!!(item&&'featured'in item&&item.featured)}/> Mettre en avant</label></>}
  <label className="check"><input type="checkbox" name="published" defaultChecked={item?.published}/> Publier après validation</label><div className="actions"><button className="btn" disabled={mutation.isPending}>Enregistrer</button><button className="btn secondary" type="button" onClick={()=>setShown(false)}>Fermer</button></div><Message error={mutation.error}/></form>}
  {shown&&id&&<TranslationEditor kind={kind} id={id}/>}
  {shown&&kind==='packages'&&id&&<DepartureManager packageId={id}/>}
 </>
}
function DepartureManager({packageId}:{packageId:string}){
 const cache=useQueryClient()
 const path='/admin/packages/'+packageId+'/departures'
 const list=useQuery({queryKey:['departures',packageId],queryFn:()=>read<Departure[]>(path)})
 const create=useMutation({mutationFn:(body:{date:string;capacity:number;published:boolean})=>api.post(path,body),onSuccess:()=>{void cache.invalidateQueries({queryKey:['departures',packageId]})}})
 const update=useMutation({mutationFn:({id,published,date,capacity}:{id:string;published:boolean;date:string;capacity:number})=>api.patch('/admin/departures/'+id,{published,date,capacity}),onSuccess:()=>{void cache.invalidateQueries({queryKey:['departures',packageId]})}})
 return <section className="panel departure-manager"><h2>Départs multiples</h2><p>Chaque départ possède sa propre date et sa capacité. Les offres existantes conservent leur date unique tant qu’aucun départ n’est ajouté.</p><Message error={list.error}/><Message error={create.error}/><Message error={update.error}/>
  <div className="departure-list">{list.data?.map(item=><div className="departure-row" key={item.id}><span>{date(item.date)} · {item.capacity} places · {item.published?'Publié':'Brouillon'}</span><button className="btn secondary small" disabled={update.isPending} onClick={()=>update.mutate({id:item.id,date:item.date,capacity:item.capacity,published:!item.published})}>{item.published?'Dépublier':'Publier'}</button></div>)}</div>
  <form className="inlineform" onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);create.mutate({date:String(data.get('date')),capacity:Number(data.get('capacity')),published:data.has('published')})}}><label>Date<input name="date" type="date" required/></label><label>Capacité<input name="capacity" type="number" min="1" max="100000" required/></label><label className="check"><input name="published" type="checkbox"/> Publier</label><button className="btn" disabled={create.isPending}>Ajouter un départ</button></form>
 </section>
}
function MediaLibrary(){
 const cache=useQueryClient()
 const list=useQuery({queryKey:['media'],queryFn:()=>read<{id:string;filename:string;mime:string;createdAt:string}[]>('/admin/media')})
 const [file,setFile]=useState<File|null>(null)
 const [dragging,setDragging]=useState(false)
 const [query,setQuery]=useState('')
 const [selected,setSelected]=useState<string|null>(null)
 const [notice,setNotice]=useState('')
 const [fileError,setFileError]=useState('')
 const upload=useMutation({mutationFn:(form:FormData)=>api.post('/media',form),onSuccess:()=>{setFile(null);setNotice('Image importée avec succès.');void cache.invalidateQueries({queryKey:['media']})}})
 function choose(candidate?:File){setFileError('');setNotice('');if(!candidate)return; if(!['image/jpeg','image/png','image/webp'].includes(candidate.type)){setFileError('Choisissez une image JPEG, PNG ou WebP.');return}if(candidate.size>4*1024*1024){setFileError('La taille maximale est de 4 Mo.');return}setFile(candidate)}
 const rows=list.data?.filter(row=>row.filename.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')))||[]
 return <><div className="admin-page-heading"><div><p className="eyebrow">BIBLIOTHÈQUE</p><h1>Médiathèque</h1><p>Importez et retrouvez les images du site.</p></div></div><form className="admin-upload" onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);choose(event.dataTransfer.files[0])}} onSubmit={event=>{event.preventDefault();if(!file)return;const form=new FormData();form.append('image',file);upload.mutate(form)}}><div className={'admin-dropzone'+(dragging?' is-dragging':'')}><strong>Glissez une image ici ou sélectionnez un fichier</strong><span>JPEG, PNG ou WebP · 4 Mo maximum</span><input aria-label="Choisir une image" name="image" type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>choose(event.target.files?.[0])}/>{file&&<small>Fichier prêt : {file.name}</small>}</div><button className="btn" disabled={!file||upload.isPending}>{upload.isPending?'Import en cours…':'Importer l’image'}</button>{fileError&&<p role="alert">{fileError}</p>}<Message error={upload.error}/>{notice&&<p className="success" role="status">{notice}</p>}</form><div className="admin-catalog-filters"><label>Rechercher un média<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom de fichier"/></label><span>{rows.length} image{rows.length>1?'s':''}</span></div><Message error={list.error}/>{list.isLoading?<Busy/>:<div className="admin-media-grid">{rows.map(row=><article className="admin-media-card" key={row.id}><button type="button" onClick={()=>setSelected(row.id)} aria-label={'Prévisualiser '+row.filename}><img src={'/api/v1/media/'+row.id} alt={row.filename} loading="lazy"/></button><div><strong title={row.filename}>{row.filename}</strong><small>{row.mime.replace('image/','').toUpperCase()} · {date(row.createdAt)}</small><button className="textlink" type="button" onClick={()=>{void navigator.clipboard.writeText(window.location.origin+'/api/v1/media/'+row.id).then(()=>setNotice('URL du média copiée.')).catch(()=>setFileError('Copie impossible dans ce navigateur.'))}}>Copier l’URL</button></div></article>)}</div>}{!list.isLoading&&!rows.length&&<p className="empty">Aucun média trouvé. Importez une image ou ajustez la recherche.</p>}{selected&&<div className="admin-media-preview" role="dialog" aria-modal="true" aria-label="Prévisualisation du média"><div><button type="button" className="btn secondary small" onClick={()=>setSelected(null)}>Fermer</button><img src={'/api/v1/media/'+selected} alt={list.data?.find(row=>row.id===selected)?.filename||'Média sélectionné'}/><p>{list.data?.find(row=>row.id===selected)?.filename}</p></div></div>}</>
}
const paymentStatuses={EN_ATTENTE:'En attente',REUSSI:'Réussi',ECHOUE:'Échoué',REMBOURSE:'Remboursé'}
const methods={ESPECES:'Espèces',CARTE:'Carte',VIREMENT:'Virement'}
type PaymentRow={id:string;amount:number;method:keyof typeof methods;status:keyof typeof paymentStatuses;request:{name:string}}
function Payments(){
 const cache=useQueryClient()
 const editorRef=useRef<HTMLFormElement>(null)
 const payments=useQuery({queryKey:['payments'],queryFn:()=>read<PaymentRow[]>('/payments')})
 const [selected,setSelected]=useState<PaymentRow>()
 useEffect(()=>{if(!selected)return;const frame=requestAnimationFrame(()=>{editorRef.current?.focus();editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'})});return ()=>cancelAnimationFrame(frame)},[selected])
 const save=useMutation({mutationFn:(body:Record<string,unknown>)=>selected?api.patch('/payments/'+selected.id,body):api.post('/payments',body),onSuccess:()=>{setSelected(undefined);void cache.invalidateQueries({queryKey:['payments']});void cache.invalidateQueries({queryKey:['dashboard']})}})
 return <><h1>Paiements</h1><p>Enregistrez un paiement pour une réservation confirmée.</p><Message error={payments.error}/><div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr><th>Client</th><th>Montant</th><th>Moyen</th><th>Statut</th><th>Action</th></tr></thead><tbody>{payments.data?.map(row=><tr key={row.id}><td>{row.request.name}</td><td>{money(row.amount)}</td><td>{methods[row.method]}</td><td>{paymentStatuses[row.status]}</td><td><button type="button" className="textlink" onClick={()=>{save.reset();setSelected(row);if(selected?.id===row.id)editorRef.current?.scrollIntoView({behavior:'smooth',block:'start'})}}>Modifier</button></td></tr>)}</tbody></table></div>
 <form ref={editorRef} tabIndex={-1} className="panel form admin-edit-form" key={selected?.id||'new'} onSubmit={event=>{event.preventDefault();const fields=new FormData(event.currentTarget);const status=fields.get('status');save.mutate(selected?{status}:{status,amount:Number(fields.get('amount')),method:fields.get('method'),requestId:fields.get('requestId')})}}>
 <h3>{selected?'Modifier le statut':'Enregistrer un paiement'}</h3>
 {!selected&&<><label>Référence de réservation<input name="requestId" required/></label><label>Montant (MAD)<input name="amount" type="number" min={1} required/></label><label>Moyen de paiement<select name="method">{Object.entries(methods).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></>}
 <label>Statut<select name="status" defaultValue={selected?.status}>{Object.entries(paymentStatuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
 <div className="actions"><button className="btn" disabled={save.isPending}>Enregistrer</button>{selected&&<button className="btn secondary" type="button" onClick={()=>setSelected(undefined)}>Annuler</button>}</div>{save.isSuccess&&<p className="success">Paiement enregistré.</p>}<Message error={save.error}/></form></>
}
function Users(){
 const cache=useQueryClient()
 const me=useMe()
 const users=useQuery({queryKey:['users'],queryFn:()=>read<User[]>('/admin/users')})
 const save=useMutation({mutationFn:({id,role}:{id:string;role:string})=>api.patch('/admin/users/'+id+'/role',{role}),onSuccess:()=>cache.invalidateQueries({queryKey:['users']})})
 return <><h1>Utilisateurs</h1>{users.isLoading?<Busy/>:<Message error={users.error}/>}<Message error={save.error}/><div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th></tr></thead><tbody>{users.data?.map(user=><tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{me.data?.id===user.id?user.role:<form key={user.role} className="inlineform" onSubmit={event=>{event.preventDefault();const role=String(new FormData(event.currentTarget).get('role'));if(role!==user.role&&window.confirm('Modifier le rôle de '+user.name+' ?'))save.mutate({id:user.id,role})}}><label><span className="sr-only">Rôle de {user.name}</span><select name="role" defaultValue={user.role}><option value="CLIENT">Client</option><option value="AGENT">Agent</option><option value="ADMIN">Administrateur</option></select></label><button className="btn secondary small" disabled={save.isPending}>Enregistrer</button></form>}</td></tr>)}</tbody></table></div></>
}
function Directory({endpoint,title}:{endpoint:string;title:string}){
 const query=useQuery({queryKey:[endpoint],queryFn:()=>read<Record<string,string|boolean>[]>(endpoint)})
 const keys=Object.keys(query.data?.[0]||{}).filter(key=>key!=='id')
 const labels:Record<string,string>={name:'Nom',email:'E-mail',role:'Rôle',verified:'Vérifié',createdAt:'Date',actorId:'Auteur',action:'Action',target:'Objet'}
 return <><h1>{title}</h1>{query.isLoading?<Busy/>:<Message error={query.error}/>}<div className="table-scroll" role="region" aria-label="Tableau de données défilant horizontalement" tabIndex={0}><table><thead><tr>{keys.map(key=><th key={key}>{labels[key]||key}</th>)}</tr></thead><tbody>{query.data?.map((row,i)=><tr key={String(row.id||row.email||i)}>{keys.map(key=><td key={key}>{key==='createdAt'?date(String(row[key])):typeof row[key]==='boolean'?row[key]?'Oui':'Non':String(row[key])}</td>)}</tr>)}</tbody></table></div>{query.data?.length===0&&<p className="empty">Aucun résultat.</p>}</>
}
