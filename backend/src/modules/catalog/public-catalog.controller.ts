import { Controller,Get,Headers,Module,Param,Query } from '@nestjs/common'

import { PublicCatalogService } from './public-catalog.service'
import {requestedLocale} from '../content/translations'

@Controller()
export class PublicCatalogController {
  constructor(private readonly service:PublicCatalogService) {}
  @Get('destinations') destinations(@Query('q') q = '',@Headers('accept-language') language?:string) {return this.service.destinations(q,requestedLocale(language))}
  @Get('destinations/search') async destinationSearch(@Query('q') q='',@Query('country') country='',@Query('region') region='',@Query('minPrice') minPrice='',@Query('maxPrice') maxPrice='',@Query('minDays') minDays='',@Query('maxDays') maxDays='',@Query('sort') sort='title',@Query('page') page='1',@Headers('accept-language') language?:string) {return this.service.destinationSearch(q,country,region,minPrice,maxPrice,minDays,maxDays,sort,page,requestedLocale(language))}
  @Get('destinations/filters') async destinationFilters() {return this.service.destinationFilters()}
  @Get('destinations/:slug') async destination(@Param('slug') slug:string,@Headers('accept-language') language?:string) {return this.service.destination(slug,requestedLocale(language))}
  @Get('packages') async packages(@Query('q') q = '',@Query('service') service?:string,@Query('budget') budget?:string,@Query('depart') depart?:string,@Query('voyageurs') voyageurs?:string,@Headers('accept-language') language?:string) {return this.service.packages(q,service,budget,depart,voyageurs,requestedLocale(language))}
  @Get('packages/:slug') async pack(@Param('slug') slug:string,@Headers('accept-language') language?:string) {return this.service.pack(slug,requestedLocale(language))}
}


@Module({controllers:[PublicCatalogController],providers:[PublicCatalogService]})
export class PublicCatalogModule {}
