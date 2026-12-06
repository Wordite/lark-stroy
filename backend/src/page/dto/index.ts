import { Type } from 'class-transformer'
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator'

export class CreatePageDto {
  @IsString() title!: string
  @IsOptional() @IsString() slug?: string
  @IsString() content!: string
  @IsOptional() @IsBoolean() published?: boolean
  @IsOptional() @Type(() => Number) @IsInt() order?: number
}

export class UpdatePageDto {
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() content?: string
  @IsOptional() @IsBoolean() published?: boolean
  @IsOptional() @Type(() => Number) @IsInt() order?: number
}
