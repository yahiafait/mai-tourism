import {Compass,MapPin,Ticket,Users} from 'lucide-react'

export const navigation=[['Accueil','/'],['Présentation','/presentation'],['Destinations','/destinations'],['Offres et promotions','/offres'],['Actualités','/actualites'],['Contact','/contact']]
export const services=[
 {title:'Billetterie',label:'Avion, train, bus et croisière.',path:'/billetterie',icon:Ticket},
 {title:'Voyages',label:'Circuits, séjours et voyages sur mesure.',path:'/voyages',icon:Compass},
 {title:'Hadj et Omra',label:'Un accompagnement à chaque étape.',path:'/hadj-omra',icon:MapPin},
 {title:'Événementiel',label:'Congrès, séminaires et voyages corporate.',path:'/evenementiel',icon:Users}
]
