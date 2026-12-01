import { Body,Controller,Delete,Get,Module,Param,Patch,Post,Req,UseGuards } from '@nestjs/common'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'
import { DepartureInput,DestinationInput,PackageInput } from '../catalog/dto'

import { AdminCatalogService } from './admin-catalog.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class AdminCatalogController {
  constructor(private readonly service:AdminCatalogService) {}
  @Post('admin/destinations') createDestination(@Req() req:SessionRequest,@Body() body:DestinationInput) {return this.service.createDestination(req,body)}
  @Patch('admin/destinations/:id') updateDestination(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:DestinationInput) {return this.service.updateDestination(req,id,body)}
  @Patch('admin/destinations/:id/archive') archiveDestination(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.archiveDestination(req,id)}
  @Post('admin/packages') createPackage(@Req() req:SessionRequest,@Body() body:PackageInput) {return this.service.createPackage(req,body)}
  @Patch('admin/packages/:id') updatePackage(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:PackageInput) {return this.service.updatePackage(req,id,body)}
  @Get('admin/packages/:id/departures') listDepartures(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.listDepartures(req,id)}
  @Post('admin/packages/:id/departures') createDeparture(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:DepartureInput) {return this.service.createDeparture(req,id,body)}
  @Patch('admin/departures/:id') updateDeparture(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:DepartureInput) {return this.service.updateDeparture(req,id,body)}
  @Delete('admin/departures/:id') deleteDeparture(@Req() req:SessionRequest,@Param('id') id:string) {return this.service.deleteDeparture(req,id)}
}


@Module({controllers:[AdminCatalogController],providers:[SessionGuard,AdminCatalogService]})
export class AdminCatalogModule {}
