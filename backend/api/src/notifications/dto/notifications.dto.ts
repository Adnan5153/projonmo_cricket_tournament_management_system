import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LanguageCode } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class SubscribeDeviceDto {
  @ApiProperty({ description: 'Push device token (account-free spectator device)' })
  @IsString()
  @MinLength(16)
  @MaxLength(512)
  deviceToken!: string;

  @ApiProperty({ example: 'match:11111111-1111-1111-1111-111111111111' })
  @IsString()
  @Matches(/^(match|tournament):[0-9a-f-]{36}$/i, {
    message: 'topic must be match:<uuid> or tournament:<uuid>',
  })
  topic!: string;

  @ApiPropertyOptional({ enum: LanguageCode, default: LanguageCode.EN })
  @IsOptional()
  @IsEnum(LanguageCode)
  language?: LanguageCode;

  @ApiPropertyOptional({ default: 'android' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  platform?: string;
}

export class UnsubscribeDeviceDto {
  @ApiProperty()
  @IsString()
  @MinLength(16)
  @MaxLength(512)
  deviceToken!: string;

  @ApiProperty({ example: 'match:11111111-1111-1111-1111-111111111111' })
  @IsString()
  @Matches(/^(match|tournament):[0-9a-f-]{36}$/i)
  topic!: string;
}

export class DispatchAnnouncementDto {
  @ApiProperty()
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  dedupeKey!: string;

  @ApiProperty({ example: 'Match Delayed' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @ApiProperty({ example: 'Play resumes at 4:30 PM local time.' })
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  body!: string;
}
