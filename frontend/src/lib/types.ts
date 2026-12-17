export type Role = 'admin' | 'agent' | 'customer';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface AuthUser {
  id: string;
  tenantId: string;
  role: Role;
  email: string;
  name: string;
  companyName: string;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  priceMonthly: number;
  tagline: string;
  features: string[];
  isPopular: boolean;
}

export interface Ticket {
  id: string;
  tenantId: string;
  createdBy: string;
  assignedTo: string | null;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: string;
  updatedAt: string;
  creatorName: string;
  creatorEmail: string;
  assigneeName: string | null;
}

export interface TicketComment {
  id: string;
  ticketId: string;
  userId: string;
  body: string;
  createdAt: string;
  authorName: string;
  authorRole: Role;
}

export interface TicketStats {
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  total: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TenantUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  details?: { field?: string; message: string }[];
}
