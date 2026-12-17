'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  MessageSquare,
  Radio,
  Send,
} from 'lucide-react';
import {
  type TicketDetailResponse,
  useAddComment,
  useLiveUpdates,
  useTicketDetail,
  useUpdateTicketStatus,
} from '@/lib/hooks';
import type { AuthUser, TicketStatus } from '@/lib/types';
import { createCommentSchema } from '@/lib/validation';
import { PriorityBadge } from './PriorityBadge';
import { StatusBadge } from './StatusBadge';

const WORKFLOW_STATUSES: { value: TicketStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export function TicketDetailClient({
  ticketId,
  initialData,
  user,
}: {
  ticketId: string;
  initialData: TicketDetailResponse;
  user: AuthUser;
}) {
  useLiveUpdates(ticketId);

  const { data } = useTicketDetail(ticketId, initialData);
  const ticket = data?.ticket || initialData.ticket;
  const comments = data?.comments || initialData.comments;

  const statusMutation = useUpdateTicketStatus(ticketId);
  const commentMutation = useAddComment(ticketId);

  const [statusError, setStatusError] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState('');

  const canManageStatus = user.role === 'agent' || user.role === 'admin';

  async function handleStatusChange(nextStatus: TicketStatus) {
    if (nextStatus === ticket.status) return;
    setStatusError('');
    try {
      await statusMutation.mutateAsync({ status: nextStatus });
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Status transition failed.'
      );
    }
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCommentError('');
    const parsed = createCommentSchema.safeParse({ body: commentBody });
    if (!parsed.success) {
      setCommentError(parsed.error.issues[0]?.message || 'Comment is required.');
      return;
    }

    try {
      await commentMutation.mutateAsync({ body: parsed.data.body });
      setCommentBody('');
    } catch (err) {
      setCommentError(
        err instanceof Error ? err.message : 'Could not post comment.'
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tickets
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          Live Sync Active
        </span>
      </div>

      {/* Ticket Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {ticket.id}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {ticket.title}
            </h1>
          </div>
          <div
            className="flex shrink-0 items-center gap-2"
            data-testid="ticket-detail-status"
          >
            <PriorityBadge priority={ticket.priority} />
            <StatusBadge status={ticket.status} />
          </div>
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {ticket.description}
        </p>

        <div className="mt-6 flex flex-wrap gap-6 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>
            Requester:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {ticket.creatorName}
            </strong>{' '}
            ({ticket.creatorEmail})
          </span>
          <span>
            Created: {new Date(ticket.createdAt).toLocaleString()}
          </span>
          <span>
            Updated: {new Date(ticket.updatedAt).toLocaleString()}
          </span>
        </div>

        {canManageStatus && (
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Workflow Status Controls
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enforced progression: Open &rarr; In Progress &rarr; Resolved &rarr; Closed.
                  Invalid transitions roll back optimistically on HTTP 409.
                </p>
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Change ticket status"
              >
                {WORKFLOW_STATUSES.map((step) => {
                  const isCurrent = ticket.status === step.value;
                  return (
                    <button
                      key={step.value}
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleStatusChange(step.value)}
                      data-testid={`status-btn-${step.value}`}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        isCurrent
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {statusError && (
              <div
                role="alert"
                data-testid="status-error"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{statusError}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Comments Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Conversation ({comments.length})
          </h2>
        </div>

        <div className="mt-4 space-y-4">
          {comments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No comments yet. Add a reply below.
            </p>
          ) : (
            comments.map((comment) => (
              <div
                key={comment.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {comment.authorName}
                    </span>
                    <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-indigo-800 uppercase dark:bg-indigo-950 dark:text-indigo-300">
                      {comment.authorRole}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(comment.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">
                  {comment.body}
                </p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleCommentSubmit} noValidate className="mt-6 space-y-3">
          <label
            htmlFor="comment-body"
            className="block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Add a reply
          </label>
          <textarea
            id="comment-body"
            rows={3}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Write a comment for this ticket..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          {commentError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {commentError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={commentMutation.isPending}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {commentMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Post Comment
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
