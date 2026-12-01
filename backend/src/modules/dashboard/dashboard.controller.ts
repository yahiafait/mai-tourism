import { Controller,Get,Module,Query,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'

import { DashboardService } from './dashboard.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class DashboardController {
  constructor(private readonly service:DashboardService) {}
  @Get('dashboard/overview') async overview(@Req() req:SessionRequest,@Query('from') from?:string,@Query('to') to?:string) {return this.service.overview(req,from,to)}
}


@Module({controllers:[DashboardController],providers:[SessionGuard,DashboardService]})
export class DashboardModule {}
