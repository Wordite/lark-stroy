import { IsOptional, IsString, IsInt, Min, Max, IsIn, IsBoolean } from 'class-validator'
import { Type, Transform } from 'class-transformer'

export class QueryUsersDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  adminsOnly?: boolean = false

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20

  @IsOptional()
  @IsString()
  @IsIn(['createdAt', 'name', 'email', 'role'])
  sortBy?: string = 'createdAt'

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc'
}
