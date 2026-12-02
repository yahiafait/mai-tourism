import {cpSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const root=resolve(import.meta.dirname,'..')
const source=resolve(root,'preview')
const images=resolve(root,'frontend/public/images')
const output=resolve(root,'_site')
if(!existsSync(source)||!existsSync(images))throw new Error('Sources GitHub Pages manquantes')
mkdirSync(output,{recursive:true})
for(const file of ['index.html','styles.css','app.js'])cpSync(resolve(source,file),resolve(output,file))
cpSync(images,resolve(output,'images'),{recursive:true,force:true})
writeFileSync(resolve(output,'.nojekyll'),'')
console.log('Aperçu GitHub Pages assemblé dans _site')
