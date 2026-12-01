import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto'

function key(){
 const secret=process.env.JWT_SECRET
 if(!secret||secret.length<32)throw new Error('JWT_SECRET absent pour le chiffrement des e-mails')
 return createHash('sha256').update('mai-email-v1:').update(secret).digest()
}
export function sealEmail(plain:string){
 const nonce=randomBytes(12)
 const cipher=createCipheriv('aes-256-gcm',key(),nonce)
 const body=Buffer.concat([cipher.update(plain,'utf8'),cipher.final()])
 return ['v1',nonce.toString('base64url'),cipher.getAuthTag().toString('base64url'),body.toString('base64url')].join('.')
}
export function openEmail(value:string){
 const [version,nonce,tag,body]=value.split('.')
 if(version!=='v1'||!nonce||!tag||!body)throw new Error('Format e-mail chiffré invalide')
 const decipher=createDecipheriv('aes-256-gcm',key(),Buffer.from(nonce,'base64url'))
 decipher.setAuthTag(Buffer.from(tag,'base64url'))
 return Buffer.concat([decipher.update(Buffer.from(body,'base64url')),decipher.final()]).toString('utf8')
}
