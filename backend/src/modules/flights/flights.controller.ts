import {Body,Controller,Get,Module,Param,Post,Req,UseGuards} from '@nestjs/common'
import {ArrayMaxSize,IsArray,IsBoolean,IsIn,IsInt,IsOptional,IsString,Matches,Max,Min} from 'class-validator'
import {FlightsService} from './flights.service'
import {SessionGuard,admin,type SessionRequest} from '../../common/runtime'
import type {Request} from 'express'

class FlightSearchDto {
  @Matches(/^[A-Z]{3}$/) origin!:string
  @Matches(/^[A-Z]{3}$/) destination!:string
  @Matches(/^\d{4}-\d{2}-\d{2}$/) departureDate!:string
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) returnDate?:string
  @IsInt() @Min(1) @Max(9) adults!:number
  @IsArray() @ArrayMaxSize(8) @IsInt({each:true}) @Min(2,{each:true}) @Max(17,{each:true}) childAges!:number[]
  @IsArray() @ArrayMaxSize(8) @IsInt({each:true}) @Min(0,{each:true}) @Max(1,{each:true}) infantAges!:number[]
  @IsIn(['economy','premium_economy','business','first']) cabin!:'economy'|'premium_economy'|'business'|'first'
  @IsBoolean() directOnly!:boolean
}

@Controller('flights')
export class FlightsController {
  constructor(private readonly flights:FlightsService){}
  @Get('status') status(){return this.flights.status()}
  @Post('search') search(@Body() criteria:FlightSearchDto,@Req() request:Request){return this.flights.search(criteria,request.ip||request.socket.remoteAddress||'unknown')}
  @Get('offers/:id') offer(@Param('id') id:string){return this.flights.offer(id)}
}

@Controller('admin/flights')
@UseGuards(SessionGuard)
export class AdminFlightsController {
  constructor(private readonly flights:FlightsService){}
  @Get('overview') overview(@Req() request:SessionRequest){admin(request);return this.flights.overview()}
}

@Module({controllers:[FlightsController,AdminFlightsController],providers:[FlightsService,SessionGuard],exports:[FlightsService]})
export class FlightsModule {}
