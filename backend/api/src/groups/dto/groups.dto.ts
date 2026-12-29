import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StageType } from '@prisma/client';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateStageDto {
  @ApiProperty({ example: 'Quarter Finals' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ enum: StageType })
  @IsEnum(StageType)
  stageType!: StageType;

  @ApiProperty({ example: 2 })
  @IsInt()
  @Min(1)
  displayOrder!: number;
}

export class CreateGroupDto {
  @ApiProperty()
  @IsUUID()
  stageId!: string;

  @ApiProperty({ example: 'Group A' })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}

export class SetGroupTeamsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  teamIds!: string[];
}

export class ManualQualificationDto {
  @ApiProperty()
  @IsUUID()
  targetStageId!: string;

  @ApiProperty({ type: [String], description: 'Manually selected qualifying team IDs' })
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  teamIds!: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(400)
  notes?: string;
}
