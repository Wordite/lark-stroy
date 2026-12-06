import { Type } from 'class-transformer'
import { IsArray, IsEnum, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator'

export enum HomeBlockMode {
  manual = 'manual',
  latest = 'latest',
  latest_by_category = 'latest_by_category',
}

export class HomeBlockManualProjectDto {
  @IsString() projectId!: string
  @IsOptional() @IsInt() order?: number
}

export class UpdateHomeBlockDto {
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() subtitle?: string
  @IsOptional() @IsEnum(HomeBlockMode) mode?: HomeBlockMode
  @IsOptional() activityId?: string | null
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) limit?: number
  @IsOptional() newsId?: string | null
  @IsOptional() config?: Record<string, unknown>
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => HomeBlockManualProjectDto)
  manualProjects?: HomeBlockManualProjectDto[]
}
