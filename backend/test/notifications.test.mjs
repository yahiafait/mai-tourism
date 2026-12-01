import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sealEmail,openEmail} from '../dist/modules/notifications/crypto.js'

test('les liens de vérification restent chiffrés dans la file e-mail',()=>{
 const previous=process.env.JWT_SECRET
 process.env.JWT_SECRET='test-notifications-secret-longer-than-32-characters'
 try{
  const link='https://example.test/verification?token=secret-token'
  const sealed=sealEmail(link)
  assert.ok(!sealed.includes('secret-token'))
  assert.equal(openEmail(sealed),link)
  const parts=sealed.split('.')
  parts[3]=(parts[3][0]==='A'?'B':'A')+parts[3].slice(1)
  assert.throws(()=>openEmail(parts.join('.')))
 }finally{
  if(previous===undefined)delete process.env.JWT_SECRET
  else process.env.JWT_SECRET=previous
 }
})
