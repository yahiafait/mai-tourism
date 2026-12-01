import {test} from 'node:test'
import assert from 'node:assert/strict'
import rules from '../dist/rules.js'

test('la capacité inclut les places déjà confirmées',()=>{
 assert.equal(rules.reservationFits(20,18,2),true)
 assert.equal(rules.reservationFits(20,18,3),false)
 assert.equal(rules.reservationFits(20,18,0),false)
})
test('le montant remisé est arrondi au dirham',()=>{
 assert.equal(rules.netPrice(8999,15),7649)
})
test('bcrypt limite la taille en octets UTF-8',()=>{
 assert.equal(rules.passwordFitsBcrypt('é'.repeat(36)),true)
 assert.equal(rules.passwordFitsBcrypt('é'.repeat(37)),false)
})
