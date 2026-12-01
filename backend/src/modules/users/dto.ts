import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger'
import { Role } from '@prisma/client'
import { IsEnum,IsOptional,IsString,Length,Matches } from 'class-validator'

export class ClientNoteInput {
  @ApiProperty() @IsString() @Length(2,2000) text!: string
}
export class ChangeRole {
  @ApiProperty({enum:Role}) @IsEnum(Role) role!: Role
}
export class ProfileInput {
  @ApiProperty() @IsString() @Length(2,100) name!: string
  @ApiPropertyOptional() @IsOptional() @Matches(/^(?:[+0-9 ().-]{7,30})?$/) phone?: string
}
