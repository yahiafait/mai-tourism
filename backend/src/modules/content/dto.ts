import {ApiProperty} from '@nestjs/swagger'
import { IsBoolean,IsEmail,IsObject,IsString,Length,Matches } from 'class-validator'
import { Email } from '../auth/dto'

export class NewsletterSignup extends Email {
  @ApiProperty() @IsBoolean() consent!: boolean
}
export class HomeContentInput {
  @ApiProperty() @IsString() @Length(5,120) heroTitle!: string
  @ApiProperty() @IsString() @Length(10,300) heroSubtitle!: string
  @ApiProperty() @Matches(/^(\/images\/[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i) heroImage!: string
  @ApiProperty() @IsString() @Length(5,120) destinationsTitle!: string
  @ApiProperty() @IsString() @Length(5,120) servicesTitle!: string
  @ApiProperty() @IsString() @Length(5,120) offersTitle!: string
  @ApiProperty() @IsString() @Length(5,120) newsletterTitle!: string
  @ApiProperty() @IsString() @Length(5,200) contactAddress!: string
  @ApiProperty() @IsEmail() contactEmail!: string
}
export class TestimonialInput {
  @ApiProperty() @IsString() @Length(2,120) title!: string
  @ApiProperty() @IsString() @Length(2,4000) description!: string
  @ApiProperty() @IsBoolean() published!: boolean
}
export class FaqInput extends TestimonialInput {
  @ApiProperty() @IsString() @Length(2,80) service!: string
}
export class ArticleInput {
  @ApiProperty() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @Length(2,80) slug!: string
  @ApiProperty() @IsString() @Length(2,120) title!: string
  @ApiProperty() @IsString() @Length(2,500) description!: string
  @ApiProperty() @IsString() @Length(2,20000) body!: string
  @ApiProperty() @Matches(/^(https:\/\/[^\s]+|\/images\/[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i) image!: string
  @ApiProperty() @IsBoolean() published!: boolean
}
export class TranslationDraftInput {
  @ApiProperty() @IsObject() draft!:Record<string,string>
}
export class TranslationPublishInput {
  @ApiProperty() @IsBoolean() reviewed!:boolean
}
