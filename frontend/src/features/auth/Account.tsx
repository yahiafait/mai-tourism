import {useEffect,useId,useRef,useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {useMutation} from '@tanstack/react-query'
import {Controller,useForm} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {ArrowRight,Bell,CalendarDays,FileText} from 'lucide-react'
import {z} from 'zod'
import {api,errorText,setToken} from '../../api'
import {client,useMe} from '../../app/query'
import {CustomerWorkspace} from '../../components/account'
import {Message} from '../../components/feedback'
import {InternationalPhoneInput} from '../../components/InternationalPhoneInput'
import {Intro} from '../../components/public'
import {useLocale} from '../../i18n'

const authSchema=z.object({email:z.string().email().optional(),name:z.string().trim().min(2).max(100).optional(),phone:z.union([z.literal(''),z.string().regex(/^[+0-9 ().-]{7,30}$/)]).optional(),password:z.string().min(1).max(64).optional()})
type AuthValues=z.infer<typeof authSchema>
export function Account({mode:initial='login'}:{mode?:string}) {
 const {locale,t}=useLocale()
 const L=(fr:string,en:string)=>locale==='en'?en:fr
 const [mode,setMode]=useState(initial)
 const formId=useId()
 const [params]=useSearchParams()
 const navigate=useNavigate()
 const returnTo=params.get('returnTo')
 const bookingReturn=returnTo?.startsWith('/')&&!returnTo.startsWith('//')&&!returnTo.startsWith('/\\')?returnTo:null
 const me=useMe()
 const {register,control,reset,handleSubmit,formState:{errors}}=useForm<AuthValues>({resolver:zodResolver(authSchema.superRefine((values,context)=>{
  if(['register','reset-password'].includes(mode)&&(!values.password||values.password.length<12)) context.addIssue({code:'custom',path:['password'],message:L('Utilisez au moins 12 caractères.','Use at least 12 characters.')})
 }))})
 const mutate=useMutation({mutationFn:async(values:AuthValues)=>{
  const {data}=await api.post('/auth/'+mode,{...values,...(mode==='verify-email'||mode==='reset-password'?{token:params.get('token')}: {})})
  if(mode==='login'){setToken(data.accessToken);await client.invalidateQueries({queryKey:['me']})}
 },onSuccess:()=>{if(mode==='login'&&bookingReturn)navigate(bookingReturn)}})
 const verificationStarted=useRef<string|null>(null)
 const verificationToken=params.get('token')
 useEffect(()=>{
  if(mode==='verify-email'&&verificationToken&&verificationStarted.current!==verificationToken){
   verificationStarted.current=verificationToken
   mutate.reset()
   mutate.mutate({})
  }
 },[mode,verificationToken,mutate])
 async function logout(){
  await api.post('/auth/logout');setToken('');client.clear();navigate('/')
 }
 const titles:Record<string,string>={login:L('Connexion','Sign in'),register:L('Créer un compte','Create account'),'forgot-password':L('Mot de passe oublié','Forgot password'),'verify-email':L('Vérifier mon adresse','Verify my email'),'reset-password':L('Nouveau mot de passe','New password')}
 return <div className="account-page"><Intro label={t('customer')} title={me.data&&mode==='login'?L('Votre espace voyage','Your travel space'):titles[mode]} text={L('Retrouvez vos demandes et suivez vos réservations.','View your requests and track your bookings.')}/><section className="wrap section account-section">
 {me.data&&mode==='login'?<CustomerWorkspace user={me.data} onLogout={logout}/>:<div className="account-access"><aside className="account-access-art"><img src="/images/destinations/rabat.webp" alt="" loading="lazy"/><div className="account-access-copy"><p className="eyebrow">MAI TOURISME</p><h2>{L('Le voyage commence ici.','Your journey starts here.')}</h2><p>{L('Un espace simple pour préparer vos projets et garder vos échanges à portée de main.','A simple space to plan your trips and keep every conversation close at hand.')}</p><ul><li><FileText size={18} aria-hidden="true"/>{L('Retrouvez toutes vos demandes','Find all your requests')}</li><li><CalendarDays size={18} aria-hidden="true"/>{L('Suivez vos réservations','Track your bookings')}</li><li><Bell size={18} aria-hidden="true"/>{L('Consultez les nouveautés','See your latest updates')}</li></ul></div></aside>
 {mode==='verify-email'?<div className="panel form auth" aria-live="polite">
  {!verificationToken&&<p className="notice" role="alert">{L('Ce lien de validation est incomplet. Ouvrez le lien complet reçu par e-mail.','This verification link is incomplete. Open the full link from your email.')}</p>}
  {verificationToken&&mutate.isPending&&<p role="status">{L('Validation de votre adresse en cours…','Verifying your email address…')}</p>}
  {mutate.isSuccess&&<p className="success" role="status">{L('Adresse e-mail validée. Vous pouvez maintenant vous connecter avec le mot de passe créé lors de l’inscription.','Email verified. You can now sign in with the password you created during registration.')}</p>}
  <Message error={mutate.error}/>
  {mutate.isError&&<p>{L('Si le lien a expiré, ouvrez « Créer un compte » et saisissez à nouveau la même adresse et le même mot de passe pour recevoir un nouveau lien.','If the link expired, open “Create account” and enter the same email address and password to receive a new link.')}</p>}
  <Link className="btn" to="/espace-client">{L('Aller à la connexion','Go to sign in')} <ArrowRight size={17} aria-hidden="true"/></Link>
 </div>:<form className="panel form auth" onSubmit={handleSubmit(values=>mutate.mutate(values))}>
 {mode==='register'&&<label>{t('name')}<input required autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name?formId+'-name':undefined} {...register('name')}/>{errors.name&&<small id={formId+'-name'}>{L('Indiquez au moins deux caractères.','Enter at least two characters.')}</small>}</label>}
 {mode==='register'&&<label>{t('phone')} <span className="muted">({L('facultatif','optional')})</span><Controller name="phone" control={control} render={({field})=><InternationalPhoneInput {...field} value={field.value||''} locale={locale} invalid={!!errors.phone} describedBy={errors.phone?formId+'-phone':undefined}/>}/>{errors.phone&&<small id={formId+'-phone'}>{t('phoneError')}</small>}</label>}
 {!['verify-email','reset-password'].includes(mode)&&<label>{t('email')}<input required type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email?formId+'-email':undefined} {...register('email')}/>{errors.email&&<small id={formId+'-email'}>{L('Adresse e-mail invalide.','Invalid email address.')}</small>}</label>}
 {['login','register','reset-password'].includes(mode)&&<label>{L('Mot de passe','Password')}<input required type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='login'?1:12} maxLength={64} aria-invalid={!!errors.password} aria-describedby={errors.password?formId+'-password':undefined} {...register('password')}/>{errors.password&&<small id={formId+'-password'}>{mode==='login'?L('Indiquez votre mot de passe.','Enter your password.'):L('Utilisez au moins 12 caractères.','Use at least 12 characters.')}</small>}</label>}
 {mode==='login'&&<p className="muted">{L('Nouveau compte ? Ouvrez d’abord le lien de validation reçu par e-mail.','New account? Open the verification link from your email first.')}</p>}
 {Object.keys(errors).length>0&&<p className="notice" role="alert">{L('Vérifiez les champs saisis.','Please check the fields above.')}</p>}
 <button className="btn" disabled={mutate.isPending}>{titles[mode]}</button><Message error={mutate.error}/>
 {mutate.isSuccess&&mode!=='login'&&<p className="success" role="status">{mode==='register'?L('Si cette adresse peut être inscrite, vous recevrez un lien de vérification par e-mail. Ouvrez-le avant de vous connecter.','If this address can be registered, you will receive a verification link by email. Open it before signing in.'):mode==='forgot-password'?L('Si cette adresse est éligible, vous recevrez un e-mail.','If this address is eligible, you will receive an email.'):L('Opération terminée. Vous pouvez vous connecter.','Done. You can now sign in.')}</p>}
 {mutate.isSuccess&&mode==='register'&&['localhost','127.0.0.1'].includes(window.location.hostname)&&<p><a className="textlink" href={`http://${window.location.hostname}:8025/`} target="_blank" rel="noopener noreferrer">{L('Ouvrir la boîte e-mail locale pour valider le compte','Open the local email inbox to verify your account')}</a></p>}
 {initial==='login'?<div className="actions">{['login','register','forgot-password'].filter(item=>item!==mode).map(item=><button className="textlink" key={item} type="button" onClick={()=>{reset();mutate.reset();setMode(item)}}>{titles[item]}</button>)}</div>:<Link to="/espace-client">{L('Revenir à la connexion','Back to sign in')}</Link>}
 </form>}</div>}
 </section></div>
}
