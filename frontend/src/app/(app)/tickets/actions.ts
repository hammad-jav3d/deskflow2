'use server';

import { revalidatePath } from 'next/cache';
import { backendFetch, getServerSession } from '@/lib/auth';
import type { Ticket } from '@/lib/types';
import { createTicketSchema } from '@/lib/validation';

export interface CreateTicketActionResult {
  success: boolean;
  ticket?: Ticket;
  error?: string;
  fieldErrors?: Record<string, string>;
}

/**
 * Server Action that validates ticket input with Zod, authenticates via httpOnly session,
 * posts to POST /api/v1/tickets, and revalidates cached views.
 */
export async function createTicketAction(
  input: {
    title: string;
    description: string;
    priority: string;
  }
): Promise<CreateTicketActionResult> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      error: 'Your session has expired. Please sign in again.',
    };
  }

  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || '');
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      success: false,
      error: 'Please correct the highlighted fields.',
      fieldErrors,
    };
  }

  const res = await backendFetch<{ ticket: Ticket }>(
    '/tickets',
    {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    },
    session.accessToken
  );

  if (!res.ok || !res.data?.ticket) {
    return {
      success: false,
      error: res.error?.message || 'Unable to create ticket.',
    };
  }

  revalidatePath('/dashboard');
  revalidatePath('/tickets');

  return {
    success: true,
    ticket: res.data.ticket,
  };
}
