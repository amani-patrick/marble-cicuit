import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Post,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { DirectorShotId } from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';
import { RaceEntity } from '../race/race.entity';
import { CameraVoteService } from './camera-vote.service';
import { ChatService } from '../chat/chat.service';

@Controller()
export class EngagementController {
  constructor(
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly cameraVote: CameraVoteService,
    private readonly chat: ChatService,
  ) {}

  @Get('races/:id/camera-vote')
  async getCameraVote(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string,
  ) {
    const entity = await this.races.findOne({ where: { id } });
    if (!entity) {
      return { raceId: id, open: false, options: [] };
    }

    const open = this.isVoteOpen(entity.status);
    const state = await this.cameraVote.getState(id, userId || 'demo_user');
    return { ...state, open };
  }

  @Post('races/:id/camera-vote')
  async castCameraVote(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { shotId: DirectorShotId },
  ) {
    const entity = await this.races.findOne({ where: { id } });
    if (!entity) {
      throw new ForbiddenException('Race not found');
    }
    if (!this.isVoteOpen(entity.status)) {
      throw new ForbiddenException('Camera voting is closed for this race');
    }

    const state = await this.cameraVote.castVote(
      id,
      userId || 'demo_user',
      body.shotId,
    );
    return { ...state, open: true };
  }

  @Get('races/:id/chat')
  getChat(@Param('id') id: string) {
    return { messages: this.chat.getHistory(id) };
  }

  @Post('races/:id/chat')
  sendChat(
    @Param('id') id: string,
    @Headers('x-user-id') userId: string | undefined,
    @Body() body: { message: string },
  ) {
    return this.chat.sendMessage(id, userId || 'demo_user', body.message ?? '');
  }

  private isVoteOpen(status: RaceStatus): boolean {
    return (
      status === RaceStatus.BETTING_OPEN ||
      status === RaceStatus.BETTING_CLOSED ||
      status === RaceStatus.SIMULATING
    );
  }
}
