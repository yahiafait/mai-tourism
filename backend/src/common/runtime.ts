import {BadRequestException,CanActivate,ExecutionContext,ForbiddenException,Injectable,UnauthorizedException} from '@nestjs/common'
import {JwtService} from '@nestjs/jwt'
import {Prisma,Role} from '@prisma/client'
import {createHash,randomBytes} from 'node:crypto'
import type {Request,Response} from 'express'
import {passwordFitsBcrypt} from '../rules'
import {db} from '../prisma/client'
import {sealEmail} from '../modules/notifications/crypto'

export {db}
export const origin = process.env.PUBLIC_ORIGIN || 'http://localhost:8080'
export const secret = process.env.JWT_SECRET
if (!secret || secret.length < 32) throw new Error('JWT_SECRET doit contenir au moins 32 caractères')
export const jwt = new JwtService({ secret, signOptions: { expiresIn: '10m', algorithm: 'HS256' } })
export const digest = (value: string) => createHash('sha256').update(value).digest('hex')
export const token = () => randomBytes(32).toString('hex')
export const safePassword=(password:string)=>{
  if (!passwordFitsBcrypt(password)) throw new BadRequestException('Mot de passe trop long')
  return password
}
export const profile = { id: true, name: true, phone: true, email: true, role: true, verified: true } as const
export type SessionRequest = Request & { user: { id: string; role: Role } }
export const cookie = { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'strict' as const, path: '/api/v1/auth' }
export const refreshAge = 7 * 86400000

export async function identity(req: Request) {
  const raw = req.headers.authorization
  if (!raw) return null
  try {
    if (!raw.startsWith('Bearer ')) throw new UnauthorizedException()
    const { sub,sid } = await jwt.verifyAsync<{sub: string;sid: string}>(raw.slice(7), { algorithms: ['HS256'] })
    if (typeof sub !== 'string' || typeof sid !== 'string' || !/^[a-f0-9]{64}$/.test(sid)) throw new UnauthorizedException()
    const session = await db.refreshToken.findUnique({where:{hash:sid},include:{user:{select:profile}}})
    if (session?.userId === sub && session.expires > new Date() && session.user.verified) return session.user
  } catch { throw new UnauthorizedException() }
  throw new UnauthorizedException()
}
@Injectable()
export class SessionGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<SessionRequest>()
    const user = await identity(req)
    if (!user) throw new UnauthorizedException()
    req.user = user
    return true
  }
}
export function admin(req: SessionRequest) {
  if (req.user.role !== Role.ADMIN) throw new ForbiddenException()
}
export function staff(req: SessionRequest) {
  if (req.user.role === Role.CLIENT) throw new ForbiddenException()
}
export function requestScope(req: SessionRequest): Prisma.RequestWhereInput {
  return req.user.role === Role.AGENT ? { agentId: req.user.id } : {}
}
export async function mail(email: string, name: string, kind: string, userId: string) {
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) return
  const value = token()
  const hash=digest(value)
  const path = kind === 'VERIFY' ? 'verification' : 'reinitialiser'
  const linkOrigin=process.env.PREVIEW_ORIGIN || origin
  await db.$transaction(async tx=>{
    if(kind==='VERIFY')await tx.challenge.deleteMany({where:{userId,kind}})
    await tx.challenge.create({data:{hash,kind,userId,expires:new Date(Date.now()+3600000)}})
    await tx.emailDelivery.create({data:{eventKey:`auth:${kind}:${hash}`,recipient:email,subject:'MAI Tourisme — '+name,body:sealEmail(linkOrigin+'/'+path+'?token='+value)}})
  })
}
export function authResult(res: Response, user: {id: string}, raw: string) {
  res.cookie('mai_refresh',raw,{...cookie,maxAge:refreshAge})
  return {accessToken:jwt.sign({sub:user.id,sid:digest(raw)})}
}
