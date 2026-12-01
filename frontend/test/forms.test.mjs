import {test} from 'node:test'
import assert from 'node:assert/strict'
import {zodResolver} from '@hookform/resolvers/zod'
import {contactSubmissionSchema,submissionSchema} from '../src/forms.ts'

const base={name:' Amal Voyage ',email:'amal@example.test',phone:'+212 600 00 00 00',message:'Un devis pour deux adultes.'}
test('le formulaire accepte un numéro international et nettoie le nom',()=>{
 assert.equal(submissionSchema.parse(base).name,'Amal Voyage')
})
test('le formulaire refuse une adresse ou un téléphone invalide',()=>{
 assert.equal(submissionSchema.safeParse({...base,email:'amal'}).success,false)
 assert.equal(submissionSchema.safeParse({...base,phone:'un numéro'}).success,false)
})
test('le contact exige un consentement explicite',()=>{
 assert.equal(contactSubmissionSchema.safeParse({...base,consent:false}).success,false)
 assert.equal(contactSubmissionSchema.safeParse({...base,consent:true}).success,true)
})
test('le resolver du formulaire remonte les erreurs Zod 4 sans interrompre la saisie',async()=>{
 const resolve=zodResolver(contactSubmissionSchema)
 const options={criteriaMode:'firstError',fields:{},shouldUseNativeValidation:false}
 const invalid=await resolve({...base,consent:false},{},options)
 assert.equal(invalid.errors.consent?.message,'Votre accord est nécessaire.')
 const valid=await resolve({...base,consent:true},{},options)
 assert.equal(valid.values.name,'Amal Voyage')
 assert.deepEqual(valid.errors,{})
})
