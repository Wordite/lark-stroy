import { Type } from 'class-transformer'
import { IsEmail, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator'

export enum LeadStatus {
  new = 'new',
  in_progress = 'in_progress',
  done = 'done',
  archived = 'archived',
}

export class CreateLeadDto {
  @IsString() @MaxLength(120) name!: string
  @IsString() @MaxLength(40) phone!: string
  @IsOptional() @IsEmail() email?: string
  @IsOptional() @IsString() @MaxLength(2000) message?: string
  @IsOptional() @IsString() @MaxLength(80) source?: string
}

export class UpdateLeadDto {
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus
  @IsOptional() @IsString() assignedToId?: string | null
  @IsOptional() @IsString() note?: string
}

export class QueryLeadsDto {
  @IsOptional() @IsEnum(LeadStatus) status?: LeadStatus
  @IsOptional() @IsString() assignedToId?: string
  @IsOptional() @IsString() phone?: string
  @IsOptional() @IsString() blacklisted?: string
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number = 20
}

export class CreateLeadNoteDto {
  @IsString() @MaxLength(2000) body!: string
}

export class CreateBlacklistDto {
  @IsString() @MaxLength(40) phone!: string
  @IsOptional() @IsString() @MaxLength(500) reason?: string
}

export class NotificationSettingsDto {
  enabled!: boolean
  mode!: 'all-admins' | 'roles' | 'users'
  roleIds!: string[]
  userIds!: string[]
}
