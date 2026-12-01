import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger'
import {ArrayMaxSize,IsArray,IsBoolean,IsInt,IsOptional,IsString,Length,Matches,Max,Min} from 'class-validator'

const imagePattern=/^(https:\/\/[^\s]+|\/images\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i

export class CruiseOfferInput {
  @ApiProperty() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @Length(2,80) slug!:string
  @ApiProperty() @IsString() @Length(2,120) title!:string
  @ApiProperty() @IsString() @Length(20,8000) description!:string
  @ApiProperty() @Matches(imagePattern) image!:string
  @ApiPropertyOptional({type:[String]}) @IsArray() @ArrayMaxSize(8) @Matches(imagePattern,{each:true}) gallery!:string[]
  @ApiProperty() @IsString() @Length(2,120) destination!:string
  @ApiProperty() @IsString() @Length(2,120) departurePort!:string
  @ApiPropertyOptional() @IsString() @Length(0,120) arrivalPort!:string
  @ApiProperty() @IsString() @Length(2,120) company!:string
  @ApiPropertyOptional() @IsString() @Length(0,120) ship!:string
  @ApiProperty() @IsInt() @Min(1) @Max(120) durationDays!:number
  @ApiPropertyOptional({type:[String]}) @IsArray() @ArrayMaxSize(60) @IsString({each:true}) departureDates!:string[]
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(1000) maxTravelers?:number|null
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(10000000) price?:number|null
  @ApiPropertyOptional() @IsString() @Length(0,200) promotionText!:string
  @ApiPropertyOptional({type:[String]}) @IsArray() @ArrayMaxSize(40) @IsString({each:true}) itinerary!:string[]
  @ApiPropertyOptional({type:[String]}) @IsArray() @ArrayMaxSize(8) @IsString({each:true}) cabinTypes!:string[]
  @ApiPropertyOptional() @IsString() @Length(0,4000) inclusions!:string
  @ApiPropertyOptional() @IsString() @Length(0,4000) exclusions!:string
  @ApiPropertyOptional() @IsString() @Length(0,4000) conditions!:string
  @ApiProperty() @IsBoolean() featured!:boolean
  @ApiProperty() @IsBoolean() published!:boolean
}
