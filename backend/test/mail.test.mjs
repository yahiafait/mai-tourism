import {test} from 'node:test'
import assert from 'node:assert/strict'
import nodemailer from 'nodemailer'

test('le transport e-mail construit un message sans service externe',async()=>{
 const transport=nodemailer.createTransport({jsonTransport:true})
 const result=await transport.sendMail({
  from:'MAI Tourisme <no-reply@example.test>',
  to:'client@example.test',
  subject:'Confirmation de test',
  text:'Votre demande a été enregistrée.'
 })
 const message=JSON.parse(result.message)
 assert.equal(message.to[0].address,'client@example.test')
 assert.equal(message.subject,'Confirmation de test')
 assert.equal(message.text,'Votre demande a été enregistrée.')
})
