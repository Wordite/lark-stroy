import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator'

export class CreateServiceDto {
  @IsString() activityId!: string
  @IsString() title!: string
  @IsOptional() @IsString() slug?: string
  @IsString() description!: string
  @IsOptional() @IsString() imageId?: string
  @IsOptional() @IsInt() order?: number
  @IsOptional() @IsBoolean() published?: boolean
}

export class UpdateServiceDto {
  @IsOptional() @IsString() activityId?: string
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() description?: string
  @IsOptional() @IsString() imageId?: string | null
  @IsOptional() @IsInt() order?: number
  @IsOptional() @IsBoolean() published?: boolean
}
