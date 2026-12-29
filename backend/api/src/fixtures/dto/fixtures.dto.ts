import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TossDecision } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateFixtureDto {
  @ApiProperty()
  @IsUUID()
  stageId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @ApiProperty()
  @IsUUID()
  teamAId!: string;

  @ApiProperty()
  @IsUUID()
  teamBId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  matchNumber?: number;

  @ApiProperty({ example: 'Sher-e-Bangla National Cricket Stadium' })
  @IsString()
  @MaxLength(200)
  venue!: string;

  @ApiProperty({ example: '2026-12-30T10:00:00.000Z' })
  @IsDateString()
  scheduledAt!: string;

  @ApiProperty({ example: 20 })
  @IsInt()
  @Min(1)
  @Max(100)
  oversPerInnings!: number;

  @ApiPropertyOptional({ default: 2 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  inningsCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  powerplayOvers?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  maxOversPerBowler?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  rulesJson?: Record<string, unknown>;
}

export class UpdateFixtureDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  venue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  oversPerInnings?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  powerplayOvers?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  maxOversPerBowler?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  rulesJson?: Record<string, unknown>;
}

export class PlayingXiItemDto {
  @ApiProperty()
  @IsUUID()
  playerId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(15)
  battingOrder?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isCaptain?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isKeeper?: boolean;
}

export class SetPlayingXiDto {
  @ApiProperty()
  @IsUUID()
  teamId!: string;

  @ApiProperty({ type: [PlayingXiItemDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => PlayingXiItemDto)
  players!: PlayingXiItemDto[];
}

export class RecordTossDto {
  @ApiProperty()
  @IsUUID()
  winnerTeamId!: string;

  @ApiProperty({ enum: TossDecision })
  @IsEnum(TossDecision)
  decision!: TossDecision;
}

export class StartMatchDto {
  @ApiProperty()
  @IsUUID()
  openingBatter1Id!: string;

  @ApiProperty()
  @IsUUID()
  openingBatter2Id!: string;

  @ApiProperty()
  @IsUUID()
  openingBowlerId!: string;
}
