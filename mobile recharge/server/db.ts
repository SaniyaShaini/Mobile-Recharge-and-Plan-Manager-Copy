import mysql, { Pool, RowDataPacket } from 'mysql2/promise';

export const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  database: process.env.MYSQL_DATABASE || 'recharge_manager',
  user: process.env.MYSQL_USERNAME || 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
};

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: MYSQL_CONFIG.host,
      port: MYSQL_CONFIG.port,
      user: MYSQL_CONFIG.user,
      password: MYSQL_CONFIG.password,
      database: MYSQL_CONFIG.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return pool;
}

export async function initMySqlDatabase(): Promise<void> {
  const adminConn = await mysql.createConnection({
    host: MYSQL_CONFIG.host,
    port: MYSQL_CONFIG.port,
    user: MYSQL_CONFIG.user,
    password: MYSQL_CONFIG.password,
  });

  try {
    const safeDbName = MYSQL_CONFIG.database.replace(/`/g, '');
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await adminConn.end();
  }

  const db = getPool();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS subscribers (
      subscriber_id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      mobile_number VARCHAR(20) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      registration_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS plans (
      plan_id INT AUTO_INCREMENT PRIMARY KEY,
      plan_name VARCHAR(150) NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      validity_days INT NOT NULL,
      data_limit VARCHAR(100) NOT NULL,
      calling_benefits VARCHAR(150) NOT NULL,
      sms_benefits VARCHAR(150) NOT NULL,
      category VARCHAR(80) NOT NULL,
      description TEXT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS recharges (
      recharge_id INT AUTO_INCREMENT PRIMARY KEY,
      subscriber_id INT NOT NULL,
      plan_id INT NOT NULL,
      mobile_number VARCHAR(20) NOT NULL,
      recharge_amount DECIMAL(10, 2) NOT NULL,
      recharge_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expiry_date DATE NOT NULL,
      payment_method VARCHAR(80) NOT NULL,
      payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID',
      recharge_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
      CONSTRAINT fk_recharges_subscriber FOREIGN KEY (subscriber_id) REFERENCES subscribers(subscriber_id) ON DELETE CASCADE,
      CONSTRAINT fk_recharges_plan FOREIGN KEY (plan_id) REFERENCES plans(plan_id) ON DELETE RESTRICT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS admin_credentials (
      admin_id INT AUTO_INCREMENT PRIMARY KEY,
      admin_email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [planCountRows] = await db.execute<RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM plans');
  if (Number(planCountRows[0]?.cnt ?? 0) === 0) {
    const defaultPlans = [
      ['Smart Saver 219', 219, 28, '1.5 GB/day', 'Unlimited Calls', '100 SMS/day', 'Popular Plans', 'Everyday value pack with daily 4G/5G data and unlimited voice calling.', 'ACTIVE'],
      ['Daily Value 249', 249, 28, '2 GB/day', 'Unlimited Calls', '100 SMS/day', 'Popular Plans', 'Balanced monthly pack with 2 GB daily 5G data and unlimited voice calling.', 'ACTIVE'],
      ['Super 5G Unlimited 349', 349, 28, '2.5 GB/day', 'Unlimited Calls', '100 SMS/day', 'Unlimited Plans', 'High-speed unlimited 5G data with unlimited local and STD calls.', 'ACTIVE'],
      ['Binge Pro 449', 449, 56, '2 GB/day', 'Unlimited Calls', '100 SMS/day', 'Unlimited Plans', 'Extended 56-day unlimited calling and daily 5G data pack.', 'ACTIVE'],
      ['Turbo Data 149', 149, 28, '18 GB Total', 'No Voice Benefit', 'No SMS Benefit', 'Data Plans', 'High-volume data add-on pack valid for 28 days.', 'ACTIVE'],
      ['Quarterly Saver 749', 749, 84, '2 GB/day', 'Unlimited Calls', '100 SMS/day', 'Long Validity Plans', '84-day quarterly pack with 2 GB daily high-speed data and unlimited calls.', 'ACTIVE'],
      ['Annual Max 3199', 3199, 365, '2.5 GB/day', 'Unlimited Calls', '100 SMS/day', 'Long Validity Plans', 'Full-year worry-free plan with generous daily high-speed data.', 'ACTIVE'],
    ];
    for (const p of defaultPlans) {
      await db.execute(
        `INSERT INTO plans (plan_name, price, validity_days, data_limit, calling_benefits, sms_benefits, category, description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p
      );
    }
  }
}

export async function pingMySql(): Promise<{
  ok: boolean;
  version: string;
  database: string;
  host: string;
  port: number;
  latencyMs: number;
}> {
  const start = performance.now();
  const db = getPool();
  const [rows] = await db.query<RowDataPacket[]>('SELECT VERSION() AS version, DATABASE() AS db');
  const latencyMs = Math.round((performance.now() - start) * 100) / 100;
  return {
    ok: true,
    version: String(rows[0]?.version ?? '8.0'),
    database: String(rows[0]?.db ?? MYSQL_CONFIG.database),
    host: MYSQL_CONFIG.host,
    port: MYSQL_CONFIG.port,
    latencyMs,
  };
}

