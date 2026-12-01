import {test} from 'node:test'
import assert from 'node:assert/strict'

const base=(process.env.TEST_WEB_URL||'http://localhost:18080').replace(/\/$/,'')
const get=(path,cookie)=>fetch(base+path,{headers:cookie?{Cookie:`mai_locale=${cookie}`}:{}})

test('les pages publiques servent du HTML lisible dès la réponse',async()=>{
 for(const path of ['/','/presentation','/destinations','/offres','/actualites','/contact']){
  const response=await get(path,'fr')
  assert.equal(response.status,200,path)
  assert.match(response.headers.get('content-type')||'',/text\/html/,path)
  const html=await response.text()
  assert.match(html,/<html lang="fr"/,path)
  assert.match(html,/<main[\s>]/,path)
  assert.match(html,/MAI Tourisme/i,path)
 }
})

test('la page anglaise ne montre pas de bandeau provisoire et un ancien choix arabe revient au français',async()=>{
 const english=await get('/destinations','en')
 assert.equal(english.status,200)
 const html=await english.text()
 assert.match(html,/<html lang="en"/)
 assert.match(html,/<meta name="robots" content="noindex/)
 assert.doesNotMatch(html,/English preview: published content/)
 const legacy=await get('/destinations','ar')
 assert.equal(legacy.status,200)
 assert.match(await legacy.text(),/<html lang="fr"/)
})

test('les fiches publiées sont rendues côté serveur',async()=>{
 const response=await get('/api/v1/destinations')
 assert.equal(response.status,200)
 const items=await response.json()
 assert.ok(items.length>0,'Le seed QA doit contenir une destination publiée')
 const detail=await get('/destinations/'+encodeURIComponent(items[0].slug),'fr')
 assert.equal(detail.status,200)
 const html=await detail.text()
 assert.ok(html.includes(items[0].title))
 assert.match(html,/<meta name="description"/)
})

test('l’accueil présente toutes les destinations et offres publiées',async()=>{
 const [destinations,offers,home]=await Promise.all([
  get('/api/v1/destinations').then(response=>response.json()),
  get('/api/v1/packages').then(response=>response.json()),
  get('/').then(response=>response.text()),
 ])
 assert.ok(destinations.length>0)
 assert.ok(offers.length>0)
 for(const item of destinations)assert.ok(home.includes('/destinations/'+item.slug),`Destination absente de l’accueil : ${item.slug}`)
 for(const item of offers)assert.ok(home.includes('/offres/'+item.slug),`Offre absente de l’accueil : ${item.slug}`)
})

test('les pages privées sont non indexées et les routes inconnues répondent 404',async()=>{
 const privatePage=await get('/espace-client')
 assert.equal(privatePage.status,200)
 assert.match(await privatePage.text(),/<meta name="robots" content="noindex/)
 assert.equal((await get('/cette-page-nexiste-pas')).status,404)
 assert.equal((await get('/robots.txt')).status,200)
 assert.equal((await get('/sitemap.xml')).status,200)
})
