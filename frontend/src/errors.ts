import axios from 'axios'

const englishErrors:Record<string,string>={
 'Connectez-vous pour suivre votre réservation':'Sign in to track your booking.',
 'Offre indisponible':'This offer is unavailable.',
 'Sélectionnez un départ disponible':'Choose an available departure.',
 'Destination indisponible':'This destination is unavailable.',
 'Détails invalides':'The request details are invalid.',
 'Sujet et accord nécessaires pour le contact':'A subject and consent are required.',
 'Vérifiez les villes et les dates du trajet':'Check the cities and travel dates.',
 'Précisez la société et le type d’événement':'Enter the company and event type.',
 'Nombre de voyageurs invalide':'The number of travelers is invalid.',
 'Sélectionnez une offre adaptée au nombre de voyageurs':'Choose an offer with enough places for your group.',
 'Capacité insuffisante':'There are not enough places available.',
 'Agent introuvable':'Agent not found.',
 'Devis incompatible':'This quote cannot be linked to the booking.',
 'Période invalide':'The selected date range is invalid.',
 'Lien invalide ou expiré':'This link is invalid or has expired.',
 'Lien expiré':'This link has expired.',
 'Adresse e-mail non vérifiée':'Email address not verified.',
 'Identifiants invalides':'Invalid credentials.',
 'Identifiants invalides ou adresse non vérifiée':'Invalid credentials or unverified email address.'
}

export function localizedErrorText(error:unknown,locale:'fr'|'en'){
 const en=locale==='en'
 if(axios.isAxiosError(error)){
  const status=error.response?.status
  const message=error.response?.data?.message
  if(status===401){
   if(en)return error.config?.url?.includes('/auth/login')?'Invalid credentials.':'Please sign in to continue.'
   return typeof message==='string'&&message!=='Unauthorized'?message:'Connectez-vous pour continuer.'
  }
  if(status===403){
   if(error.config?.url?.includes('/auth/login')&&message==='Adresse e-mail non vérifiée')return en?'Email address not verified. Open the verification link in your email before signing in.':'Adresse e-mail non vérifiée. Ouvrez le lien reçu par e-mail avant de vous connecter.'
   return en?'You do not have permission to do this.':'Vous ne disposez pas des droits requis.'
  }
  if(status===404)return en?'This content could not be found.':'Ce contenu est introuvable.'
  if(status===429)return en?'Too many attempts. Try again in a minute.':'Trop de tentatives. Réessayez dans une minute.'
  if(typeof message==='string'&&status&&status<500)return en?englishErrors[message]||'Please check the information entered.':message
  if(Array.isArray(message))return en?'Please check the information entered.':'Vérifiez les informations saisies.'
 }
 return en?'The service is temporarily unavailable.':'Le service est momentanément indisponible.'
}
