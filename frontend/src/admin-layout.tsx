import {useEffect,useState,type FormEvent,type ReactNode} from 'react'
import {Link,NavLink,useLocation,useNavigate} from 'react-router-dom'
import {useQueryClient} from '@tanstack/react-query'
import {Bell,BookOpen,CalendarCheck,ChevronLeft,ChevronRight,CircleHelp,ClipboardList,FileText,FolderOpen,History,Home,Images,LayoutDashboard,LogOut,Menu,Plane,Search,Settings,Shield,Ship,Tag,Ticket,UserRound,Users,X,type LucideIcon} from 'lucide-react'
import {api,setToken,type User} from './api'

type Item={label:string;to:string;icon:LucideIcon;adminOnly?:boolean;badge?:boolean}
type Group={label:string;items:Item[]}
const groups:Group[]=[
 {label:'Vue d’ensemble',items:[{label:'Tableau de bord',to:'/admin',icon:LayoutDashboard,adminOnly:true},{label:'Notifications',to:'/admin/notifications',icon:Bell}]},
 {label:'Gestion commerciale',items:[{label:'Toutes les demandes',to:'/admin/demandes',icon:ClipboardList,badge:true},{label:'Contacts',to:'/admin/demandes?kind=CONTACT',icon:UserRound},{label:'Devis',to:'/admin/demandes?kind=DEVIS',icon:FileText},{label:'Billetterie',to:'/admin/demandes?kind=BILLETTERIE',icon:Ticket},{label:'Vols en direct',to:'/admin/vols',icon:Plane,adminOnly:true},{label:'Réservations',to:'/admin/demandes?kind=RESERVATION',icon:CalendarCheck},{label:'Paiements',to:'/admin/paiements',icon:Tag,adminOnly:true}]},
 {label:'Catalogue',items:[{label:'Destinations',to:'/admin/destinations',icon:Plane,adminOnly:true},{label:'Voyages et packages',to:'/admin/packages',icon:FolderOpen,adminOnly:true},{label:'Croisières maritimes',to:'/admin/croisieres',icon:Ship,adminOnly:true},{label:'Promotions',to:'/admin/packages?promotion=1',icon:Tag,adminOnly:true}]},
 {label:'Relations clients',items:[{label:'Clients',to:'/admin/clients',icon:Users,adminOnly:true}]},
 {label:'Contenus',items:[{label:'Page d’accueil',to:'/admin/accueil',icon:Home,adminOnly:true},{label:'Actualités',to:'/admin/articles',icon:BookOpen,adminOnly:true},{label:'Témoignages',to:'/admin/testimonials',icon:UserRound,adminOnly:true},{label:'FAQ',to:'/admin/faqs',icon:CircleHelp,adminOnly:true},{label:'Newsletter',to:'/admin/newsletter',icon:FileText,adminOnly:true},{label:'Médias',to:'/admin/media',icon:Images,adminOnly:true}]},
 {label:'Administration',items:[{label:'Utilisateurs et rôles',to:'/admin/utilisateurs',icon:Shield,adminOnly:true},{label:'E-mails',to:'/admin/emails',icon:FileText,adminOnly:true},{label:'Journal d’activité',to:'/admin/audit',icon:History,adminOnly:true},{label:'Paramètres',to:'/admin/parametres',icon:Settings,adminOnly:true}]},
]

function currentItem(pathname:string,search:string){
 const route=pathname+search
 if(pathname==='/admin/recherche')return {label:'Recherche globale',to:'/admin/recherche',icon:Search}
 if(pathname==='/admin/demandes'&&search.includes('kind='))return groups[1].items.find(item=>item.to===route)||groups[1].items[0]
 if(pathname==='/admin/packages'&&search.includes('promotion=1'))return groups[2].items[3]
 return groups.flatMap(group=>group.items).find(item=>item.to===pathname)||groups[1].items[0]
}

