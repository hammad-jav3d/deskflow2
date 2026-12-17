import { Router } from 'express';
import crypto from 'node:crypto';
import type { SqlValue } from 'sql.js';
import { z } from 'zod';
import { execute, queryAll, queryOne } from '../db/database';
import { AppError } from '../errors/AppError';
import { requireAuth } from '../middleware/auth';
import { sseBroker } from '../realtime/sseBroker';

const router = Router();

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['closed'],
  closed: [],
};

const createTicketSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(4000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
});

const updateTicketSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  assignedTo: z.string().nullable().optional(),
});

const createCommentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty').max(2000),
});

interface TicketRow {
  id: string;
  tenant_id: string;
  created_by: string;
  assigned_to: string | null;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
  creator_name: string;
  creator_email: string;
  assignee_name: string | null;
}

interface CommentRow {
  id: string;
  ticket_id: string;
  tenant_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author_name: string;
  author_role: string;
}

function formatTicket(row: TicketRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    createdBy: row.created_by,
    assignedTo: row.assigned_to,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    creatorName: row.creator_name,
    creatorEmail: row.creator_email,
    assigneeName: row.assignee_name,
  };
}

function fetchTicketById(ticketId: string, tenantId: string): TicketRow | undefined {
  return queryOne<TicketRow>(
    `SELECT t.*,
            creator.name as creator_name,
            creator.email as creator_email,
            assignee.name as assignee_name
     FROM tickets t
     JOIN users creator ON creator.id = t.created_by
     LEFT JOIN users assignee ON assignee.id = t.assigned_to
     WHERE t.id = ? AND t.tenant_id = ?`,
    [ticketId, tenantId]
  );
}

router.use(requireAuth);

