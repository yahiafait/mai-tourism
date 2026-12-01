import {Link} from 'react-router-dom'
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query'
import {Bell,Check} from 'lucide-react'
import {api,date,read} from '../api'
import {useLocale} from '../i18n'
import {Busy,Message} from './feedback'

export type NotificationList={rows:{id:string;type:string;title:string;message:string;titleEn:string;messageEn:string;requestId:string|null;createdAt:string;readAt:string|null}[];unread:number}
export const notificationQuery=()=>read<NotificationList>('/me/notifications')

export function NotificationInbox({staff=false}:{staff?:boolean}){
 const {locale}=useLocale()
 const cache=useQueryClient()
 const data=useQuery({queryKey:['notifications'],queryFn:notificationQuery,refetchInterval:30000})
 const mark=useMutation({mutationFn:(id:string)=>api.patch('/me/notifications/'+id+'/read'),onSuccess:()=>void cache.invalidateQueries({queryKey:['notifications']})})
 const L=(fr:string,en:string)=>staff||locale==='fr'?fr:en
 return <section className="notification-inbox"><div className="heading"><div><p className="eyebrow">MAI TOURISME</p><h2>{L('Notifications','Notifications')}</h2></div><Bell aria-hidden="true"/></div>
  {data.isLoading?<Busy/>:<Message error={data.error}/>}<p className="muted">{data.data?.unread||0} {L('non lues','unread')}</p>
  <div className="notification-list">{data.data?.rows.map(item=><article key={item.id} className={'panel notification-item'+(item.readAt?'':' unread')}><div><p className="eyebrow">{date(item.createdAt)}</p><h3>{L(item.title,item.titleEn||item.title)}</h3><p>{L(item.message,item.messageEn||item.message)}</p></div><div className="actions">{item.requestId&&<Link className="textlink" to={staff?'/admin/demandes':'/espace-client'}>{L('Voir les demandes','View requests')}</Link>}{!item.readAt&&<button type="button" className="btn secondary small" disabled={mark.isPending} onClick={()=>mark.mutate(item.id)}><Check size={16}/>{L('Marquer comme lue','Mark as read')}</button>}</div></article>)}</div>
  {data.data?.rows.length===0&&<p className="empty">{L('Aucune notification pour le moment.','No notifications yet.')}</p>}
  <Message error={mark.error}/>
 </section>
}

