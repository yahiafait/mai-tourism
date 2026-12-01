import {Kind,PaymentMethod,PaymentStatus,Prisma,Priority,Role,Status} from '@prisma/client'
import {ArrayMaxSize,IsArray,IsBoolean,IsDateString,IsEmail,IsEnum,IsInt,IsObject,IsOptional,IsString,IsUUID,Length,Matches,Max,Min} from 'class-validator'

export class PaymentInput {
  @IsUUID() requestId!: string
  @IsInt() @Min(1) @Max(100000000) amount!: number
  @IsEnum(PaymentMethod) method!: PaymentMethod
  @IsEnum(PaymentStatus) status!: PaymentStatus
}
export class PaymentUpdate {
  @IsEnum(PaymentStatus) status!: PaymentStatus
}
