import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CommentarySource,
  DismissalType,
  ExtraType,
  LanguageCode,
  MatchResultType,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class WicketInputDto {
  @ApiProperty({ enum: DismissalType })
  @IsEnum(DismissalType)
  dismissalType!: DismissalType;

  @ApiProperty()
  @IsUUID()
  dismissedBatterId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fielderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  incomingBatterId?: string;
}

export class RecordDeliveryDto {
  @ApiProperty({ description: 'Client-generated unique key preventing duplicate submission' })
  @IsString()
  @MinLength(6)
  @MaxLength(120)
  idempotencyKey!: string;

  @ApiProperty()
  @IsUUID()
  strikerId!: string;

  @ApiProperty()
  @IsUUID()
  nonStrikerId!: string;

  @ApiProperty()
  @IsUUID()
  bowlerId!: string;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(0)
  @Max(12)
  runsOffBat!: number;

  @ApiPropertyOptional({ enum: ExtraType })
  @IsOptional()
  @IsEnum(ExtraType)
  extraType?: ExtraType;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(0)
  @Max(12)
  extraRuns!: number;

  @ApiPropertyOptional({ type: WicketInputDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WicketInputDto)
  wicket?: WicketInputDto;
}

export class CorrectDeliveryDto {
  @ApiProperty({ description: 'Mandatory audit reason for correcting this delivery' })
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  runsOffBat?: number;

  @ApiPropertyOptional({ enum: ExtraType, nullable: true })
  @IsOptional()
  @IsEnum(ExtraType)
  extraType?: ExtraType | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  extraRuns?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVoided?: boolean;
}

export class ManualScoreAdjustmentDto {
  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(-100)
  @Max(100)
  runsDelta!: number;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(-10)
  @Max(10)
  wicketsDelta!: number;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(-60)
  @Max(60)
  legalBallsDelta!: number;

  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class StartNextInningsDto {
  @ApiProperty()
  @IsUUID()
  openingBatter1Id!: string;

  @ApiProperty()
  @IsUUID()
  openingBatter2Id!: string;

  @ApiProperty()
  @IsUUID()
  openingBowlerId!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isSuperOver?: boolean;
}

export class FinalizeMatchDto {
  @ApiProperty({ enum: MatchResultType })
  @IsEnum(MatchResultType)
  resultType!: MatchResultType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  winnerTeamId?: string;

  @ApiPropertyOptional({ example: 'Won by 18 runs' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  marginText?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  playerOfTheMatchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  resolutionNote?: string;
}

export class CreateCommentaryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  inningsId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  deliveryId?: string;

  @ApiProperty({ enum: LanguageCode, default: LanguageCode.EN })
  @IsEnum(LanguageCode)
  language!: LanguageCode;

  @ApiProperty({ enum: CommentarySource, default: CommentarySource.MANUAL_TEXT })
  @IsEnum(CommentarySource)
  source!: CommentarySource;

  @ApiProperty({ example: 'Massive six over long-on!' })
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  body!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}
