import { Body,Controller,Module,Post,Req } from '@nestjs/common'
import type { Request } from 'express'
import { Submission } from '../requests/dto'

import { PublicRequestsService } from './public-requests.service'
import {FlightsModule} from '../flights/flights.controller'

@Controller()
export class PublicRequestsController {
  constructor(private readonly service:PublicRequestsService) {}
  @Post('requests') async submit(@Req() req:Request,@Body() body:Submission) {return this.service.submit(req,body)}
}


@Module({imports:[FlightsModule],controllers:[PublicRequestsController],providers:[PublicRequestsService]})
export class PublicRequestsModule {}
