import { Controller,Get,Module,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'

import { AuditService } from './audit.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class AuditController {
  constructor(private readonly service:AuditService) {}
  @Get('audit-logs') audits(@Req() req:SessionRequest) {return this.service.audits(req)}
}


@Module({controllers:[AuditController],providers:[SessionGuard,AuditService]})
export class AuditModule {}
