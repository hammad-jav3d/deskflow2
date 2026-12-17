import { Router } from 'express';
import type { SqlValue } from 'sql.js';
import { queryAll } from '../db/database';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/', (req, res) => {
  const user = req.user!;
  const conditions = ['tenant_id = ?'];
  const params: SqlValue[] = [user.tenantId];

  if (user.role === 'customer') {
    conditions.push('created_by = ?');
    params.push(user.id);
  }

  const rows = queryAll<{ status: string; count: number }>(
    `SELECT status, COUNT(*) as count
     FROM tickets
     WHERE ${conditions.join(' AND ')}
     GROUP BY status`,
    params
  );

  const counts = {
    open: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
    total: 0,
  };

  for (const row of rows) {
    if (row.status in counts) {
      counts[row.status as keyof typeof counts] = Number(row.count);
      counts.total += Number(row.count);
    }
  }

  res.json({ data: { stats: counts } });
});

export default router;
