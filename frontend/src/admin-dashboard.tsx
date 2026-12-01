import {useState} from 'react'
import {Link} from 'react-router-dom'
import {useQuery} from '@tanstack/react-query'
import {Bar,BarChart,CartesianGrid,Cell,Line,LineChart,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts'
import {ArrowDownRight,ArrowUpRight,CalendarCheck,ClipboardList,Clock3,Coins,RefreshCw,Ship,Users} from 'lucide-react'
import {date,kinds,money,read,statuses,type WorkItem} from './api'
import {Message} from './components/feedback'

type Count<T>=T&{_count:{_all:number}}
type DashboardData={clients:number;kinds:Count<{kind:keyof typeof kinds}>[];statuses:Count<{status:keyof typeof statuses}>[];services:Count<{service:string}>[];destinations:{title:string;total:number}[];packages:{title:string;views:number}[];trends:{day:string;total:number}[];reservationTrends:{day:string;total:number}[];revenueTrends:{day:string;total:number}[];latest:WorkItem[];pending:number;pendingRequests:number;confirmedReservations:number;revenue:number;conversion:number;averageHours:number|null;capacity:{title:string;used:number;capacity:number}[];agents:{title:string;total:number}[];booked:{title:string;total:number}[];publishedCruises:number;cruiseRequests:number;cruiseRanking:{title:string;total:number}[];comparison:{requests:number;previousRequests:number;clients:number;previousClients:number}}
const colors=['#087d90','#f49b62','#173f5b','#65b9b4','#b6d9d9']
const day=(value:Date)=>value.toISOString().slice(0,10)
const percent=(value:number)=>new Intl.NumberFormat('fr',{style:'percent',maximumFractionDigits:1}).format(value)

function Trend({current,previous}:{current:number;previous:number}){
 if(previous===0)return <span className="admin-kpi-note">{current===0?'Aucune activité':'Nouvelle activité'} sur la période</span>
 const change=(current-previous)/previous
 return <span className={'admin-kpi-note '+(change>=0?'is-up':'is-down')}>{change>=0?<ArrowUpRight size={15}/>:<ArrowDownRight size={15}/>} {percent(Math.abs(change))} par rapport à la période précédente</span>
}

function Metric({label,value,icon:Icon,detail,href}:{label:string;value:string|number;icon:typeof ClipboardList;detail?:React.ReactNode;href?:string}){
 return <div className="admin-kpi"><div className="admin-kpi-top"><span>{label}</span><span className="admin-kpi-icon"><Icon size={19}/></span></div><strong>{value}</strong>{detail||<span className="admin-kpi-note">Période sélectionnée</span>}{href&&<Link className="admin-kpi-link" to={href}>Voir les détails →</Link>}</div>
}

function Section({title,children,href}:{title:string;children:React.ReactNode;href?:string}){
 return <section className="admin-dashboard-card"><div className="admin-card-heading"><h2>{title}</h2>{href&&<Link to={href}>Voir tout →</Link>}</div>{children}</section>
}

function RankedList({rows,empty}:{rows:{label:string;value:number}[];empty:string}){
 const highest=Math.max(1,...rows.map(row=>row.value))
 if(!rows.length)return <p className="admin-chart-empty">{empty}</p>
 return <div className="admin-ranked-list">{rows.map((row,i)=><div className="admin-ranked-row" key={row.label+i}><div><span title={row.label}>{row.label||'Non précisé'}</span><strong>{row.value}</strong></div><span className="admin-ranked-track"><span style={{width:`${Math.max(3,row.value/highest*100)}%`}}/></span></div>)}</div>
}

function RankedChart({rows,empty}:{rows:{label:string;value:number}[];empty:string}){
 if(!rows.length)return <p className="admin-chart-empty">{empty}</p>
 const data=rows.slice(0,6).map(row=>({name:row.label.length>17?row.label.slice(0,17)+'…':row.label,value:row.value}))
 return <div className="admin-ranked-chart" role="img" aria-label={rows.map(row=>`${row.label} : ${row.value}`).join(', ')}><ResponsiveContainer width="100%" height={Math.max(215,data.length*42)}><BarChart data={data} layout="vertical" margin={{top:5,right:8,bottom:0,left:0}}><CartesianGrid stroke="#edf2f4" horizontal={false}/><XAxis type="number" allowDecimals={false} tick={{fontSize:10}}/><YAxis type="category" dataKey="name" width={115} tick={{fontSize:10}}/><Tooltip/><Bar dataKey="value" name="Nombre" fill="#0e899a" radius={[0,4,4,0]}/></BarChart></ResponsiveContainer></div>
}

export function AdminDashboard(){
 const now=new Date()
 const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1))
 const tomorrow=new Date(Date.now()+86400000)
 const [range,setRange]=useState({from:day(month),to:day(tomorrow)})
 const [group,setGroup]=useState<'day'|'week'|'month'>('day')
 const data=useQuery({queryKey:['dashboard',range],queryFn:()=>read<DashboardData>('/dashboard/overview?'+new URLSearchParams(range))})
 const info=data.data
 const total=info?.comparison.requests||0
 const contacts=info?.kinds.find(row=>row.kind==='CONTACT')?._count._all||0
 const quotes=info?.kinds.find(row=>row.kind==='DEVIS')?._count._all||0
 const statusesData=(info?.statuses||[]).map(row=>({name:statuses[row.status],value:row._count._all})).filter(row=>row.value)
 function seriesKey(value:string){const timestamp=new Date(value+'T00:00:00Z');timestamp.setUTCDate(timestamp.getUTCDate()-((timestamp.getUTCDay()+6)%7));return group==='month'?value.slice(0,7):group==='week'?day(timestamp):value}
 const buckets=new Map<string,{label:string;demandes:number;reservations:number}>()
 for(const point of info?.trends||[]){const key=seriesKey(point.day);const row=buckets.get(key)||{label:key,demandes:0,reservations:0};row.demandes+=point.total;buckets.set(key,row)}
 for(const point of info?.reservationTrends||[]){const key=seriesKey(point.day);const row=buckets.get(key)||{label:key,demandes:0,reservations:0};row.reservations+=point.total;buckets.set(key,row)}
 const trend=[...buckets.values()].sort((a,b)=>a.label.localeCompare(b.label))
 const revenueBuckets=new Map<string,number>()
 for(const point of info?.revenueTrends||[]){const key=seriesKey(point.day);revenueBuckets.set(key,(revenueBuckets.get(key)||0)+point.total)}
 const revenueTrend=[...revenueBuckets].sort(([a],[b])=>a.localeCompare(b)).map(([label,value])=>({label,value}))
 function preset(value:'week'|'month'|'year'){
  const week=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()-((now.getUTCDay()+6)%7)))
  const year=new Date(Date.UTC(now.getUTCFullYear(),0,1))
  setRange({from:day(value==='week'?week:value==='year'?year:month),to:day(tomorrow)})
 }
 return <div className="admin-dashboard">
  <div className="admin-page-heading"><div><p className="eyebrow">VUE D’ENSEMBLE</p><h1>Tableau de bord</h1><p>Suivez l’activité commerciale et les demandes enregistrées.</p></div><button type="button" className="btn secondary small" onClick={()=>void data.refetch()} disabled={data.isFetching}><RefreshCw size={16}/> Actualiser</button></div>
  <div className="admin-period"><div className="admin-presets"><button type="button" onClick={()=>preset('week')}>Cette semaine</button><button type="button" onClick={()=>preset('month')}>Ce mois</button><button type="button" onClick={()=>preset('year')}>Cette année</button></div><form onSubmit={event=>{event.preventDefault();const fields=new FormData(event.currentTarget);setRange({from:String(fields.get('from')),to:String(fields.get('to'))})}} key={range.from+range.to}><label>Du <input type="date" name="from" defaultValue={range.from} required/></label><label>Au <input type="date" name="to" defaultValue={range.to} required/></label><button className="btn small">Appliquer</button></form></div>
  {data.isLoading?<div className="admin-kpis" role="status" aria-label="Chargement des statistiques">{Array.from({length:5},(_,index)=><div className="admin-kpi admin-skeleton" key={index}><span/><strong/><span/></div>)}</div>:<Message error={data.error}/>}
  {info&&<>
   <div className="admin-kpis"><Metric label="Demandes reçues" value={total} icon={ClipboardList} detail={<Trend current={total} previous={info.comparison.previousRequests}/>} href="/admin/demandes"/><Metric label="Demandes en attente" value={info.pendingRequests} icon={Clock3} href="/admin/demandes"/><Metric label="Réservations confirmées" value={info.confirmedReservations} icon={CalendarCheck} href="/admin/demandes?kind=RESERVATION"/><Metric label="Nouveaux clients" value={info.clients} icon={Users} detail={<Trend current={info.clients} previous={info.comparison.previousClients}/>} href="/admin/clients"/><Metric label="Chiffre d’affaires encaissé" value={money(info.revenue)} icon={Coins}/></div>
   <div className="admin-dashboard-grid"><Section title="Évolution des demandes et réservations"><div className="admin-chart-head"><span>{total} demandes sur la période</span><label>Par <select value={group} onChange={event=>setGroup(event.target.value as typeof group)}><option value="day">jour</option><option value="week">semaine</option><option value="month">mois</option></select></label></div>{trend.length?<div className="admin-chart" role="img" aria-label="Évolution des demandes et réservations confirmées"><ResponsiveContainer width="100%" height={265}><LineChart data={trend} margin={{top:8,right:16,bottom:0,left:-20}}><CartesianGrid stroke="#e6edf1" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}}/><YAxis allowDecimals={false} tick={{fontSize:11}}/><Tooltip/><Line type="monotone" dataKey="demandes" name="Demandes" stroke="#087d90" strokeWidth={3} dot={{r:3}} activeDot={{r:6}}/><Line type="monotone" dataKey="reservations" name="Réservations confirmées" stroke="#f49b62" strokeWidth={3} dot={{r:3}} activeDot={{r:6}}/></LineChart></ResponsiveContainer></div>:<p className="admin-chart-empty">Aucune demande sur cette période.</p>}</Section><Section title="Répartition par statut" href="/admin/demandes">{statusesData.length?<div className="admin-status-chart"><ResponsiveContainer width="100%" height={210}><PieChart><Pie data={statusesData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={3}>{statusesData.map((row,index)=><Cell key={row.name} fill={colors[index%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><ul>{statusesData.map((row,index)=><li key={row.name}><i style={{background:colors[index%colors.length]}}/>{row.name}<strong>{row.value}</strong></li>)}</ul></div>:<p className="admin-chart-empty">Aucun statut à afficher.</p>}</Section></div>
   <div className="admin-kpis admin-kpis-secondary"><Metric label="Conversion demande → réservation" value={percent(total?info.confirmedReservations/total:0)} icon={ArrowUpRight}/><Metric label="Demandes de contact" value={contacts} icon={ClipboardList} href="/admin/demandes?kind=CONTACT"/><Metric label="Devis" value={quotes} icon={ClipboardList} href="/admin/demandes?kind=DEVIS"/><Metric label="Croisières publiées" value={info.publishedCruises} icon={Ship} href="/admin/croisieres"/><Metric label="Conversion des devis" value={percent(info.conversion)} icon={ArrowUpRight}/><Metric label="Délai moyen de traitement" value={info.averageHours===null?'—':`${info.averageHours.toFixed(1)} h`} icon={Clock3}/></div>
   <div className="admin-dashboard-grid admin-dashboard-grid-thirds"><Section title="Destinations demandées" href="/admin/destinations"><RankedChart rows={info.destinations.map(row=>({label:row.title,value:row.total}))} empty="Aucune destination demandée."/></Section><Section title="Services demandés"><RankedChart rows={info.services.map(row=>({label:row.service,value:row._count._all}))} empty="Aucun service demandé."/></Section><Section title="Places confirmées par offre" href="/admin/packages"><RankedChart rows={info.booked.map(row=>({label:row.title,value:row.total}))} empty="Aucune place confirmée."/></Section></div>
   <div className="admin-dashboard-grid"><Section title="Demandes de croisière" href="/admin/demandes?kind=BILLETTERIE"><p>{info.cruiseRequests} demande(s) sur la période.</p><RankedChart rows={info.cruiseRanking.map(row=>({label:row.title,value:row.total}))} empty="Aucune croisière demandée."/></Section><Section title="Gestion des croisières" href="/admin/croisieres"><p>{info.publishedCruises} croisière(s) publiée(s) dans le catalogue.</p><p>Gérez les itinéraires, dates, photos et cabines depuis la rubrique Croisières maritimes.</p></Section></div>
   <div className="admin-dashboard-grid"><Section title="Dernières demandes" href="/admin/demandes">{info.latest.length?<div className="table-scroll" tabIndex={0}><table><thead><tr><th>Client</th><th>Type</th><th>Statut</th><th>Date</th></tr></thead><tbody>{info.latest.map(row=><tr key={row.id}><td><Link to={'/admin/demandes?q='+encodeURIComponent(row.id)}>{row.name}</Link></td><td>{kinds[row.kind]}</td><td><span className="pill">{statuses[row.status]}</span></td><td>{date(row.createdAt)}</td></tr>)}</tbody></table></div>:<p className="admin-chart-empty">Aucune demande récente.</p>}</Section><Section title="Agents les plus actifs"><div className="table-scroll" tabIndex={0}><table><thead><tr><th>Agent</th><th>Dossiers traités</th></tr></thead><tbody>{info.agents.map((row,index)=><tr key={row.title+index}><td>{row.title||'Agent inconnu'}</td><td><strong>{row.total}</strong></td></tr>)}</tbody></table></div>{!info.agents.length&&<p className="admin-chart-empty">Aucune demande traitée sur cette période.</p>}</Section></div>
   <div className="admin-dashboard-grid"><Section title="Chiffre d’affaires encaissé"><div className="admin-chart-head"><span>{money(info.revenue)} sur la période</span><span>Paiements réussis</span></div>{revenueTrend.length?<div className="admin-chart" role="img" aria-label="Chiffre d’affaires des paiements réussis"><ResponsiveContainer width="100%" height={265}><BarChart data={revenueTrend} margin={{top:8,right:16,bottom:0,left:-20}}><CartesianGrid stroke="#e6edf1" vertical={false}/><XAxis dataKey="label" tick={{fontSize:11}}/><YAxis allowDecimals={false} tick={{fontSize:11}}/><Tooltip formatter={value=>money(Number(value))}/><Bar dataKey="value" name="Chiffre d’affaires" fill="#0e899a" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>:<p className="admin-chart-empty">Aucun paiement réussi sur cette période.</p>}</Section><Section title="Alertes et suivi"><h3>Nouvelles demandes</h3><p>{info.statuses.find(row=>row.status==='NOUVEAU')?._count._all||0} nouvelle(s) demande(s)</p><h3>Réservations en attente</h3><p>{info.pending} réservation(s) à traiter</p><h3>Capacité des offres</h3>{info.capacity.length?info.capacity.map(row=><div className="admin-capacity" key={row.title}><span>{row.title}</span><strong>{row.used} / {row.capacity} places</strong></div>):<p className="admin-chart-empty">Aucune offre proche de sa capacité maximale.</p>}</Section></div>
   <Section title="Offres les plus consultées"><div className="admin-popular-chart">{info.packages.length?<ResponsiveContainer width="100%" height={240}><BarChart data={info.packages.slice(0,7).map(row=>({name:row.title.length>18?row.title.slice(0,18)+'…':row.title,views:row.views}))} layout="vertical" margin={{top:8,right:20,bottom:0,left:18}}><CartesianGrid stroke="#e6edf1" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis dataKey="name" type="category" width={140} tick={{fontSize:11}}/><Tooltip/><Bar dataKey="views" name="Vues" fill="#087d90" radius={[0,5,5,0]}/></BarChart></ResponsiveContainer>:<p className="admin-chart-empty">Aucune offre consultée.</p>}</div></Section>
  </>}
 </div>
}
