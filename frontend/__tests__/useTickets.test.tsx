import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { Providers } from '@/components/Providers';
import { useTickets } from '@/lib/hooks';

describe('useTickets data hook', () => {
  it('calls the proxied tickets endpoint with filter/search params and returns parsed data', async () => {
    const mockTickets = [
      {
        id: 'tkt_1',
        tenantId: 'ten_1',
        createdBy: 'usr_1',
        assignedTo: null,
        title: 'SSO callback failure',
        description: 'Fails on SAML assertion',
        status: 'open',
        priority: 'urgent',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        creatorName: 'Charlie Customer',
        creatorEmail: 'customer@acme.com',
        assigneeName: null,
      },
    ];

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          tickets: mockTickets,
          pagination: { page: 1, limit: 6, total: 1, totalPages: 1 },
        },
      }),
    }) as unknown as typeof fetch;

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <Providers>{children}</Providers>
    );

    const { result } = renderHook(
      () =>
        useTickets({
          status: 'open',
          priority: 'urgent',
          search: 'SSO',
          page: 1,
          limit: 6,
        }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/proxy/tickets?status=open&priority=urgent&search=SSO&page=1&limit=6',
      expect.objectContaining({ credentials: 'include' })
    );
    expect(result.current.data?.tickets).toHaveLength(1);
    expect(result.current.data?.tickets[0].title).toBe('SSO callback failure');
  });
});
