import { Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator'

export class CharacteristicDto {
  @IsString() key!: string
  @IsString() value!: string
}

export class ProjectImageDto {
  @IsString() mediaId!: string
  @IsOptional() @IsInt() order?: number
  @IsOptional() @IsBoolean() isMain?: boolean
}

export class CreateProjectDto {
  @IsString() title!: string
  @IsOptional() @IsString() slug?: string
  @IsString() description!: string
  @IsOptional() @IsString() shortDescription?: string
  @IsString() activityId!: string
  @IsOptional() @IsNumber() area?: number
  @IsOptional() @IsString() city?: string
  @IsOptional() @IsString() address?: string
  @IsOptional() @IsNumber() latitude?: number
  @IsOptional() @IsNumber() longitude?: number
  @IsOptional() @IsDateString() completedAt?: string
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CharacteristicDto)
  characteristics?: CharacteristicDto[]
  @IsOptional() @IsBoolean() published?: boolean
  @IsOptional() @IsString() previousImageId?: string | null
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProjectImageDto)
  images?: ProjectImageDto[]
}

export class UpdateProjectDto {
  @IsOptional() @IsString() title?: string
  @IsOptional() @IsString() slug?: string
  @IsOptional() @IsString() description?: string
  @IsOptional() @IsString() shortDescription?: string
  @IsOptional() @IsString() activityId?: string
  @IsOptional() @IsNumber() area?: number
  @IsOptional() @IsString() city?: string
  @IsOptional() @IsString() address?: string
  @IsOptional() @IsNumber() latitude?: number
  @IsOptional() @IsNumber() longitude?: number
  @IsOptional() @IsDateString() completedAt?: string
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => CharacteristicDto)
  characteristics?: CharacteristicDto[]
  @IsOptional() @IsBoolean() published?: boolean
  @IsOptional() previousImageId?: string | null
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProjectImageDto)
  images?: ProjectImageDto[]
}

export class QueryProjectsDto {
  @IsOptional() @IsString() search?: string
  @IsOptional() @IsString() activitySlug?: string
  @IsOptional() @IsString() activityId?: string
  @IsOptional() @IsString() city?: string
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) year?: number
  @IsOptional() @Type(() => Number) areaMin?: number
  @IsOptional() @Type(() => Number) areaMax?: number
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number = 12
  @IsOptional() @IsString() sort?: 'completedAt' | 'createdAt' = 'completedAt'
  @IsOptional() @IsString() order?: 'asc' | 'desc' = 'desc'
}
