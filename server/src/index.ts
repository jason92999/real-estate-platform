import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Pool } from 'pg';
import { syncQueue } from './ingestion/syncWorker';

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map(origin => origin.trim());

app.disable('x-powered-by');
app.use(helmet());

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }

  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
  })
);

app.use(express.json({ limit: '10kb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

const actionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many actions. Please try again later.' },
});

app.use('/api', apiLimiter);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Health check
app.get('/health', async (_req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch {
    res.status(500).json({ status: 'unhealthy' });
  }
});

// Get properties
app.get('/api/properties', async (req: Request, res: Response) => {
  const { minPrice, propertyType } = req.query;
  const allowedTypes = ['single-family', 'condo', 'townhouse', 'all'];

  if (
    minPrice !== undefined &&
    (typeof minPrice !== 'string' ||
      !Number.isInteger(Number(minPrice)) ||
      Number(minPrice) <= 0)
  ) {
    return res.status(400).json({
      error: 'minPrice must be a positive integer.',
    });
  }

  if (
    propertyType !== undefined &&
    (typeof propertyType !== 'string' || !allowedTypes.includes(propertyType))
  ) {
    return res.status(400).json({ error: 'Invalid propertyType.' });
  }

  let query = 'SELECT * FROM properties WHERE 1=1';
  const values: any[] = [];

  if (minPrice !== undefined) {
    values.push(Number(minPrice));
    query += ` AND price >= $${values.length}`;
  }

  if (propertyType && propertyType !== 'all') {
    values.push(propertyType);
    query += ` AND property_type = $${values.length}`;
  }

  query += ' LIMIT 50';

  try {
    const result = await pool.query(query, values);

    const properties = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      price: row.price,
      bedrooms: row.bedrooms,
      bathrooms: parseFloat(row.bathrooms),
      squareFeet: row.square_feet,
      imageUrl: row.image_url,
      imageAlt: row.image_alt,
      propertyType: row.property_type,
      address: {
        street: row.street,
        city: row.city,
        state: row.state,
        zipCode: row.zip_code,
      },
    }));

    res.json(properties);
  } catch {
    res.status(500).json({ error: 'Unable to retrieve properties.' });
  }
});

// Get sponsor
app.get('/api/sponsors', async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT * FROM sponsors LIMIT 1');

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No sponsor available' });
    }

    const row = result.rows[0];

    res.json({
      id: row.id,
      businessName: row.business_name,
      headline: row.headline,
      ctaText: row.cta_text,
      targetUrl: row.target_url,
      logoUrl: row.logo_url,
      logoAlt: row.logo_alt,
    });
  } catch {
    res.status(500).json({ error: 'Unable to retrieve sponsor.' });
  }
});

// Record a sponsor click
app.post(
  '/api/sponsors/:id/click',
  actionLimiter,
  async (req: Request, res: Response) => {
    try {
      const result = await pool.query(
        'INSERT INTO sponsor_clicks (sponsor_id) VALUES ($1) RETURNING id, clicked_at',
        [req.params.id]
      );

      res.status(201).json({
        message: 'Sponsor click recorded',
        click: result.rows[0],
      });
    } catch {
      res.status(500).json({ error: 'Unable to record sponsor click.' });
    }
  }
);

// Get sponsor click analytics
app.get('/api/sponsors/:id/clicks', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*) AS total_clicks FROM sponsor_clicks WHERE sponsor_id = $1',
      [req.params.id]
    );

    res.json({
      sponsorId: req.params.id,
      totalClicks: Number(result.rows[0].total_clicks),
    });
  } catch {
    res.status(500).json({ error: 'Unable to retrieve click analytics.' });
  }
});

// Submit a property inquiry
app.post(
  '/api/inquiries',
  actionLimiter,
  async (req: Request, res: Response) => {
    const { propertyId, name, email, message } = req.body;

    if (
      !propertyId ||
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof message !== 'string' ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: 'Please provide a property, valid name, email, and message.',
      });
    }

    try {
      const result = await pool.query(
        `INSERT INTO property_inquiries
         (property_id, customer_name, customer_email, message)
         VALUES ($1, $2, $3, $4)
         RETURNING id, created_at`,
        [propertyId, name.trim(), email.trim(), message.trim()]
      );

      res.status(201).json({
        message: 'Inquiry submitted successfully.',
        inquiry: result.rows[0],
      });
    } catch {
      res.status(500).json({ error: 'Unable to submit inquiry.' });
    }
  }
);

// Local test endpoint for simulating a RESO API HTTP 500 response
app.get('/api/test/reso-500', (_req: Request, res: Response) => {
  res.status(500).json({ error: 'Simulated RESO API failure' });
});

// Trigger MLS sync
app.post('/api/admin/trigger-sync', async (req: Request, res: Response) => {
  const adminKey = process.env.ADMIN_API_KEY;

  if (!adminKey) {
    return res.status(503).json({ error: 'Admin API key not configured' });
  }

  if (req.header('x-admin-api-key') !== adminKey) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const job = await syncQueue.add('reso-sync', {
      requestedAt: new Date().toISOString(),
    });

    res.status(202).json({
      message: 'Sync job queued',
      jobId: job.id,
    });
  } catch {
    res.status(500).json({ error: 'Unable to queue sync job' });
  }
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});