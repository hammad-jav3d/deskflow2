import { render, screen } from '@testing-library/react';
import { Navbar } from '@/components/Navbar';
import { Providers } from '@/components/Providers';
import { TicketDetailClient } from '@/components/TicketDetailClient';
import type { AuthUser, Ticket } from '@/lib/types';

jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

const sampleTicket: Ticket = {
  id: 'tkt_test_1',
  tenantId: 'ten_acme',
  createdBy: 'usr_cust',
  assignedTo: null,
  title: 'Test Role Visibility Ticket',
  description: 'Only agents and admins should see workflow transition buttons.',
  status: 'open',
  priority: 'high',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  creatorName: 'Charlie Customer',
  creatorEmail: 'customer@acme.com',
  assigneeName: null,
};

const adminUser: AuthUser = {
  id: 'usr_adm',
  tenantId: 'ten_acme',
  role: 'admin',
  email: 'admin@acme.com',
  name: 'Alice Admin',
  companyName: 'Acme Corp',
};

const agentUser: AuthUser = {
  id: 'usr_agt',
  tenantId: 'ten_acme',
  role: 'agent',
  email: 'agent@acme.com',
  name: 'Bob Agent',
  companyName: 'Acme Corp',
};

const customerUser: AuthUser = {
  id: 'usr_cust',
  tenantId: 'ten_acme',
  role: 'customer',
  email: 'customer@acme.com',
  name: 'Charlie Customer',
  companyName: 'Acme Corp',
};

describe('Role-based UI rendering', () => {
  it('shows Admin Users link in Navbar for admins and hides it for customers', () => {
    const { rerender } = render(
      <Providers>
        <Navbar initialUser={adminUser} />
      </Providers>
    );
    expect(screen.getByRole('link', { name: /admin users/i })).toBeInTheDocument();

    rerender(
      <Providers>
        <Navbar initialUser={customerUser} />
      </Providers>
    );
    expect(
      screen.queryByRole('link', { name: /admin users/i })
    ).not.toBeInTheDocument();
  });

  it('shows workflow status controls to agents and hides them from customers', () => {
    const { rerender } = render(
      <Providers>
        <TicketDetailClient
          ticketId={sampleTicket.id}
          initialData={{ ticket: sampleTicket, comments: [] }}
          user={agentUser}
        />
      </Providers>
    );
    expect(
      screen.getByRole('group', { name: /change ticket status/i })
    ).toBeInTheDocument();

    rerender(
      <Providers>
        <TicketDetailClient
          ticketId={sampleTicket.id}
          initialData={{ ticket: sampleTicket, comments: [] }}
          user={customerUser}
        />
      </Providers>
    );
    expect(
      screen.queryByRole('group', { name: /change ticket status/i })
    ).not.toBeInTheDocument();
  });
});
