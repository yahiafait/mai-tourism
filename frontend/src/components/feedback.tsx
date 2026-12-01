import {errorText} from '../api'
import {useLocale} from '../i18n'

export function Message({error}:{error:unknown}) {
 return error?<p className="notice" role="alert">{errorText(error)}</p>:null
}

export function Busy() {
 const {t}=useLocale()
 return <div className="skeleton" role="status" aria-live="polite"><span className="sr-only">{t('loading')}</span><span aria-hidden="true">{t('loading')}</span></div>
}
