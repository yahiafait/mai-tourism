import {PrismaClient,Role} from '@prisma/client'
import {hash} from 'bcryptjs'
import {isEmail} from 'class-validator'
import {passwordFitsBcrypt} from './rules'

const db=new PrismaClient()
async function createAdmin(){
 const email=process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
 const password=process.env.INITIAL_ADMIN_PASSWORD
 if(!email||!isEmail(email)||!password||password.length<12||!passwordFitsBcrypt(password)) throw new Error('Définissez INITIAL_ADMIN_EMAIL et INITIAL_ADMIN_PASSWORD')
 if(await db.user.count({where:{role:Role.ADMIN}})) throw new Error('Un administrateur existe déjà')
 await db.user.create({data:{email,password:await hash(password,12),name:'Administration MAI Tourisme',role:Role.ADMIN,verified:true}})
}
createAdmin().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>db.$disconnect())
