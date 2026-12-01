import { Body,Controller,Get,Module,Param,Patch,Query,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'
import { ProfileInput } from '../users/dto'

import { AccountService } from './account.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class AccountController {
  constructor(private readonly service:AccountService) {}
  @Get('me') me(@Req() req:SessionRequest) {return this.service.me(req)}
  @Patch('me') updateProfile(@Req() req:SessionRequest,@Body() body:ProfileInput) {return this.service.updateProfile(req,body)}
  @Get('me/requests') mine(@Req() req:SessionRequest) {return this.service.mine(req)}
  @Get('me/requests/history') async myHistory(@Req() req:SessionRequest,@Query('kind') kind='',@Query('page') page='1') {return this.service.myHistory(req,kind,page)}
  @Get('me/requests/:id') async myRequest(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.myRequest(req,id)}
}


@Module({controllers:[AccountController],providers:[SessionGuard,AccountService]})
export class AccountModule {}
