import {test} from 'node:test'
import assert from 'node:assert/strict'
import axios from 'axios'
import {localizedErrorText} from '../src/errors.ts'

function httpError(status,message,url='/requests'){
 const error=new axios.AxiosError('Request failed')
 error.config={url}
 error.response={status,data:{message}}
 return error
}

test('les erreurs réseau et serveur ont un message utile dans chaque langue',()=>{
 const offline=new axios.AxiosError('Network Error')
 assert.match(localizedErrorText(offline,'fr'),/indisponible/)
 assert.match(localizedErrorText(offline,'en'),/unavailable/)
 assert.match(localizedErrorText(httpError(503,'Internal Server Error'),'en'),/unavailable/)
})

test('les erreurs de session, de droit et de saisie ne restent pas en français en anglais',()=>{
 assert.equal(localizedErrorText(httpError(401,'Unauthorized'),'en'),'Please sign in to continue.')
 assert.match(localizedErrorText(httpError(401,'Identifiants invalides','/auth/login'),'en'),/Invalid credentials/)
 assert.match(localizedErrorText(httpError(403,'Adresse e-mail non vérifiée','/auth/login'),'en'),/verification link/)
 assert.match(localizedErrorText(httpError(403,'Forbidden'),'en'),/permission/)
 assert.match(localizedErrorText(httpError(429,'Too Many Requests'),'en'),/Too many attempts/)
 assert.equal(localizedErrorText(httpError(400,'Capacité insuffisante'),'en'),'There are not enough places available.')
 assert.equal(localizedErrorText(httpError(400,'Capacité insuffisante'),'fr'),'Capacité insuffisante')
})
