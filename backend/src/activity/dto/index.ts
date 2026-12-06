import { Type } from 'class-transformer'
import { IsArray, IsBoolean, IsInt, IsOptional, IsString, ValidateNested, IsIn } from 'class-validator'

export class WhatWeBuildPointDto {
  @IsOptional() @IsString() id?: string
  @IsString() text!: string
  @IsOptional() iconId?: string | null
  @IsOptional() @IsInt() order?: number
}

export class RealizationStepDto {
  @IsString() number!: string
  @IsString() title!: string
  @IsString() description!: string
}

export class ActivityManualProjectDto {
  @IsString() projectId!: string
  @IsOptional() @IsInt() order?: number
}

export class CreateActivityDto {
  @IsString() title!: string
  @IsOptional() @IsString() slug?: string
  @IsString() description!: string
  @IsOptional() @IsString() color?: string
  @IsOptional() @IsString() iconSvg?: string
  @IsOptional() @IsInt() iconWidth?: number
  @IsOptional() @IsInt() iconHeight?: number
  @IsOptional() @IsInt() order?: number
  @IsOptional() @IsBoolean() published?: boolean
}

export class UpdateActivityDto {
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() description?: string
  @IsOptional() @IsString() color?: string
  @IsOptional() iconSvg?: string | null
  @IsOptional() @IsInt() iconWidth?: number
  @IsOptional() @IsInt() iconHeight?: number
  @IsOptional() @IsInt() order?: number
  @IsOptional() @IsBoolean() published?: boolean
}

export class UpdateActivityContentDto {
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => WhatWeBuildPointDto)
  whatWeBuildPoints?: WhatWeBuildPointDto[]

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RealizationStepDto)
  realizationSteps?: RealizationStepDto[]

  @IsOptional() @IsIn(['manual', 'latest', 'latest_by_category']) sliderMode?: 'manual' | 'latest' | 'latest_by_category'
  @IsOptional() @IsInt() sliderLimit?: number

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ActivityManualProjectDto)
  sliderManualProjects?: ActivityManualProjectDto[]
}
