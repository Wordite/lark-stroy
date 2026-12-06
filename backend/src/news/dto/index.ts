import { Type } from 'class-transformer'
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator'

export class CreateNewsDto {
  @IsString() title!: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() excerpt?: string
  @IsString() content!: string
  @IsOptional() @IsString() imageId?: string
  @IsOptional() @IsBoolean() published?: boolean
}

export class UpdateNewsDto {
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() excerpt?: string
  @IsOptional() @IsString() content?: string
  @IsOptional() @IsString() imageId?: string | null
  @IsOptional() @IsBoolean() published?: boolean
}

export class QueryNewsDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number = 12
}
