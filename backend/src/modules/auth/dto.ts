import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger'
import { IsEmail,IsOptional,IsString,Length,Matches } from 'class-validator'

export class Email {
  @ApiProperty() @IsEmail() @Length(3,254) email!: string
}
export class Credentials extends Email {
  @ApiProperty() @IsString() @Length(1,64) password!: string
}
export class Register extends Email {
  @ApiProperty() @IsString() @Length(2,100) name!: string
  @ApiPropertyOptional() @IsOptional() @Matches(/^(?:[+0-9 ().-]{7,30})?$/) phone?: string
  @ApiProperty() @IsString() @Length(12,64) password!: string
}
export class Token {
  @ApiProperty() @Matches(/^[a-f0-9]{64}$/) token!: string
}
export class Reset extends Token {
  @ApiProperty() @IsString() @Length(12,64) password!: string
}
