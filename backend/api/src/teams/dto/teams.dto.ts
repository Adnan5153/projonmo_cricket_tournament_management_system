import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PlayerRole } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTeamDto {
  @ApiProperty({ example: 'Dhaka Challengers' })
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;

  @ApiProperty({ example: 'DHK' })
  @IsString()
  @MinLength(2)
  @MaxLength(12)
  shortName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '#16C784' })
  @IsOptional()
  @IsString()
  @MaxLength(16)
  accentColor?: string;
}

export class UpdateTeamDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(12)
  shortName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(16)
  accentColor?: string;
}

export class CreatePlayerDto {
  @ApiProperty({ example: 'Rakibul Hasan' })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  fullName!: string;

  @ApiPropertyOptional({ example: 'রাকিবুল হাসান' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  fullNameBn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string;

  @ApiPropertyOptional({ example: 'Right-hand bat' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  battingStyle?: string;

  @ApiPropertyOptional({ example: 'Right-arm medium' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  bowlingStyle?: string;

  @ApiProperty({ enum: PlayerRole })
  @IsEnum(PlayerRole)
  playingRole!: PlayerRole;
}

export class UpdatePlayerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  fullName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  fullNameBn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  photoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  battingStyle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  bowlingStyle?: string;

  @ApiPropertyOptional({ enum: PlayerRole })
  @IsOptional()
  @IsEnum(PlayerRole)
  playingRole?: PlayerRole;
}

export class AddRosterMemberDto {
  @ApiProperty()
  @IsUUID()
  playerId!: string;

  @ApiPropertyOptional({ example: 18 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999)
  jerseyNumber?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isCaptain?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isKeeper?: boolean;
}

export class UploadPlayerPhotoDto {
  @ApiProperty({ enum: ['image/png', 'image/jpeg'] })
  @IsIn(['image/png', 'image/jpeg'])
  mimeType!: 'image/png' | 'image/jpeg';

  @ApiProperty({ description: 'Base64-encoded PNG or JPEG profile picture (max 5 MB)' })
  @IsString()
  @MinLength(16)
  dataBase64!: string;
}
