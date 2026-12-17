import type { Response } from 'express';
import crypto from 'node:crypto';
import type { Role } from '../middleware/auth';

interface SseClient {
  id: string;
  tenantId: string;
  userId: string;
  role: Role;
  res: Response;
}

class SseBroker {
  private clients = new Map<string, SseClient>();
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.heartbeatInterval = setInterval(() => {
      for (const client of this.clients.values()) {
        try {
          client.res.write(': ping\n\n');
        } catch {
          this.clients.delete(client.id);
        }
      }
    }, 20_000);
    if (this.heartbeatInterval.unref) {
      this.heartbeatInterval.unref();
    }
  }

  subscribe(
    tenantId: string,
    userId: string,
    role: Role,
    res: Response
  ): string {
    const id = crypto.randomUUID();
    this.clients.set(id, { id, tenantId, userId, role, res });
    res.write(`event: connected\ndata: ${JSON.stringify({ clientId: id })}\n\n`);
    return id;
  }

  unsubscribe(clientId: string): void {
    this.clients.delete(clientId);
  }

  /**
   * Broadcasts a ticket or comment event strictly within the owning tenant.
   * Customers only receive events for tickets they created; agents/admins receive all tenant events.
   */
  broadcastTicketEvent(
    tenantId: string,
    ticketOwnerId: string,
    eventName: 'ticket:created' | 'ticket:updated' | 'comment:created',
    payload: unknown
  ): void {
    const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.tenantId !== tenantId) continue;
      if (client.role === 'customer' && client.userId !== ticketOwnerId) continue;
      try {
        client.res.write(serialized);
      } catch {
        this.clients.delete(client.id);
      }
    }
  }
}

export const sseBroker = new SseBroker();
