import {cpSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

const root=resolve(import.meta.dirname,'..')
const source=resolve(root,'preview')
const images=resolve(root,'frontend/public/images')
const output=resolve(root,'_site')
if(!existsSync(source)||!existsSync(images))throw new Error('Sources GitHub Pages manquantes')
mkdirSync(output,{recursive:true})
const repo=process.env.GITHUB_REPOSITORY?.split('/').at(-1)||'mai-tourism'
const base=`/${repo}/`
const version=createHash('sha256').update(readFileSync(resolve(source,'styles.css'))).update(readFileSync(resolve(source,'app.js'))).digest('hex').slice(0,12)
const html=readFileSync(resolve(source,'index.html'),'utf8')
 .replace('<base href="./">',`<base href="${base}">`)
 .replace('./styles.css',`./styles.css?v=${version}`)
 .replace('./app.js',`./app.js?v=${version}`)
 .replaceAll('href="#/',`href="${base}`)
const routes=['presentation','destinations','offres','billetterie','actualites','contact','voyages','hadj-omra','evenementiel','croisieres','devis']
const slugs=['agadir','grenade','marrakech','italie','chefchaouen','barcelone','essaouira','lisbonne','rabat']
for(const route of [...routes,...slugs.map(slug=>`destinations/${slug}`)]){
 const directory=resolve(output,route)
 mkdirSync(directory,{recursive:true})
 writeFileSync(resolve(directory,'index.html'),html)
}
writeFileSync(resolve(output,'index.html'),html)
writeFileSync(resolve(output,'404.html'),html)
for(const file of ['styles.css','app.js'])cpSync(resolve(source,file),resolve(output,file))
cpSync(images,resolve(output,'images'),{recursive:true,force:true})
writeFileSync(resolve(output,'.nojekyll'),'')
console.log('Aperçu GitHub Pages assemblé dans _site')
