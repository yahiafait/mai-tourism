import { Body,Controller,Delete,Get,Module,Param,Patch,Query,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'
import { ChangeRequest } from '../requests/dto'

import { AdminRequestsService } from './admin-requests.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class AdminRequestsController {
  constructor(private readonly service:AdminRequestsService) {}
  @Get('admin/requests') async requests(@Req() req:SessionRequest,@Query('q') q='',@Query('status') status='',@Query('page') page='1',@Query('kind') kind='',@Query('service') service='',@Query('from') from='',@Query('to') to='',@Query('destinationId') destinationId='',@Query('priority') priority='',@Query('agentId') agentId='',@Query('export') exportFlag='') {return this.service.requests(req,q,status,page,kind,service,from,to,destinationId,priority,agentId,exportFlag)}
  @Get('admin/requests/:id/activity') async requestActivity(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.requestActivity(req,id)}
  @Patch('admin/requests/:id') async update(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:ChangeRequest) {return this.service.update(req,id,body)}
  @Delete('admin/requests/:id') async deleteRequest(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.deleteRequest(req,id)}
}


@Module({controllers:[AdminRequestsController],providers:[SessionGuard,AdminRequestsService]})
export class AdminRequestsModule {}
