import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import postcss from 'postcss'

const stylesheet=postcss.parse(readFileSync(new URL('../src/style.css',import.meta.url),'utf8'))

function columns(selector,width){
 let value
 stylesheet.walkRules(rule=>{
  if(!rule.selectors.includes(selector))return
  for(let parent=rule.parent;parent?.type!=='root';parent=parent?.parent){
   if(parent.type==='atrule'&&parent.name==='media'){
    const max=parent.params.match(/max-width\s*:\s*(\d+)px/)
    if(max&&width>Number(max[1]))return
   }
  }
  rule.walkDecls('grid-template-columns',decl=>{value=decl.value})
 })
 if(!value)throw new Error(`Grille absente : ${selector}`)
 const repeat=value.match(/^repeat\((\d+),/)
 return repeat?Number(repeat[1]):value.split(/\s+/).length
}

test('les grilles gardent une largeur adaptée aux cinq formats demandés',()=>{
 const expected=[
  [320,1,1,1],
  [375,1,1,1],
  [768,3,2,2],
  [1024,3,4,3],
  [1440,6,4,3],
 ]
 for(const [width,search,filters,cards] of expected){
  assert.equal(columns('.search',width),search,`recherche à ${width}px`)
  assert.equal(columns('.catalogue-filters',width),filters,`filtres à ${width}px`)
  assert.equal(columns('.cards',width),cards,`cartes à ${width}px`)
 }
})
