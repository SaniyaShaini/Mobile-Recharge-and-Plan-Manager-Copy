import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import express, { NextFunction, Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { createServer as createViteServer } from 'vite';
import { getPool, initMySqlDatabase, MYSQL_CONFIG, pingMySql } from './server/db.ts';

const PORT = Number(process.env.PORT || 3000);
const TOKEN_TTL_SECONDS = 60 * 60 * 24;
const TOKEN_SECRET =
  process.env.AUTH_TOKEN_SECRET ||
  crypto
    .createHash('sha256')
    .update(`rechargehub:${MYSQL_CONFIG.host}:${MYSQL_CONFIG.database}:${process.cwd()}`)
    .digest('hex');

const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const VALID_CATEGORIES = new Set([
  'Popular Plans',
  'Unlimited Plans',
  'Data Plans',
  'Long Validity Plans',
]);
const VALID_PAYMENT_METHODS = new Set([
  'UPI (Academic Demo)',
  'Debit Card (Simulated)',
  'Credit Card (Simulated)',
  'Net Banking (Simulated)',
  'Campus Wallet (Demo)',
]);

interface TokenClaims {
  userId: number;
  role: 'SUBSCRIBER' | 'ADMIN';
  email: string;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  claims?: TokenClaims;
}

type AsyncHandler = (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;

const asyncHandler =
  (fn: AsyncHandler) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

function signPayload(encodedPayload: string): string {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(encodedPayload).digest('base64url');
}

function createToken(userId: number, role: 'SUBSCRIBER' | 'ADMIN', email: string): string {
  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const payload = JSON.stringify({ userId, role, email, expiresAt });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  return `${encodedPayload}.${signPayload(encodedPayload)}`;
}

function verifyToken(token: string): TokenClaims | null {
  if (!token || !token.includes('.')) return null;
  const [encodedPayload, sig] = token.split('.', 2);
  const expectedSig = signPayload(encodedPayload);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as TokenClaims;
    if (Math.floor(Date.now() / 1000) > parsed.expiresAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

function mapSubscriber(row: RowDataPacket) {
  return {
    subscriberId: Number(row.subscriber_id),
    fullName: String(row.full_name),
    email: String(row.email),
    mobileNumber: String(row.mobile_number),
    registrationDate: String(row.registration_date),
    status: String(row.status),
  };
}

function mapPlan(row: RowDataPacket) {
  return {
    planId: Number(row.plan_id),
    planName: String(row.plan_name),
    price: Number(row.price),
    validityDays: Number(row.validity_days),
    dataLimit: String(row.data_limit),
    callingBenefits: String(row.calling_benefits),
    smsBenefits: String(row.sms_benefits),
    category: String(row.category),
    description: String(row.description),
    status: String(row.status),
  };
}

function mapRecharge(row: RowDataPacket) {
  return {
    rechargeId: Number(row.recharge_id),
    subscriberId: Number(row.subscriber_id),
    planId: Number(row.plan_id),
    mobileNumber: String(row.mobile_number),
    rechargeAmount: Number(row.recharge_amount),
    rechargeDate: String(row.recharge_date),
    expiryDate: String(row.expiry_date),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    rechargeStatus: String(row.recharge_status),
    planName: String(row.plan_name || ''),
    subscriberName: String(row.subscriber_name || ''),
  };
}

function attachClaims(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const token = auth.slice(7).trim();
    const claims = verifyToken(token);
    if (claims) {
      req.claims = claims;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response): TokenClaims | null {
  if (!req.claims) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  return req.claims;
}

function requireAdmin(req: AuthenticatedRequest, res: Response): TokenClaims | null {
  if (!req.claims || req.claims.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator access required.' });
    return null;
  }
  return req.claims;
}

function validatePlanBody(body: Record<string, unknown>) {
  const planName = String(body.planName ?? '').trim();
  const price = Number(body.price);
  const validityDays = Number(body.validityDays);
  const dataLimit = String(body.dataLimit ?? '').trim();
  const callingBenefits = String(body.callingBenefits ?? '').trim();
  const smsBenefits = String(body.smsBenefits ?? '').trim();
  const category = String(body.category ?? '').trim();
  const description = String(body.description ?? '').trim();
  const status = String(body.status ?? 'ACTIVE').trim().toUpperCase();

  if (!planName) return { error: 'Plan name is required.' };
  if (!Number.isFinite(price) || price <= 0) return { error: 'Plan price must be greater than zero.' };
  if (!Number.isInteger(validityDays) || validityDays <= 0) {
    return { error: 'Validity days must be a positive integer.' };
  }
  if (!dataLimit) return { error: 'Data limit is required.' };
  if (!callingBenefits) return { error: 'Calling benefits are required.' };
  if (!smsBenefits) return { error: 'SMS benefits are required.' };
  if (!VALID_CATEGORIES.has(category)) {
    return { error: 'Category must be Popular Plans, Unlimited Plans, Data Plans, or Long Validity Plans.' };
  }
  if (!description) return { error: 'Plan description is required.' };
  if (!['ACTIVE', 'INACTIVE'].includes(status)) return { error: 'Status must be ACTIVE or INACTIVE.' };

  return {
    data: { planName, price, validityDays, dataLimit, callingBenefits, smsBenefits, category, description, status },
  };
}

async function startServer() {
  await initMySqlDatabase();
  const pool = getPool();
  const health = await pingMySql();
  console.log(
    `Connected to MySQL ${health.version} (database: ${health.database}, latency: ${health.latencyMs}ms)`
  );

  const app = express();
  app.use(express.json());
  app.use(attachClaims);

  // ---------------- HEALTH CHECK ----------------
  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      const info = await pingMySql();
      res.json(info);
    })
  );

  // ---------------- AUTH ROUTES ----------------
  app.post(
    '/api/auth/register',
    asyncHandler(async (req, res) => {
      const fullName = String(req.body?.fullName ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const mobileNumber = String(req.body?.mobileNumber ?? '').trim();
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirmPassword ?? '');

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (!MOBILE_REGEX.test(mobileNumber)) {
        res.status(400).json({ error: 'Please enter a valid 10-digit mobile number starting with 6-9.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }
      if (password !== confirmPassword) {
        res.status(400).json({ error: 'Password and confirm password do not match.' });
        return;
      }

      const [existing] = await pool.execute<RowDataPacket[]>(
        'SELECT email, mobile_number FROM subscribers WHERE LOWER(email) = ? OR mobile_number = ? LIMIT 1',
        [email, mobileNumber]
      );
      if (existing.length > 0) {
        const match = existing[0];
        if (String(match.email).toLowerCase() === email) {
          res.status(409).json({ error: 'An account with this email address already exists.' });
        } else {
          res.status(409).json({ error: 'This mobile number is already registered.' });
        }
        return;
      }

      const hash = await bcrypt.hash(password, 10);
      const [insertRes] = await pool.execute<ResultSetHeader>(
        `INSERT INTO subscribers (full_name, email, mobile_number, password, registration_date, status)
         VALUES (?, ?, ?, ?, NOW(), 'ACTIVE')`,
        [fullName, email, mobileNumber, hash]
      );

      const [savedRows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, full_name, email, mobile_number, registration_date, status FROM subscribers WHERE subscriber_id = ?',
        [insertRes.insertId]
      );
      const subscriber = mapSubscriber(savedRows[0]);
      const token = createToken(subscriber.subscriberId, 'SUBSCRIBER', subscriber.email);

      res.status(201).json({
        message: 'Registration completed successfully.',
        token,
        role: 'SUBSCRIBER',
        subscriber,
      });
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req, res) => {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      if (!EMAIL_REGEX.test(email) || !password) {
        res.status(400).json({ error: 'Valid email and password are required.' });
        return;
      }

      const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT * FROM subscribers WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      const row = rows[0];
      if (!row || !(await bcrypt.compare(password, String(row.password)))) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      if (String(row.status).toUpperCase() !== 'ACTIVE') {
        res.status(403).json({ error: `Your subscriber account is currently ${String(row.status).toLowerCase()}.` });
        return;
      }

      const subscriber = mapSubscriber(row);
      const token = createToken(subscriber.subscriberId, 'SUBSCRIBER', subscriber.email);
      res.json({
        message: 'Login successful.',
        token,
        role: 'SUBSCRIBER',
        subscriber,
      });
    })
  );

  app.post(
    '/api/auth/forgot-password',
    asyncHandler(async (req, res) => {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const mobileNumber = String(req.body?.mobileNumber ?? '').trim();
      const newPassword = String(req.body?.newPassword ?? '');

      if (!EMAIL_REGEX.test(email) || !MOBILE_REGEX.test(mobileNumber)) {
        res.status(400).json({ error: 'Valid registered email and 10-digit mobile number are required.' });
        return;
      }
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters long.' });
        return;
      }

      const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, mobile_number FROM subscribers WHERE LOWER(email) = ? LIMIT 1',
        [email]
      );
      const row = rows[0];
      if (!row) {
        res.status(404).json({ error: 'No subscriber found matching that email and mobile number.' });
        return;
      }
      if (String(row.mobile_number) !== mobileNumber) {
        res.status(400).json({ error: 'Mobile number does not match our records for this email.' });
        return;
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await pool.execute('UPDATE subscribers SET password = ? WHERE subscriber_id = ?', [
        hash,
        Number(row.subscriber_id),
      ]);
      res.json({ message: 'Password updated successfully. You can now log in with your new password.' });
    })
  );

  app.get(
    '/api/auth/me',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;

      if (claims.role === 'ADMIN') {
        res.json({ role: 'ADMIN', email: claims.email });
        return;
      }

      const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, full_name, email, mobile_number, registration_date, status FROM subscribers WHERE subscriber_id = ? LIMIT 1',
        [claims.userId]
      );
      if (!rows[0]) {
        res.status(401).json({ error: 'Subscriber session no longer valid.' });
        return;
      }
      res.json({ role: 'SUBSCRIBER', subscriber: mapSubscriber(rows[0]) });
    })
  );

  // ---------------- SUBSCRIBER ROUTES ----------------
  app.get(
    '/api/subscribers',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const search = String(req.query.search ?? '').trim();
      const [rows] = search
        ? await pool.execute<RowDataPacket[]>(
            `SELECT subscriber_id, full_name, email, mobile_number, registration_date, status
             FROM subscribers
             WHERE full_name LIKE ? OR email LIKE ? OR mobile_number LIKE ?
             ORDER BY subscriber_id DESC`,
            [`%${search}%`, `%${search}%`, `%${search}%`]
          )
        : await pool.execute<RowDataPacket[]>(
            `SELECT subscriber_id, full_name, email, mobile_number, registration_date, status
             FROM subscribers
             ORDER BY subscriber_id DESC`
          );
      res.json(rows.map(mapSubscriber));
    })
  );

  app.get(
    '/api/subscribers/:id',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;
      const id = Number(req.params.id);
      if (claims.role !== 'ADMIN' && claims.userId !== id) {
        res.status(403).json({ error: 'You do not have permission to access this subscriber record.' });
        return;
      }
      const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, full_name, email, mobile_number, registration_date, status FROM subscribers WHERE subscriber_id = ? LIMIT 1',
        [id]
      );
      if (!rows[0]) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      res.json(mapSubscriber(rows[0]));
    })
  );

  app.put(
    '/api/subscribers/:id',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;
      const id = Number(req.params.id);
      if (claims.role !== 'ADMIN' && claims.userId !== id) {
        res.status(403).json({ error: 'You do not have permission to modify this subscriber record.' });
        return;
      }

      const [existingRows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, full_name, email, mobile_number, registration_date, status FROM subscribers WHERE subscriber_id = ? LIMIT 1',
        [id]
      );
      const existing = existingRows[0];
      if (!existing) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }

      const fullName = String(req.body?.fullName ?? existing.full_name).trim();
      const mobileNumber = String(req.body?.mobileNumber ?? existing.mobile_number).trim();
      const status =
        claims.role === 'ADMIN'
          ? String(req.body?.status ?? existing.status).trim().toUpperCase()
          : String(existing.status);

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Full name must be at least 2 characters.' });
        return;
      }
      if (!MOBILE_REGEX.test(mobileNumber)) {
        res.status(400).json({ error: 'Mobile number must be a valid 10-digit number.' });
        return;
      }
      if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
        res.status(400).json({ error: 'Status must be ACTIVE, INACTIVE, or SUSPENDED.' });
        return;
      }

      if (mobileNumber !== String(existing.mobile_number)) {
        const [conflict] = await pool.execute<RowDataPacket[]>(
          'SELECT subscriber_id FROM subscribers WHERE mobile_number = ? AND subscriber_id != ? LIMIT 1',
          [mobileNumber, id]
        );
        if (conflict.length > 0) {
          res.status(409).json({ error: 'Mobile number is already assigned to another subscriber.' });
          return;
        }
      }

      await pool.execute(
        'UPDATE subscribers SET full_name = ?, mobile_number = ?, status = ? WHERE subscriber_id = ?',
        [fullName, mobileNumber, status, id]
      );

      const [updatedRows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, full_name, email, mobile_number, registration_date, status FROM subscribers WHERE subscriber_id = ? LIMIT 1',
        [id]
      );
      res.json(mapSubscriber(updatedRows[0]));
    })
  );

  app.delete(
    '/api/subscribers/:id',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const id = Number(req.params.id);
      const [result] = await pool.execute<ResultSetHeader>('DELETE FROM subscribers WHERE subscriber_id = ?', [id]);
      if (result.affectedRows === 0) {
        res.status(404).json({ error: 'Subscriber not found.' });
        return;
      }
      res.json({ message: 'Subscriber deleted successfully.' });
    })
  );

  // ---------------- PLANS ROUTES ----------------
  app.get(
    '/api/plans',
    asyncHandler(async (req, res) => {
      const category = String(req.query.category ?? '').trim();
      const search = String(req.query.search ?? '').trim();
      const includeInactive = req.query.includeInactive === 'true' && req.claims?.role === 'ADMIN';

      let sql = 'SELECT * FROM plans WHERE 1=1';
      const params: (string | number)[] = [];
      if (!includeInactive) {
        sql += " AND status = 'ACTIVE'";
      }
      if (category && category.toUpperCase() !== 'ALL') {
        sql += ' AND category = ?';
        params.push(category);
      }
      if (search) {
        sql += ' AND (plan_name LIKE ? OR description LIKE ? OR data_limit LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      sql += ' ORDER BY price ASC, plan_id ASC';

      const [rows] = await pool.execute<RowDataPacket[]>(sql, params);
      res.json(rows.map(mapPlan));
    })
  );

  app.get(
    '/api/plans/:id',
    asyncHandler(async (req, res) => {
      const [rows] = await pool.execute<RowDataPacket[]>('SELECT * FROM plans WHERE plan_id = ? LIMIT 1', [
        Number(req.params.id),
      ]);
      if (!rows[0]) {
        res.status(404).json({ error: 'Recharge plan not found.' });
        return;
      }
      res.json(mapPlan(rows[0]));
    })
  );

  app.post(
    '/api/plans',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const validated = validatePlanBody(req.body ?? {});
      if ('error' in validated) {
        res.status(400).json({ error: validated.error });
        return;
      }
      const p = validated.data;
      const [result] = await pool.execute<ResultSetHeader>(
        `INSERT INTO plans (plan_name, price, validity_days, data_limit, calling_benefits, sms_benefits, category, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.planName, p.price, p.validityDays, p.dataLimit, p.callingBenefits, p.smsBenefits, p.category, p.description, p.status]
      );

      const [savedRows] = await pool.execute<RowDataPacket[]>('SELECT * FROM plans WHERE plan_id = ? LIMIT 1', [
        result.insertId,
      ]);
      res.status(201).json(mapPlan(savedRows[0]));
    })
  );

  app.put(
    '/api/plans/:id',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const id = Number(req.params.id);
      const validated = validatePlanBody(req.body ?? {});
      if ('error' in validated) {
        res.status(400).json({ error: validated.error });
        return;
      }
      const p = validated.data;
      const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE plans
         SET plan_name = ?, price = ?, validity_days = ?, data_limit = ?, calling_benefits = ?, sms_benefits = ?, category = ?, description = ?, status = ?
         WHERE plan_id = ?`,
        [
          p.planName,
          p.price,
          p.validityDays,
          p.dataLimit,
          p.callingBenefits,
          p.smsBenefits,
          p.category,
          p.description,
          p.status,
          id,
        ]
      );

      if (result.affectedRows === 0) {
        res.status(404).json({ error: 'Recharge plan not found.' });
        return;
      }
      const [updatedRows] = await pool.execute<RowDataPacket[]>('SELECT * FROM plans WHERE plan_id = ? LIMIT 1', [id]);
      res.json(mapPlan(updatedRows[0]));
    })
  );

  app.delete(
    '/api/plans/:id',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const id = Number(req.params.id);
      try {
        const [result] = await pool.execute<ResultSetHeader>('DELETE FROM plans WHERE plan_id = ?', [id]);
        if (result.affectedRows === 0) {
          res.status(404).json({ error: 'Recharge plan not found.' });
          return;
        }
        res.json({ message: 'Recharge plan deleted successfully.' });
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code === 'ER_ROW_IS_REFERENCED_2') {
          res.status(409).json({
            error: 'Cannot delete plan because recharge transactions reference it. Mark it INACTIVE instead.',
          });
          return;
        }
        throw err;
      }
    })
  );

  // ---------------- RECHARGE ROUTES ----------------
  app.post(
    '/api/recharge',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;
      if (claims.role !== 'SUBSCRIBER') {
        res.status(403).json({ error: 'Please log in as a subscriber to perform a recharge.' });
        return;
      }

      const planId = Number(req.body?.planId);
      const mobileNumber = String(req.body?.mobileNumber ?? '').trim();
      const paymentMethod = String(req.body?.paymentMethod ?? '').trim();

      if (!Number.isInteger(planId) || planId <= 0) {
        res.status(400).json({ error: 'Please select a valid recharge plan.' });
        return;
      }
      if (!MOBILE_REGEX.test(mobileNumber)) {
        res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
        return;
      }
      if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
        res.status(400).json({ error: 'Please select a valid simulated payment method.' });
        return;
      }

      const [subRows] = await pool.execute<RowDataPacket[]>(
        'SELECT subscriber_id, status FROM subscribers WHERE subscriber_id = ? LIMIT 1',
        [claims.userId]
      );
      const subscriber = subRows[0];
      if (!subscriber) {
        res.status(404).json({ error: 'Subscriber account not found.' });
        return;
      }
      if (String(subscriber.status).toUpperCase() !== 'ACTIVE') {
        res.status(403).json({ error: 'Subscriber account must be ACTIVE to perform a recharge.' });
        return;
      }

      const [planRows] = await pool.execute<RowDataPacket[]>(
        'SELECT plan_id, price, validity_days, status FROM plans WHERE plan_id = ? LIMIT 1',
        [planId]
      );
      const plan = planRows[0];
      if (!plan) {
        res.status(404).json({ error: 'Selected recharge plan not found.' });
        return;
      }
      if (String(plan.status).toUpperCase() !== 'ACTIVE') {
        res.status(400).json({ error: 'Selected recharge plan is not active.' });
        return;
      }

      const conn = await pool.getConnection();
      let insertedId = 0;
      try {
        await conn.beginTransaction();
        await conn.execute(
          "UPDATE recharges SET recharge_status = 'COMPLETED' WHERE subscriber_id = ? AND mobile_number = ? AND recharge_status = 'ACTIVE'",
          [claims.userId, mobileNumber]
        );

        const [insertRes] = await conn.execute<ResultSetHeader>(
          `INSERT INTO recharges
             (subscriber_id, plan_id, mobile_number, recharge_amount, recharge_date, expiry_date, payment_method, payment_status, recharge_status)
           VALUES (?, ?, ?, ?, NOW(), DATE_ADD(CURDATE(), INTERVAL ? DAY), ?, 'PAID', 'ACTIVE')`,
          [claims.userId, planId, mobileNumber, Number(plan.price), Number(plan.validity_days), paymentMethod]
        );

        insertedId = insertRes.insertId;
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }

      const [createdRows] = await pool.execute<RowDataPacket[]>(
        `SELECT r.*, p.plan_name, s.full_name AS subscriber_name
         FROM recharges r
         INNER JOIN plans p ON r.plan_id = p.plan_id
         INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id
         WHERE r.recharge_id = ? LIMIT 1`,
        [insertedId]
      );
      res.status(201).json(mapRecharge(createdRows[0]));
    })
  );

  app.get(
    '/api/recharge/history/:subscriberId',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;
      const subscriberId = Number(req.params.subscriberId);
      if (claims.role !== 'ADMIN' && claims.userId !== subscriberId) {
        res.status(403).json({ error: 'You can only view your own recharge history.' });
        return;
      }

      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT r.*, p.plan_name, s.full_name AS subscriber_name
         FROM recharges r
         INNER JOIN plans p ON r.plan_id = p.plan_id
         INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id
         WHERE r.subscriber_id = ?
         ORDER BY r.recharge_date DESC, r.recharge_id DESC`,
        [subscriberId]
      );
      res.json(rows.map(mapRecharge));
    })
  );

  app.get(
    '/api/recharge/:id',
    asyncHandler(async (req, res) => {
      const claims = requireAuth(req, res);
      if (!claims) return;
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT r.*, p.plan_name, s.full_name AS subscriber_name
         FROM recharges r
         INNER JOIN plans p ON r.plan_id = p.plan_id
         INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id
         WHERE r.recharge_id = ? LIMIT 1`,
        [Number(req.params.id)]
      );
      const row = rows[0];
      if (!row) {
        res.status(404).json({ error: 'Recharge transaction not found.' });
        return;
      }
      if (claims.role !== 'ADMIN' && claims.userId !== Number(row.subscriber_id)) {
        res.status(403).json({ error: 'You do not have permission to view this transaction.' });
        return;
      }
      res.json(mapRecharge(row));
    })
  );

  // ---------------- ADMIN ROUTES ----------------
  app.get(
    '/api/admin/status',
    asyncHandler(async (_req, res) => {
      const configuredEnv = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
      const [rows] = await pool.execute<RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM admin_credentials');
      res.json({ requiresInitialSetup: !configuredEnv && Number(rows[0]?.cnt ?? 0) === 0 });
    })
  );

  app.post(
    '/api/admin/setup',
    asyncHandler(async (req, res) => {
      if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim()) {
        res.status(409).json({ error: 'Administrator credentials are already configured via environment.' });
        return;
      }
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      if (!EMAIL_REGEX.test(email)) {
        res.status(400).json({ error: 'Please enter a valid administrator email.' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Administrator password must be at least 8 characters long.' });
        return;
      }
      const [existing] = await pool.execute<RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM admin_credentials');
      if (Number(existing[0]?.cnt ?? 0) > 0) {
        res.status(409).json({ error: 'Administrator account has already been claimed.' });
        return;
      }

      const hash = await bcrypt.hash(password, 10);
      await pool.execute('INSERT INTO admin_credentials (admin_email, password_hash) VALUES (?, ?)', [email, hash]);
      const token = createToken(0, 'ADMIN', email);
      res.status(201).json({
        message: 'Administrator account created successfully.',
        token,
        role: 'ADMIN',
        email,
      });
    })
  );

  app.post(
    '/api/admin/login',
    asyncHandler(async (req, res) => {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      if (!EMAIL_REGEX.test(email) || !password) {
        res.status(400).json({ error: 'Valid administrator email and password are required.' });
        return;
      }

      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        if (password !== envPasscode) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
        const token = createToken(0, 'ADMIN', email);
        res.json({ message: 'Administrator login successful.', token, role: 'ADMIN', email });
        return;
      }

      const [rows] = await pool.execute<RowDataPacket[]>(
        'SELECT * FROM admin_credentials WHERE LOWER(admin_email) = ? LIMIT 1',
        [email]
      );
      const adminRow = rows[0];
      if (!adminRow || !(await bcrypt.compare(password, String(adminRow.password_hash)))) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      const token = createToken(0, 'ADMIN', email);
      res.json({ message: 'Administrator login successful.', token, role: 'ADMIN', email });
    })
  );

  app.get(
    '/api/admin/dashboard',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const [statsRows] = await pool.execute<RowDataPacket[]>(`
        SELECT
          (SELECT COUNT(*) FROM subscribers) AS totalSubscribers,
          (SELECT COUNT(*) FROM subscribers WHERE status = 'ACTIVE') AS activeSubscribers,
          (SELECT COUNT(*) FROM plans) AS totalPlans,
          (SELECT COUNT(*) FROM plans WHERE status = 'ACTIVE') AS activePlans,
          (SELECT COUNT(*) FROM recharges) AS totalRecharges,
          (SELECT COUNT(*) FROM recharges WHERE recharge_status = 'ACTIVE') AS activeRecharges,
          (SELECT COALESCE(SUM(recharge_amount), 0) FROM recharges WHERE payment_status = 'PAID') AS totalRechargeAmount
      `);
      const stats = statsRows[0];

      const [categoryRows] = await pool.execute<RowDataPacket[]>(`
        SELECT p.category, COUNT(r.recharge_id) AS count, COALESCE(SUM(r.recharge_amount), 0) AS revenue
        FROM plans p
        LEFT JOIN recharges r ON p.plan_id = r.plan_id AND r.payment_status = 'PAID'
        GROUP BY p.category
        ORDER BY revenue DESC, count DESC
      `);

      res.json({
        totalSubscribers: Number(stats.totalSubscribers),
        activeSubscribers: Number(stats.activeSubscribers),
        totalPlans: Number(stats.totalPlans),
        activePlans: Number(stats.activePlans),
        totalRecharges: Number(stats.totalRecharges),
        activeRecharges: Number(stats.activeRecharges),
        totalRechargeAmount: Number(stats.totalRechargeAmount),
        categoryBreakdown: categoryRows.map((c) => ({
          category: String(c.category),
          count: Number(c.count),
          revenue: Number(c.revenue),
        })),
      });
    })
  );

  app.get(
    '/api/admin/subscribers',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const search = String(req.query.search ?? '').trim();
      const [rows] = search
        ? await pool.execute<RowDataPacket[]>(
            `SELECT subscriber_id, full_name, email, mobile_number, registration_date, status
             FROM subscribers
             WHERE full_name LIKE ? OR email LIKE ? OR mobile_number LIKE ?
             ORDER BY subscriber_id DESC`,
            [`%${search}%`, `%${search}%`, `%${search}%`]
          )
        : await pool.execute<RowDataPacket[]>(
            `SELECT subscriber_id, full_name, email, mobile_number, registration_date, status
             FROM subscribers
             ORDER BY subscriber_id DESC`
          );
      res.json(rows.map(mapSubscriber));
    })
  );

  app.get(
    '/api/admin/recharges',
    asyncHandler(async (req, res) => {
      if (!requireAdmin(req, res)) return;
      const search = String(req.query.search ?? '').trim();
      const sql = `
        SELECT r.*, p.plan_name, s.full_name AS subscriber_name
        FROM recharges r
        INNER JOIN plans p ON r.plan_id = p.plan_id
        INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id
        ${
          search
            ? 'WHERE r.mobile_number LIKE ? OR p.plan_name LIKE ? OR s.full_name LIKE ? OR CAST(r.recharge_id AS CHAR) LIKE ?'
            : ''
        }
        ORDER BY r.recharge_date DESC, r.recharge_id DESC
      `;
      const [rows] = search
        ? await pool.execute<RowDataPacket[]>(sql, [`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`])
        : await pool.execute<RowDataPacket[]>(sql);
      res.json(rows.map(mapRecharge));
    })
  );

  // Global API error handler
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api')) {
      next(err);
      return;
    }
    console.error('API Error:', err);
    const code = (err as { code?: string })?.code;
    if (code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'A duplicate record already exists in MySQL.' });
      return;
    }
    res.status(500).json({ error: 'Internal server error while accessing MySQL database.' });
  });

  // ---------------- VITE / STATIC SERVING ----------------
  const hasSrcEntry = fs.existsSync(path.resolve(process.cwd(), 'src', 'main.tsx'));
  if (process.env.NODE_ENV !== 'production' && hasSrcEntry) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RechargeHub server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server with mandatory MySQL storage:', err instanceof Error ? err.message : err);
  console.error(
    `Verify MySQL 8.0 is running at ${MYSQL_CONFIG.host}:${MYSQL_CONFIG.port} and check MYSQL_USERNAME / MYSQL_PASSWORD in .env.`
  );
  process.exit(1);
});
