import { Body,Controller,Get,Module,Param,Patch,Post,Query,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'
import { ChangeRole,ClientNoteInput } from '../users/dto'

import { UsersService } from './users.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class UsersController {
  constructor(private readonly service:UsersService) {}
  @Get('admin/users') users(@Req() req:SessionRequest) {return this.service.users(req)}
  @Get('admin/clients') async clients(@Req() req:SessionRequest,@Query('q') q='',@Query('page') page='1') {return this.service.clients(req,q,page)}
  @Get('admin/clients/:id') async client(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.client(req,id)}
  @Post('admin/clients/:id/notes') async addClientNote(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:ClientNoteInput) {return this.service.addClientNote(req,id,body)}
  @Patch('admin/users/:id/role') async changeRole(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:ChangeRole) {return this.service.changeRole(req,id,body)}
}


@Module({controllers:[UsersController],providers:[SessionGuard,UsersService]})
export class UsersModule {}
