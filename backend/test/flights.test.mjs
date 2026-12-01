import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
process.env.JWT_SECRET ||= 'test-secret-only-for-local-unit-tests-32-chars'
const {FlightsService,normalizeDuffelOffer,normalizeSerpApiFlight}=require('../dist/modules/flights/flights.service.js')

const future=new Date(Date.now()+86400000).toISOString()
const fixture={id:'off_123',live_mode:true,total_currency:'EUR',total_amount:'245.50',base_amount:'200.00',tax_amount:'45.50',expires_at:future,owner:{name:'Exemple Air',iata_code:'EA'},passengers:[{}],cabin_class:'economy',conditions:{change_before_departure:{allowed:true,penalty_amount:'20.00',penalty_currency:'EUR'},refund_before_departure:{allowed:false}},slices:[{duration:'PT2H30M',segments:[{origin:{iata_code:'CMN'},destination:{iata_code:'CDG'},departing_at:'2026-12-10T08:00:00',arriving_at:'2026-12-10T10:30:00',operating_carrier:{name:'Exemple Air'},operating_carrier_flight_number:'123'}]}]}

test('les offres de test et expirées ne sont jamais affichées',()=>{
 assert.equal(normalizeDuffelOffer({...fixture,live_mode:false},new Date().toISOString()),null)
 assert.equal(normalizeDuffelOffer({...fixture,expires_at:'2020-01-01T00:00:00Z'},new Date().toISOString()),null)
})
test('une offre réelle conserve prix, devise, transporteur et règles',()=>{
 const offer=normalizeDuffelOffer(fixture,new Date().toISOString())
 assert.equal(offer.totalAmount,245.5)
 assert.equal(offer.currency,'EUR')
 assert.equal(offer.slices[0].segments[0].operatingCarrier,'Exemple Air')
 assert.equal(offer.conditions.refund,'Non autorisé')
})
test('les recherches invalides sont refusées avant un appel fournisseur',()=>{
 const flights=new FlightsService()
 const valid={origin:'CMN',destination:'CDG',departureDate:'2099-12-10',adults:1,childAges:[],infantAges:[],cabin:'economy',directOnly:false}
 assert.doesNotThrow(()=>flights.validate(valid))
 assert.throws(()=>flights.validate({...valid,origin:'CMN',destination:'CMN'}))
 assert.throws(()=>flights.validate({...valid,returnDate:'2099-12-09'}))
 assert.throws(()=>flights.validate({...valid,infantAges:[1,1]}))
})

test('un résultat Google Flights conserve sa source et signale un retour non sélectionné',()=>{
 const criteria={origin:'CMN',destination:'CDG',departureDate:'2099-12-10',returnDate:'2099-12-17',adults:2,childAges:[],infantAges:[],cabin:'economy',directOnly:true}
 const row={price:1800,total_duration:180,flights:[{airline:'Exemple Air',flight_number:'EA 123',duration:180,departure_airport:{id:'CMN',time:'2099-12-10 08:00'},arrival_airport:{id:'CDG',time:'2099-12-10 11:00'}}]}
 const offer=normalizeSerpApiFlight(row,criteria,new Date().toISOString(),'MAD')
 assert.equal(offer.provider,'serpapi')
 assert.equal(offer.returnPending,true)
 assert.equal(offer.requestedReturnDate,criteria.returnDate)
 assert.equal(offer.slices[0].segments[0].origin,'CMN')
 assert.equal(normalizeSerpApiFlight({...row,price:null},criteria,new Date().toISOString(),'MAD'),null)
})
