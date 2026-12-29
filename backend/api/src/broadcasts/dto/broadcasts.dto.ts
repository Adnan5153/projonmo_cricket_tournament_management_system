import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReplayStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, IsUrl, MaxLength, Min } from 'class-validator';

export class StartBroadcastDto {
  @ApiPropertyOptional({ example: 'PCL Final — Live Cam 1' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;
}

export class EndBroadcastDto {
  @ApiPropertyOptional({ description: 'Optional replay asset ID returned by media provider' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  replayProviderAssetId?: string;
}

export class AttachReplayDto {
  @ApiProperty()
  @IsString()
  @MaxLength(200)
  providerAssetId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  @MaxLength(500)
  playbackUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  durationSeconds?: number;

  @ApiPropertyOptional({ enum: ReplayStatus, default: ReplayStatus.PROCESSING })
  @IsOptional()
  @IsEnum(ReplayStatus)
  status?: ReplayStatus;
}
