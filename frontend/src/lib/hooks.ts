'use client';

import { useEffect } from 'react';
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  ApiErrorShape,
  PaginationMeta,
  Role,
  TenantUser,
  Ticket,
  TicketComment,
  TicketStatus,
} from './types';
import { useToast } from '@/components/Providers';

export interface TicketFilters {
  status?: string;
  priority?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TicketsResponse {
  tickets: Ticket[];
  pagination: PaginationMeta;
}

export interface TicketDetailResponse {
  ticket: Ticket;
  comments: TicketComment[];
}

export class ClientApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiProxyFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`/api/proxy${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
    credentials: 'include',
  });

  const json = (await res.json().catch(() => ({}))) as {
    data?: T;
    error?: ApiErrorShape;
  };

  if (!res.ok) {
    throw new ClientApiError(
      res.status,
      json.error?.code || 'API_ERROR',
      json.error?.message || `Request failed (${res.status})`
    );
  }

  return json.data as T;
}

/**
 * Fetches paginated and filtered tickets via TanStack Query.
 */
export function useTickets(filters: TicketFilters) {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.search) params.set('search', filters.search);
  params.set('page', String(filters.page || 1));
  params.set('limit', String(filters.limit || 8));

  const queryString = params.toString();

  return useQuery<TicketsResponse, ClientApiError>({
    queryKey: ['tickets', filters],
    queryFn: () => apiProxyFetch<TicketsResponse>(`/tickets?${queryString}`),
    placeholderData: (prev) => prev,
  });
}

/**
 * Fetches a single ticket and its comments with optional SSR initialData.
 */
export function useTicketDetail(
  ticketId: string,
  initialData?: TicketDetailResponse
) {
  return useQuery<TicketDetailResponse, ClientApiError>({
    queryKey: ['ticket', ticketId],
    queryFn: () => apiProxyFetch<TicketDetailResponse>(`/tickets/${ticketId}`),
    initialData,
  });
}

/**
 * Updates ticket status with optimistic UI update and automatic rollback on 409/error.
 */
export function useUpdateTicketStatus(ticketId: string) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation<
    { ticket: Ticket },
    ClientApiError,
    { status: TicketStatus },
    { previous?: TicketDetailResponse }
  >({
    mutationFn: ({ status }) =>
      apiProxyFetch<{ ticket: Ticket }>(`/tickets/${ticketId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onMutate: async ({ status }) => {
      await queryClient.cancelQueries({ queryKey: ['ticket', ticketId] });
      const previous = queryClient.getQueryData<TicketDetailResponse>([
        'ticket',
        ticketId,
      ]);

      if (previous) {
        queryClient.setQueryData<TicketDetailResponse>(['ticket', ticketId], {
          ...previous,
          ticket: {
            ...previous.ticket,
            status,
            updatedAt: new Date().toISOString(),
          },
        });
      }

      return { previous };
    },
    onError: (err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['ticket', ticketId], context.previous);
      }
      addToast({
        title: 'Status update rejected',
        description: err.message,
        variant: 'error',
      });
    },
    onSuccess: (data) => {
      queryClient.setQueryData<TicketDetailResponse>(
        ['ticket', ticketId],
        (current) =>
          current
            ? { ...current, ticket: data.ticket }
            : { ticket: data.ticket, comments: [] }
      );
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      addToast({
        title: 'Status updated',
        description: `Ticket moved to ${data.ticket.status.replace('_', ' ')}.`,
        variant: 'success',
      });
    },
  });
}

/**
 * Adds a comment to a ticket.
 */
export function useAddComment(ticketId: string) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation<
    { comment: TicketComment },
    ClientApiError,
    { body: string }
  >({
    mutationFn: ({ body }) =>
      apiProxyFetch<{ comment: TicketComment }>(
        `/tickets/${ticketId}/comments`,
        {
          method: 'POST',
          body: JSON.stringify({ body }),
        }
      ),
    onSuccess: (data) => {
      queryClient.setQueryData<TicketDetailResponse>(
        ['ticket', ticketId],
        (current) => {
          if (!current) return current;
          const exists = current.comments.some((c) => c.id === data.comment.id);
          if (exists) return current;
          return {
            ...current,
            comments: [...current.comments, data.comment],
          };
        }
      );
      addToast({
        title: 'Comment posted',
        variant: 'success',
      });
    },
    onError: (err) => {
      addToast({
        title: 'Could not post comment',
        description: err.message,
        variant: 'error',
      });
    },
  });
}

/**
 * Updates a tenant user's role (Admin only).
 */
export function useUpdateUserRole() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  return useMutation<
    { user: TenantUser },
    ClientApiError,
    { userId: string; role: Role }
  >({
    mutationFn: ({ userId, role }) =>
      apiProxyFetch<{ user: TenantUser }>(`/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData<{ users: TenantUser[] }>(['users'], (current) => {
        if (!current) return current;
        return {
          users: current.users.map((u) =>
            u.id === data.user.id ? data.user : u
          ),
        };
      });
      addToast({
        title: 'Role updated',
        description: `${data.user.name} is now ${data.user.role}.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      addToast({
        title: 'Role update failed',
        description: err.message,
        variant: 'error',
      });
    },
  });
}

/**
 * Subscribes to tenant-scoped Server-Sent Events (/api/events) and keeps
 * TanStack Query caches synchronized in real time without page refresh.
 */
export function useLiveUpdates(activeTicketId?: string) {
  const queryClient = useQueryClient();
  const { addToast } = useToast();

  useEffect(() => {
    const source = new EventSource('/api/events');

    const handleTicketCreated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as { ticket: Ticket };
        queryClient.invalidateQueries({ queryKey: ['tickets'] });
        addToast({
          title: 'New ticket received',
          description: payload.ticket.title,
          variant: 'info',
        });
      } catch {
        // Ignore malformed SSE payload
      }
    };

    const handleTicketUpdated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as { ticket: Ticket };
        queryClient.invalidateQueries({ queryKey: ['tickets'] });
        queryClient.setQueryData<TicketDetailResponse>(
          ['ticket', payload.ticket.id],
          (current) =>
            current ? { ...current, ticket: payload.ticket } : current
        );
        if (!activeTicketId || activeTicketId === payload.ticket.id) {
          addToast({
            title: 'Ticket updated',
            description: `${payload.ticket.title} → ${payload.ticket.status.replace('_', ' ')}`,
            variant: 'info',
          });
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    const handleCommentCreated = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as {
          ticketId: string;
          comment: TicketComment;
        };
        queryClient.setQueryData<TicketDetailResponse>(
          ['ticket', payload.ticketId],
          (current) => {
            if (!current) return current;
            const exists = current.comments.some(
              (c) => c.id === payload.comment.id
            );
            if (exists) return current;
            return {
              ...current,
              comments: [...current.comments, payload.comment],
            };
          }
        );
      } catch {
        // Ignore malformed SSE payload
      }
    };

    source.addEventListener('ticket:created', handleTicketCreated);
    source.addEventListener('ticket:updated', handleTicketUpdated);
    source.addEventListener('comment:created', handleCommentCreated);

    return () => {
      source.removeEventListener('ticket:created', handleTicketCreated);
      source.removeEventListener('ticket:updated', handleTicketUpdated);
      source.removeEventListener('comment:created', handleCommentCreated);
      source.close();
    };
  }, [activeTicketId, addToast, queryClient]);
}
