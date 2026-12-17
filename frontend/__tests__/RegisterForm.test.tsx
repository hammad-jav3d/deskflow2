import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RegisterForm } from '@/components/RegisterForm';

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

describe('RegisterForm validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows field-level Zod errors for short fields and mismatched passwords', async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);

    await user.type(screen.getByLabelText(/company name/i), 'A');
    await user.type(screen.getByLabelText(/admin full name/i), 'B');
    await user.type(screen.getByLabelText(/work email/i), 'bad');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    expect(
      screen.getByText(/company name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(
      screen.getByText(/password must be at least 8 characters/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('displays inline server error when email already exists (409)', async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({
        error: {
          code: 'EMAIL_EXISTS',
          message: 'An account with this email already exists.',
        },
      }),
    }) as unknown as typeof fetch;

    render(<RegisterForm />);
    await user.type(screen.getByLabelText(/company name/i), 'Initech Labs');
    await user.type(screen.getByLabelText(/admin full name/i), 'Peter Gibbons');
    await user.type(screen.getByLabelText(/work email/i), 'admin@acme.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'An account with this email already exists.'
      );
    });
  });
});
