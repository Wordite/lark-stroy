import { IsInt, IsOptional, IsString } from 'class-validator'

export class UpsertSettingsDto {
  // free-form key/value map for general site settings (logo, phone, address, ...)
  // sent as { key1: value1, key2: value2 }
  [key: string]: string | undefined
}

export class CreateSocialLinkDto {
  @IsString() name!: string
  @IsString() href!: string
  @IsOptional() @IsString() iconSvg?: string
  @IsOptional() @IsInt() order?: number
}

export class UpdateSocialLinkDto {
  @IsOptional() @IsString() name?: string
  @IsOptional() @IsString() href?: string
  @IsOptional() @IsString() iconSvg?: string
  @IsOptional() @IsInt() order?: number
}
