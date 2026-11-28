import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import {
  GAME_MODES,
  GameModeId,
  MISSION_IDS,
  MissionId,
} from '@/shared/constants/game.constants';

export class MissionStartDto {
  @ApiProperty({ enum: MISSION_IDS, example: 'm01' })
  @IsIn(MISSION_IDS)
  missionId: MissionId;

  @ApiPropertyOptional({ enum: GAME_MODES, default: 'story' })
  @IsOptional()
  @IsIn(GAME_MODES)
  mode?: GameModeId;
}
