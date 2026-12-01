import {ArrowRight} from 'lucide-react'
import {Link} from 'react-router-dom'
import {date,money,type Article,type Destination,type Pack} from '../api'
import {optimizedImage} from '../image'
import {useLocale} from '../i18n'

export function Intro({label,title,text,language}:{label:string;title:string;text:string;language?:'fr'|'en'}) {
 return <section className="intro"><div className="wrap"><p className="eyebrow">{label}</p><h1 lang={language}>{title}</h1><p lang={language}>{text}</p></div></section>
}

export function ContentCard({item,to}:{item:Destination|Pack|Article;to:string}) {
 const {t}=useLocale()
 return <article className="card"><Link className="card-media" to={to} aria-label={t('discover')+' '+item.title}><img src={optimizedImage(item.image)} alt="" loading="lazy" decoding="async" width="600" height="400"/></Link><div className="card-body"><p className="eyebrow" lang="fr">{'price'in item?item.service:'country'in item?item.country:date(item.createdAt)}</p><h3><Link to={to} lang={item.contentLanguage||'fr'}>{item.title}</Link></h3><p lang={item.contentLanguage||'fr'}>{item.description.slice(0,130)}</p>{'country'in item&&typeof item.fromPrice==='number'&&<p className="price">{t('priceFrom')} {money(item.fromPrice)}</p>}{'price'in item&&<><p className="price">{item.discount>0&&<><del>{money(item.price)}</del> </>}{money(Math.round(item.price*(100-item.discount)/100))} <small>· {item.days} {t('days')}</small></p>{item.departure&&<p className="card-detail">{t('departure')} {date(item.departure)}</p>}{typeof item.remaining==='number'&&<p className="card-detail">{item.remaining} {t('remaining')}</p>}</>}<Link className="textlink" to={to}>{t('discover')} <ArrowRight size={16}/></Link></div></article>
}
