import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger'
import { ArrayMaxSize,IsArray,IsBoolean,IsDateString,IsInt,IsOptional,IsString,IsUUID,Length,Matches,Max,Min } from 'class-validator'

export class DestinationInput {
  @ApiProperty() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @Length(2,80) slug!: string
  @ApiProperty() @IsString() @Length(2,120) title!: string
  @ApiProperty() @IsString() @Length(2,100) country!: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,100) region?: string
  @ApiProperty() @IsString() @Length(2,4000) description!: string
  @ApiProperty() @Matches(/^(https:\/\/[^\s]+|\/images\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i) image!: string
  @ApiPropertyOptional({type:[String]}) @IsOptional() @IsArray() @ArrayMaxSize(8) @Matches(/^(https:\/\/[^\s]+|\/images\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i,{each:true}) gallery?: string[]
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) highlights?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) practicalInfo?: string
  @ApiProperty() @IsBoolean() published!: boolean
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,120) seoTitle?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,300) seoDescription?: string
}
export class DepartureInput {
  @ApiProperty() @IsDateString() date!: string
  @ApiProperty() @IsInt() @Min(1) @Max(100000) capacity!: number
  @ApiProperty() @IsBoolean() published!: boolean
}
export class PackageInput {
  @ApiProperty() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @Length(2,80) slug!: string
  @ApiProperty() @IsString() @Length(2,120) title!: string
  @ApiProperty() @IsString() @Length(2,8000) description!: string
  @ApiProperty() @Matches(/^(https:\/\/[^\s]+|\/images\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i) image!: string
  @ApiPropertyOptional({type:[String]}) @IsOptional() @IsArray() @ArrayMaxSize(8) @Matches(/^(https:\/\/[^\s]+|\/images\/(?:[a-z0-9.-]+\/)*[a-z0-9.-]+|\/api\/v1\/media\/[a-f0-9-]{36})$/i,{each:true}) gallery?: string[]
  @ApiProperty() @IsString() @Length(2,80) service!: string
  @ApiProperty() @IsInt() @Min(0) @Max(10000000) price!: number
  @ApiProperty() @IsInt() @Min(1) days!: number
  @ApiProperty() @IsInt() @Min(1) @Max(100000) capacity!: number
  @ApiPropertyOptional() @IsOptional() @IsDateString() departure?: string
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(95) discount?: number
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) hotel?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) conditions?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) inclusions?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) exclusions?: string
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,12000) itinerary?: string
  @ApiProperty() @IsBoolean() featured!: boolean
  @ApiProperty() @IsBoolean() published!: boolean
  @ApiProperty() @IsUUID() destinationId!: string
}
