import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import type { ChatMessage } from '@marble-circuit/shared-types';
import { RaceStatus } from '@marble-circuit/shared-types';
import { RaceEntity } from '../race/race.entity';
import { EventsPublisher } from '../race/events.publisher';

const MAX_MESSAGE_LEN = 200;
const MAX_HISTORY = 50;

@Injectable()
export class ChatService {
  private readonly history = new Map<string, ChatMessage[]>();

  constructor(
    @InjectRepository(RaceEntity)
    private readonly races: Repository<RaceEntity>,
    private readonly events: EventsPublisher,
  ) {}

  getHistory(raceId: string): ChatMessage[] {
    return this.history.get(raceId) ?? [];
  }

  async sendMessage(
    raceId: string,
    userId: string,
    rawMessage: string,
  ): Promise<ChatMessage> {
    const entity = await this.races.findOne({ where: { id: raceId } });
    if (!entity) {
      throw new NotFoundException('Race not found');
    }
    if (entity.status !== RaceStatus.BETTING_OPEN) {
      throw new ForbiddenException('Chat is only open while betting is open');
    }

    const message = rawMessage.trim().slice(0, MAX_MESSAGE_LEN);
    if (!message) {
      throw new BadRequestException('Message cannot be empty');
    }

    const chatMessage: ChatMessage = {
      id: `chat_${randomBytes(4).toString('hex')}`,
      raceId,
      userId,
      displayName: this.displayName(userId),
      message,
      sentAt: new Date().toISOString(),
    };

    const list = this.history.get(raceId) ?? [];
    list.push(chatMessage);
    if (list.length > MAX_HISTORY) {
      list.splice(0, list.length - MAX_HISTORY);
    }
    this.history.set(raceId, list);

    await this.events.publishChatMessage(chatMessage);
    return chatMessage;
  }

  isChatEnabled(status: RaceStatus): boolean {
    return status === RaceStatus.BETTING_OPEN;
  }

  private displayName(userId: string): string {
    const suffix = userId.slice(-4).toUpperCase();
    return `Fan-${suffix}`;
  }
}