router.get('/', (req, res, next) => {
  try {
    const user = req.user!;
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const priority = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
    const searchRaw =
      typeof req.query.search === 'string'
        ? req.query.search
        : typeof req.query.q === 'string'
          ? req.query.q
          : '';
    const search = searchRaw.trim();

    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10)
    );
    const offset = (page - 1) * limit;

    const conditions: string[] = ['t.tenant_id = ?'];
    const params: SqlValue[] = [user.tenantId];

    if (user.role === 'customer') {
      conditions.push('t.created_by = ?');
      params.push(user.id);
    }

    if (status && ['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
      conditions.push('t.status = ?');
      params.push(status);
    }

    if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
      conditions.push('t.priority = ?');
      params.push(priority);
    }

    if (search) {
      conditions.push('(LOWER(t.title) LIKE ? OR LOWER(t.description) LIKE ?)');
      const pattern = `%${search.toLowerCase()}%`;
      params.push(pattern, pattern);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countRow = queryOne<{ total: number }>(
      `SELECT COUNT(*) as total FROM tickets t ${whereClause}`,
      params
    );
    const total = countRow ? countRow.total : 0;

    const rows = queryAll<TicketRow>(
      `SELECT t.*,
              creator.name as creator_name,
              creator.email as creator_email,
              assignee.name as assignee_name
       FROM tickets t
       JOIN users creator ON creator.id = t.created_by
       LEFT JOIN users assignee ON assignee.id = t.assigned_to
       ${whereClause}
       ORDER BY t.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      data: {
        tickets: rows.map(formatTicket),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req, res, next) => {
  try {
    const user = req.user!;
    const parsed = createTicketSchema.parse(req.body);
    const now = new Date().toISOString();
    const id = `tkt_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

    execute(
      `INSERT INTO tickets (id, tenant_id, created_by, assigned_to, title, description, status, priority, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        user.tenantId,
        user.id,
        null,
        parsed.title,
        parsed.description,
        'open',
        parsed.priority,
        now,
        now,
      ]
    );

    const created = fetchTicketById(id, user.tenantId)!;
    const formatted = formatTicket(created);

    sseBroker.broadcastTicketEvent(
      user.tenantId,
      formatted.createdBy,
      'ticket:created',
      { ticket: formatted }
    );

    res.status(201).json({ data: { ticket: formatted } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const user = req.user!;
    const ticketRow = fetchTicketById(req.params.id, user.tenantId);
    if (!ticketRow) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket was not found.');
    }

    if (user.role === 'customer' && ticketRow.created_by !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only view your own tickets.');
    }

    const commentRows = queryAll<CommentRow>(
      `SELECT c.*, u.name as author_name, u.role as author_role
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.ticket_id = ? AND c.tenant_id = ?
       ORDER BY c.created_at ASC`,
      [ticketRow.id, user.tenantId]
    );

    res.json({
      data: {
        ticket: formatTicket(ticketRow),
        comments: commentRows.map((c) => ({
          id: c.id,
          ticketId: c.ticket_id,
          userId: c.user_id,
          body: c.body,
          createdAt: c.created_at,
          authorName: c.author_name,
          authorRole: c.author_role,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', (req, res, next) => {
  try {
    const user = req.user!;
    if (user.role === 'customer') {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Only support agents and admins can update ticket status or assignment.'
      );
    }

    const ticketRow = fetchTicketById(req.params.id, user.tenantId);
    if (!ticketRow) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket was not found.');
    }

    const parsed = updateTicketSchema.parse(req.body);
    let nextStatus = ticketRow.status;

    if (parsed.status && parsed.status !== ticketRow.status) {
      const allowed = VALID_TRANSITIONS[ticketRow.status] || [];
      if (!allowed.includes(parsed.status)) {
        throw new AppError(
          409,
          'INVALID_STATUS_TRANSITION',
          `Invalid status transition from "${ticketRow.status}" to "${parsed.status}". Allowed next status: ${allowed.join(', ') || 'none (ticket is closed)'}.`
        );
      }
      nextStatus = parsed.status;
    }

    const nextPriority = parsed.priority ?? ticketRow.priority;
    const nextAssignee =
      parsed.assignedTo !== undefined ? parsed.assignedTo : ticketRow.assigned_to;

    if (nextAssignee) {
      const assignee = queryOne<{ id: string }>(
        'SELECT id FROM users WHERE id = ? AND tenant_id = ?',
        [nextAssignee, user.tenantId]
      );
      if (!assignee) {
        throw new AppError(400, 'INVALID_ASSIGNEE', 'Assignee does not belong to this tenant.');
      }
    }

    const now = new Date().toISOString();
    execute(
      `UPDATE tickets
       SET status = ?, priority = ?, assigned_to = ?, updated_at = ?
       WHERE id = ? AND tenant_id = ?`,
      [nextStatus, nextPriority, nextAssignee, now, ticketRow.id, user.tenantId]
    );

    const updated = fetchTicketById(ticketRow.id, user.tenantId)!;
    const formatted = formatTicket(updated);

    sseBroker.broadcastTicketEvent(
      user.tenantId,
      formatted.createdBy,
      'ticket:updated',
      { ticket: formatted }
    );

    res.json({ data: { ticket: formatted } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', (req, res, next) => {
  try {
    const user = req.user!;
    const ticketRow = fetchTicketById(req.params.id, user.tenantId);
    if (!ticketRow) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket was not found.');
    }

    if (user.role === 'customer' && ticketRow.created_by !== user.id) {
      throw new AppError(403, 'FORBIDDEN', 'You can only comment on your own tickets.');
    }

    const parsed = createCommentSchema.parse(req.body);
    const now = new Date().toISOString();
    const id = `cmt_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

    execute(
      `INSERT INTO comments (id, ticket_id, tenant_id, user_id, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, ticketRow.id, user.tenantId, user.id, parsed.body, now],
      false
    );

    execute(
      'UPDATE tickets SET updated_at = ? WHERE id = ? AND tenant_id = ?',
      [now, ticketRow.id, user.tenantId]
    );

    const comment = {
      id,
      ticketId: ticketRow.id,
      userId: user.id,
      body: parsed.body,
      createdAt: now,
      authorName: user.name,
      authorRole: user.role,
    };

    sseBroker.broadcastTicketEvent(
      user.tenantId,
      ticketRow.created_by,
      'comment:created',
      { ticketId: ticketRow.id, comment }
    );

    res.status(201).json({ data: { comment } });
  } catch (err) {
    next(err);
  }
});

export default router;
