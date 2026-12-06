import { IsString, IsOptional, IsInt, Min, Max, IsArray } from 'class-validator'

export class CreateRoleDto {
  @IsString()
  name: string

  @IsOptional()
  @IsString()
  description?: string

  @IsInt()
  @Min(1)
  @Max(9)
  level: number

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[]
}
