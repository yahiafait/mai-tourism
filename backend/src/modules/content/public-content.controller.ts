import { Body,Controller,Get,Headers,Module,Param,Post,Query,Res } from '@nestjs/common'
import type { Response } from 'express'
import { Token } from '../auth/dto'
import { NewsletterSignup } from '../content/dto'

import { PublicContentService } from './public-content.service'
import {requestedLocale} from './translations'

@Controller()
export class PublicContentController {
  constructor(private readonly service:PublicContentService) {}
  @Get('content/home') async homeContent(@Headers('accept-language') language?:string) {return this.service.homeContent(requestedLocale(language))}
  @Get('faq') faq(@Query('service') service?:string,@Headers('accept-language') language?:string) {return this.service.faq(service,requestedLocale(language))}
  @Get('testimonials') testimonials(@Headers('accept-language') language?:string) {return this.service.testimonials(requestedLocale(language))}
  @Get('media/:id') async media(@Param('id') id:string,@Res() res:Response) {return this.service.media(id,res)}
  @Get('health') async health() {return this.service.health()}
  @Get('sitemap.xml') async sitemap(@Res() res:Response) {return this.service.sitemap(res)}
  @Get('articles') articles(@Headers('accept-language') language?:string) {return this.service.articles(requestedLocale(language))}
  @Get('articles/:slug') async article(@Param('slug') slug:string,@Headers('accept-language') language?:string) {return this.service.article(slug,requestedLocale(language))}
  @Post('newsletter') async newsletter(@Body() body:NewsletterSignup) {return this.service.newsletter(body)}
  @Post('newsletter/confirm') async confirmNewsletter(@Body() body:Token) {return this.service.confirmNewsletter(body)}
  @Post('newsletter/unsubscribe') async unsubscribe(@Body() body:Token) {return this.service.unsubscribe(body)}
}


@Module({controllers:[PublicContentController],providers:[PublicContentService]})
export class PublicContentModule {}
