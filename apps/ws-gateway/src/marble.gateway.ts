import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ClientEvents, WS_NAMESPACE } from '@marble-circuit/shared-events';

const RACE_SERVICE_URL = process.env.RACE_SERVICE_URL || 'http://localhost:4110';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3100',
    credentials: true,
  },
  namespace: WS_NAMESPACE,
})
export class MarbleGateway implements OnGatewayInit {
  private readonly logger = new Logger(MarbleGateway.name);

  @WebSocketServer()
  server!: Server;

  afterInit() {
    this.logger.log(`Socket.io namespace /${WS_NAMESPACE} ready`);
  }

  emitEvent(event: string, payload: unknown) {
    this.server.emit(event, payload);
  }

  @SubscribeMessage(ClientEvents.CHAT_SEND)
  async handleChatSend(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    body: { raceId?: string; message?: string; userId?: string },
  ) {
    const raceId = body?.raceId;
    const message = body?.message?.trim();
    if (!raceId || !message) {
      return { ok: false, error: 'raceId and message required' };
    }

    const userId =
      (client.handshake.auth?.userId as string | undefined) ??
      body.userId ??
      'demo_user';

    try {
      const res = await fetch(`${RACE_SERVICE_URL}/races/${raceId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({ message }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { ok: false, error: text || res.statusText };
      }
      const chatMessage = await res.json();
      return { ok: true, message: chatMessage };
    } catch (err) {
      this.logger.warn('Chat forward failed', err instanceof Error ? err.message : err);
      return { ok: false, error: 'Chat service unavailable' };
    }
  }
}
