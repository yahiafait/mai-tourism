import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger'
import { Kind,Priority,Prisma,Status } from '@prisma/client'
import { IsBoolean,IsEnum,IsObject,IsOptional,IsString,IsUUID,Length,Matches } from 'class-validator'
import { Email } from '../auth/dto'

export class Submission extends Email {
  @ApiProperty({enum:Kind}) @IsEnum(Kind) kind!: Kind
  @ApiProperty() @IsString() @Length(2,100) name!: string
  @ApiProperty() @Matches(/^[+0-9 ().-]{7,30}$/) phone!: string
  @ApiProperty() @IsString() @Length(2,80) service!: string
  @ApiProperty() @IsString() @Length(5,4000) message!: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() destinationId?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() packageId?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() departureId?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() cruiseId?: string
  @ApiPropertyOptional({type:'object',additionalProperties:true}) @IsOptional() @IsObject() details?: Prisma.InputJsonObject
  @ApiPropertyOptional() @IsOptional() @IsBoolean() consent?: boolean
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string
}
export class ChangeRequest {
  @ApiPropertyOptional({enum:Status}) @IsOptional() @IsEnum(Status) status?: Status
  @ApiPropertyOptional({enum:Priority}) @IsOptional() @IsEnum(Priority) priority?: Priority
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(0,4000) notes?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() agentId?: string
  @ApiPropertyOptional() @IsOptional() @IsUUID() sourceQuoteId?: string
}