export function AdminLayout({user,unread=0,newRequests=0,children}:{user:User;unread?:number;newRequests?:number;children:ReactNode}){
 const location=useLocation(),navigate=useNavigate(),cache=useQueryClient()
 const [mobileOpen,setMobileOpen]=useState(false)
 const [collapsed,setCollapsed]=useState(false)
 const [loggingOut,setLoggingOut]=useState(false)
 const [logoutError,setLogoutError]=useState('')
 const admin=user.role==='ADMIN'
 const active=!admin&&location.pathname==='/admin'?groups[1].items[0]:currentItem(location.pathname,location.search)
 useEffect(()=>{setMobileOpen(false)},[location.pathname,location.search])
 useEffect(()=>{
  if(!mobileOpen)return
  const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setMobileOpen(false)}
  window.addEventListener('keydown',close)
  return ()=>window.removeEventListener('keydown',close)
 },[mobileOpen])
 async function logout(){
  setLoggingOut(true);setLogoutError('')
  try{await api.post('/auth/logout');setToken('');cache.clear();navigate('/admin')}
  catch{setLogoutError('Déconnexion impossible. Réessayez.')}
  finally{setLoggingOut(false)}
 }
 function search(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const value=String(new FormData(event.currentTarget).get('q')||'').trim()
  navigate('/admin/recherche'+(value?'?q='+encodeURIComponent(value):''))
 }
 return <div className={'admin-shell'+(collapsed?' admin-shell-collapsed':'')} lang="fr" dir="ltr">
  {mobileOpen&&<button className="admin-scrim" type="button" aria-label="Fermer le menu" onClick={()=>setMobileOpen(false)}/>}
  <aside className={'admin-sidebar'+(mobileOpen?' is-open':'')} aria-label="Navigation du back-office">
   <div className="admin-brand"><Link to="/admin" aria-label="Accueil du back-office"><img src="/images/logo-white.png" width="146" height="49" alt="MAI Tourisme"/></Link><button type="button" className="admin-collapse" aria-label={collapsed?'Déployer le menu':'Replier le menu'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronRight size={18}/>:<ChevronLeft size={18}/>}</button><button type="button" className="admin-mobile-close" aria-label="Fermer le menu" onClick={()=>setMobileOpen(false)}><X size={20}/></button></div>
   <div className="admin-sidebar-scroll"><p className="admin-workspace-label">ESPACE DE GESTION</p><nav aria-label="Rubriques administratives">{groups.map(group=>{
    const items=group.items.filter(item=>admin||!item.adminOnly)
    if(!items.length)return null
    return <div className="admin-nav-group" key={group.label}><p>{group.label}</p>{items.map(item=>{const Icon=item.icon;const selected=active.to===item.to;return <NavLink key={item.to} to={item.to} end={item.to==='/admin'} title={collapsed?item.label:undefined} className={selected?'active':''} aria-current={selected?'page':undefined}><Icon size={18} strokeWidth={1.8}/><span className="admin-nav-label">{item.label}</span>{item.badge&&newRequests>0&&<span className="admin-nav-badge" aria-label={`${newRequests} nouvelles demandes`}>{newRequests}</span>}{item.to==='/admin/notifications'&&unread>0&&<span className="admin-nav-badge" aria-label={`${unread} notifications non lues`}>{unread}</span>}</NavLink>})}</div>
   })}</nav></div>
   <div className="admin-sidebar-foot"><span className="admin-avatar">{user.name.slice(0,1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{admin?'Administrateur':'Agent'}</small></div></div>
  </aside>
  <div className="admin-main">
   <div className="admin-topbar"><button className="admin-mobile-menu" type="button" aria-label="Ouvrir le menu" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(true)}><Menu size={22}/></button><div className="admin-topbar-heading"><span>MAI TOURISME</span><strong>{active.label}</strong></div><form className="admin-global-search" role="search" onSubmit={search}><Search size={18} aria-hidden="true"/><input key={location.pathname+location.search} name="q" defaultValue={location.pathname==='/admin/recherche'?new URLSearchParams(location.search).get('q')||'':''} aria-label="Rechercher dans le back-office" placeholder="Rechercher une demande, un client…"/><kbd>↵</kbd></form><div className="admin-topbar-actions"><Link className="admin-icon-button" to="/admin/notifications" aria-label={`Notifications${unread?' : '+unread+' non lues':''}`}><Bell size={20}/>{unread>0&&<span className="admin-notification-dot"/>}</Link><span className="admin-topbar-avatar" title={user.name}>{user.name.slice(0,1).toUpperCase()}</span><button type="button" className="admin-logout" disabled={loggingOut} onClick={()=>void logout()}><LogOut size={17}/><span>Déconnexion</span></button></div></div>
   <div className="admin-content"><nav className="admin-breadcrumb" aria-label="Fil d’Ariane"><Link to="/admin">Administration</Link><ChevronRight size={14} aria-hidden="true"/><span aria-current="page">{active.label}</span></nav>{logoutError&&<p className="notice" role="alert">{logoutError}</p>}{children}</div>
  </div>
 </div>
}
