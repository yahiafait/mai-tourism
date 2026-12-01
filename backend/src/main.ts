import 'reflect-metadata'
import {NestFactory} from '@nestjs/core'
import {ValidationPipe} from '@nestjs/common'
import {SwaggerModule,DocumentBuilder} from '@nestjs/swagger'
import type {Request,Response} from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import {randomUUID} from 'node:crypto'
import {AppModule} from './app.module'
import {origin} from './common/runtime'

async function bootstrap() {
  const app = await NestFactory.create(AppModule,{bodyParser:true})
  const allowedOrigins=new Set([origin])
  if(process.env.PREVIEW_ORIGIN)allowedOrigins.add(new URL(process.env.PREVIEW_ORIGIN).origin)
  const configuredOrigin=new URL(origin)
  if(configuredOrigin.protocol==='http:'&&['localhost','127.0.0.1'].includes(configuredOrigin.hostname)){
    const port=configuredOrigin.port?':'+configuredOrigin.port:''
    allowedOrigins.add('http://localhost'+port)
    allowedOrigins.add('http://127.0.0.1'+port)
  }
  app.setGlobalPrefix('api/v1')
  if(process.env.TRUST_PROXY==='1') app.getHttpAdapter().getInstance().set('trust proxy',1)
  app.use(helmet())
  app.use(cookieParser())
  app.use((req:Request,res:Response,next:()=>void)=>{
    const requestId=randomUUID()
    const start=process.hrtime.bigint()
    res.setHeader('X-Request-Id',requestId)
    res.on('finish',()=>{
      if(req.path==='/api/v1/health')return
      console.log(JSON.stringify({time:new Date().toISOString(),level:'info',event:'http_request',requestId,method:req.method,path:req.path,status:res.statusCode,durationMs:Number(process.hrtime.bigint()-start)/1e6}))
    })
    next()
  })
  app.enableCors({origin:[...allowedOrigins],credentials:true})
  app.use((req:Request,res:Response,next:()=>void)=>{
    if (req.method !== 'GET' && req.headers.origin && !allowedOrigins.has(req.headers.origin)) { res.status(403).json({message:'Origine non autorisée'}); return }
    next()
  })
  app.use('/api/v1/auth',rateLimit({windowMs:60000,limit:30}))
  app.use(['/api/v1/requests','/api/v1/newsletter'],rateLimit({windowMs:60000,limit:12}))
  app.use('/api/v1/flights/search',rateLimit({windowMs:60000,limit:4}))
  app.use('/api/v1/flights/offers',rateLimit({windowMs:60000,limit:12}))
  app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}))
  if (!origin.startsWith('https:')) SwaggerModule.setup('api/v1/docs',app,SwaggerModule.createDocument(app,new DocumentBuilder().setTitle('MAI Tourisme').setVersion('1').addBearerAuth().build()))
  await app.listen(3000,'0.0.0.0')
}
void bootstrap()
