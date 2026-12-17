import { Router } from 'express';
import { queryAll } from '../db/database';

const router = Router();

interface PlanRow {
  id: string;
  name: string;
  slug: string;
  price_monthly: number;
  tagline: string;
  features_json: string;
  is_popular: number;
  sort_order: number;
}

router.get('/', (_req, res) => {
  const rows = queryAll<PlanRow>(
    'SELECT * FROM plans ORDER BY sort_order ASC'
  );
  const plans = rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    priceMonthly: row.price_monthly,
    tagline: row.tagline,
    features: JSON.parse(row.features_json) as string[],
    isPopular: Boolean(row.is_popular),
  }));
  res.json({ data: { plans } });
});

export default router;
