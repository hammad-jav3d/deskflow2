import { Router } from 'express';
import { z } from 'zod';
import { execute, queryAll, queryOne } from '../db/database';
import { AppError } from '../errors/AppError';
import { requireAuth, requireRole, type Role } from '../middleware/auth';

const router = Router();

const updateRoleSchema = z.object({
  role: z.enum(['admin', 'agent', 'customer']),
});

interface UserListRow {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}

router.use(requireAuth);
router.use(requireRole('admin'));

router.get('/', (req, res) => {
  const user = req.user!;
  const rows = queryAll<UserListRow>(
    `SELECT id, tenant_id, name, email, role, created_at
     FROM users
     WHERE tenant_id = ?
     ORDER BY created_at ASC`,
    [user.tenantId]
  );

  res.json({
    data: {
      users: rows.map((u) => ({
        id: u.id,
        tenantId: u.tenant_id,
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.created_at,
      })),
    },
  });
});

router.patch('/:id/role', (req, res, next) => {
  try {
    const currentUser = req.user!;
    const parsed = updateRoleSchema.parse(req.body);

    const target = queryOne<UserListRow>(
      `SELECT id, tenant_id, name, email, role, created_at
       FROM users
       WHERE id = ? AND tenant_id = ?`,
      [req.params.id, currentUser.tenantId]
    );

    if (!target) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User was not found in this tenant.');
    }

    if (target.role === 'admin' && parsed.role !== 'admin') {
      const adminCount = queryOne<{ count: number }>(
        `SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND role = 'admin'`,
        [currentUser.tenantId]
      );
      if (adminCount && adminCount.count <= 1) {
        throw new AppError(
          409,
          'LAST_ADMIN',
          'Cannot demote the only administrator in the tenant.'
        );
      }
    }

    execute('UPDATE users SET role = ? WHERE id = ? AND tenant_id = ?', [
      parsed.role,
      target.id,
      currentUser.tenantId,
    ]);

    res.json({
      data: {
        user: {
          id: target.id,
          tenantId: target.tenant_id,
          name: target.name,
          email: target.email,
          role: parsed.role,
          createdAt: target.created_at,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
