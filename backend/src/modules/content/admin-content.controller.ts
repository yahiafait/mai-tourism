import { Body,Controller,Delete,Get,Module,Param,Patch,Post,Put,Req,UploadedFile,UseGuards,UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiBearerAuth } from '@nestjs/swagger'
import { SessionGuard,type SessionRequest } from '../../common/runtime'
import { ArticleInput,FaqInput,HomeContentInput,TestimonialInput,TranslationDraftInput,TranslationPublishInput } from '../content/dto'

import { AdminContentService } from './admin-content.service'

@ApiBearerAuth()
@UseGuards(SessionGuard)
@Controller()
export class AdminContentController {
  constructor(private readonly service:AdminContentService) {}
  @Get('admin/translations/:kind/:id/:locale') translation(@Req() req:SessionRequest,@Param('kind') kind:string,@Param('id') id:string,@Param('locale') locale:string){return this.service.translation(req,kind,id,locale)}
  @Put('admin/translations/:kind/:id/:locale') saveTranslation(@Req() req:SessionRequest,@Param('kind') kind:string,@Param('id') id:string,@Param('locale') locale:string,@Body() body:TranslationDraftInput){return this.service.saveTranslation(req,kind,id,locale,body.draft)}
  @Post('admin/translations/:kind/:id/:locale/publish') publishTranslation(@Req() req:SessionRequest,@Param('kind') kind:string,@Param('id') id:string,@Param('locale') locale:string,@Body() body:TranslationPublishInput){return this.service.publishTranslation(req,kind,id,locale,body.reviewed)}
  @Get('admin/content/home') async homeDraft(@Req() req:SessionRequest) {return this.service.homeDraft(req)}
  @Put('admin/content/home') async saveHomeDraft(@Req() req:SessionRequest,@Body() body:HomeContentInput) {return this.service.saveHomeDraft(req,body)}
  @Post('admin/content/home/publish') async publishHome(@Req() req:SessionRequest) {return this.service.publishHome(req)}
  @Get('admin/newsletter') subscribers(@Req() req:SessionRequest) {return this.service.subscribers(req)}
  @Get('admin/catalogue') async catalogue(@Req() req:SessionRequest) {return this.service.catalogue(req)}
  @Get('admin/media') mediaList(@Req() req:SessionRequest) {return this.service.mediaList(req)}
  @Post('media')
  @UseInterceptors(FileInterceptor('image',{limits:{fileSize:4*1024*1024,files:1,fields:0}}))
  upload(@Req() req:SessionRequest,@UploadedFile() file?:{buffer:Buffer;mimetype:string}) {return this.service.upload(req,file)}
  @Post('admin/faqs') createFaq(@Req() req:SessionRequest,@Body() body:FaqInput) {return this.service.createFaq(req,body)}
  @Patch('admin/faqs/:id') updateFaq(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:FaqInput) {return this.service.updateFaq(req,id,body)}
  @Post('admin/testimonials') createTestimonial(@Req() req:SessionRequest,@Body() body:TestimonialInput) {return this.service.createTestimonial(req,body)}
  @Patch('admin/testimonials/:id') updateTestimonial(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:TestimonialInput) {return this.service.updateTestimonial(req,id,body)}
  @Delete('admin/catalogue/:type/:id') deleteCatalogue(@Req() req:SessionRequest,@Param('type') type:string,@Param('id') id:string) {return this.service.deleteCatalogue(req,type,id)}
  @Post('admin/articles') createArticle(@Req() req:SessionRequest,@Body() body:ArticleInput) {return this.service.createArticle(req,body)}
  @Patch('admin/articles/:id') updateArticle(@Req() req:SessionRequest,@Param('id') id:string,@Body() body:ArticleInput) {return this.service.updateArticle(req,id,body)}
}


@Module({controllers:[AdminContentController],providers:[SessionGuard,AdminContentService]})
export class AdminContentModule {}
