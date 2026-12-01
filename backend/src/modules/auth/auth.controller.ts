import { Body,Controller,Module,Post,Req,Res } from '@nestjs/common'
import type { Request,Response } from 'express'
import { Credentials,Email,Register,Reset,Token } from '../auth/dto'

import { AuthService } from './auth.service'

@Controller('auth')
export class AuthController {
  constructor(private readonly service:AuthService) {}
  @Post('register') async register(@Body() body: Register) {return this.service.register(body)}
  @Post('login') async login(@Body() body: Credentials,@Res({passthrough:true}) res:Response) {return this.service.login(body,res)}
  @Post('refresh') async refresh(@Req() req:Request,@Res({passthrough:true}) res:Response) {return this.service.refresh(req,res)}
  @Post('logout') async logout(@Req() req:Request,@Res({passthrough:true}) res:Response) {return this.service.logout(req,res)}
  @Post('forgot-password') async forgot(@Body() body:Email) {return this.service.forgot(body)}
  @Post('verify-email') verify(@Body() body:Token) {return this.service.verify(body)}
  @Post('reset-password') async reset(@Body() body:Reset) {return this.service.reset(body)}
}


@Module({controllers:[AuthController],providers:[AuthService]})
export class AuthModule {}
