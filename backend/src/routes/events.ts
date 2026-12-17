import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { sseBroker } from '../realtime/sseBroker';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const user = req.user!;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const clientId = sseBroker.subscribe(user.tenantId, user.id, user.role, res);

  req.on('close', () => {
    sseBroker.unsubscribe(clientId);
  });
});

export default router;
