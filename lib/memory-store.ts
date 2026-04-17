import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { dirname, resolve } from "path";
import { buildPricing } from "@/lib/pricing";
import { buildSubjectLine } from "@/lib/subject";
import type { CreateServiceInput, EventType, ServiceEvent, ServiceRecord, ServiceStatus } from "@/lib/types";

type ServiceRow = {
  id: string;
  owner_email: string;
  attorney_email: string;
  case_name: string;
  subject_line: string;
  short_token: string | null;
  recipient_name: string;
  recipient_email: string | null;
  recipient_phone: string | null;
  channels_json: string;
  subpoena_text: string | null;
  subpoena_file_name: string | null;
  tracking_enabled: number;
  ironclad_report: number;
  email_cents: number;
  sms_cents: number;
  report_cents: number;
  total_cents: number;
  currency: string;
  payment_status: "unpaid" | "pending" | "paid";
  stripe_checkout_session_id: string | null;
  paid_at: string | null;
  status: ServiceStatus;
  report_ready_at: string;
  created_at: string;
  updated_at: string;
};

type EventRow = {
  id: string;
  service_id: string;
  type: EventType;
  timestamp: string;
  ip_address: string | null;
  city: string | null;
  postal_code: string | null;
  user_agent: string | null;
  device: string | null;
  os: string | null;
};

let dbInstance: Database.Database | null = null;

function sqlitePath() {
  const configuredPath = process.env.SQLITE_PATH || "data/ghostserve.db";
  return resolve(process.cwd(), configuredPath);
}

function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = sqlitePath();
  mkdirSync(dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      owner_email TEXT NOT NULL,
      attorney_email TEXT NOT NULL,
      case_name TEXT NOT NULL,
      subject_line TEXT NOT NULL,
      short_token TEXT UNIQUE,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT,
      recipient_phone TEXT,
      channels_json TEXT NOT NULL,
      subpoena_text TEXT,
      subpoena_file_name TEXT,
      tracking_enabled INTEGER NOT NULL,
      ironclad_report INTEGER NOT NULL,
      email_cents INTEGER NOT NULL,
      sms_cents INTEGER NOT NULL,
      report_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      currency TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      stripe_checkout_session_id TEXT,
      paid_at TEXT,
      status TEXT NOT NULL,
      report_ready_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_events (
      id TEXT PRIMARY KEY,
      service_id TEXT NOT NULL,
      type TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      ip_address TEXT,
      city TEXT,
      postal_code TEXT,
      user_agent TEXT,
      device TEXT,
      os TEXT,
      FOREIGN KEY(service_id) REFERENCES services(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_services_owner_created_at
      ON services(owner_email, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_services_short_token
      ON services(short_token);

    CREATE INDEX IF NOT EXISTS idx_service_events_service_timestamp
      ON service_events(service_id, timestamp ASC);
  `);

  dbInstance = db;
  return db;
}

function nowIso() {
  return new Date().toISOString();
}

function nextStatusForEvent(type: EventType): ServiceStatus | null {
  if (type === "sent" || type === "delivered" || type === "opened" || type === "clicked") {
    return type;
  }
  return null;
}

function mapEventRow(row: EventRow): ServiceEvent {
  return {
    id: row.id,
    serviceId: row.service_id,
    type: row.type,
    timestamp: row.timestamp,
    ipAddress: row.ip_address || undefined,
    city: row.city || undefined,
    postalCode: row.postal_code || undefined,
    userAgent: row.user_agent || undefined,
    device: row.device || undefined,
    os: row.os || undefined
  };
}

function readEvents(serviceId: string): ServiceEvent[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
        SELECT
          id,
          service_id,
          type,
          timestamp,
          ip_address,
          city,
          postal_code,
          user_agent,
          device,
          os
        FROM service_events
        WHERE service_id = ?
        ORDER BY timestamp ASC, rowid ASC
      `
    )
    .all(serviceId) as EventRow[];

  return rows.map(mapEventRow);
}

function parseChannels(channelsJson: string): Array<"email" | "sms"> {
  try {
    const parsed = JSON.parse(channelsJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is "email" | "sms" => item === "email" || item === "sms");
  } catch {
    return [];
  }
}

function mapServiceRow(row: ServiceRow): ServiceRecord {
  return {
    id: row.id,
    ownerEmail: row.owner_email,
    attorneyEmail: row.attorney_email,
    caseName: row.case_name,
    subjectLine: row.subject_line,
    shortToken: row.short_token || undefined,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email || undefined,
    recipientPhone: row.recipient_phone || undefined,
    channels: parseChannels(row.channels_json),
    subpoenaText: row.subpoena_text || undefined,
    subpoenaFileName: row.subpoena_file_name || undefined,
    trackingEnabled: Boolean(row.tracking_enabled),
    ironcladReport: Boolean(row.ironclad_report),
    pricing: {
      emailCents: row.email_cents,
      smsCents: row.sms_cents,
      reportCents: row.report_cents,
      totalCents: row.total_cents,
      currency: row.currency === "usd" ? "usd" : "usd"
    },
    paymentStatus: row.payment_status,
    stripeCheckoutSessionId: row.stripe_checkout_session_id || undefined,
    paidAt: row.paid_at || undefined,
    status: row.status,
    reportReadyAt: row.report_ready_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    events: readEvents(row.id)
  };
}

function readServiceById(id: string, ownerEmail?: string): ServiceRecord | undefined {
  const db = getDb();
  const row = ownerEmail
    ? (db
        .prepare(
          `
            SELECT *
            FROM services
            WHERE id = ? AND owner_email = ?
            LIMIT 1
          `
        )
        .get(id, ownerEmail) as ServiceRow | undefined)
    : (db
        .prepare(
          `
            SELECT *
            FROM services
            WHERE id = ?
            LIMIT 1
          `
        )
        .get(id) as ServiceRow | undefined);

  if (!row) return undefined;
  return mapServiceRow(row);
}

function addEvent(
  serviceId: string,
  type: EventType,
  meta: Partial<Omit<ServiceEvent, "id" | "serviceId" | "type" | "timestamp">> = {},
  db = getDb()
) {
  const timestamp = nowIso();

  db.prepare(
    `
      INSERT INTO service_events (
        id,
        service_id,
        type,
        timestamp,
        ip_address,
        city,
        postal_code,
        user_agent,
        device,
        os
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
  ).run(
    randomUUID(),
    serviceId,
    type,
    timestamp,
    meta.ipAddress || null,
    meta.city || null,
    meta.postalCode || null,
    meta.userAgent || null,
    meta.device || null,
    meta.os || null
  );

  const status = nextStatusForEvent(type);

  if (status) {
    db.prepare(
      `
        UPDATE services
        SET status = ?, updated_at = ?
        WHERE id = ?
      `
    ).run(status, timestamp, serviceId);
    return;
  }

  db.prepare(
    `
      UPDATE services
      SET updated_at = ?
      WHERE id = ?
    `
  ).run(timestamp, serviceId);
}

function hasEvent(serviceId: string, type: EventType): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `
        SELECT 1
        FROM service_events
        WHERE service_id = ? AND type = ?
        LIMIT 1
      `
    )
    .get(serviceId, type) as { 1: number } | undefined;

  return Boolean(row);
}

export function createService(input: CreateServiceInput, ownerEmail: string): ServiceRecord {
  const db = getDb();
  const id = randomUUID();
  const createdAt = nowIso();
  const reportReadyAt = new Date(Date.now() + 8 * 60 * 1000).toISOString();
  const subjectLine = input.subjectLine?.trim() || buildSubjectLine(input.recipientName);
  const pricing = buildPricing(input.channels, input.ironcladReport);
  const shortToken = input.trackingEnabled ? randomUUID().slice(0, 8) : null;

  const write = db.transaction(() => {
    db.prepare(
      `
        INSERT INTO services (
          id,
          owner_email,
          attorney_email,
          case_name,
          subject_line,
          short_token,
          recipient_name,
          recipient_email,
          recipient_phone,
          channels_json,
          subpoena_text,
          subpoena_file_name,
          tracking_enabled,
          ironclad_report,
          email_cents,
          sms_cents,
          report_cents,
          total_cents,
          currency,
          payment_status,
          stripe_checkout_session_id,
          paid_at,
          status,
          report_ready_at,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    ).run(
      id,
      ownerEmail,
      input.attorneyEmail,
      input.caseName,
      subjectLine,
      shortToken,
      input.recipientName,
      input.recipientEmail || null,
      input.recipientPhone || null,
      JSON.stringify(input.channels),
      input.subpoenaText || null,
      input.subpoenaFileName || null,
      input.trackingEnabled ? 1 : 0,
      input.ironcladReport ? 1 : 0,
      pricing.emailCents,
      pricing.smsCents,
      pricing.reportCents,
      pricing.totalCents,
      pricing.currency,
      "unpaid",
      null,
      null,
      "draft",
      reportReadyAt,
      createdAt,
      createdAt
    );

    addEvent(id, "queued", {}, db);
  });

  write();

  const created = readServiceById(id, ownerEmail);
  if (!created) {
    throw new Error("Unable to create service record.");
  }

  return created;
}

export function markServiceDispatched(serviceId: string) {
  const db = getDb();

  const write = db.transaction(() => {
    if (!hasEvent(serviceId, "sent")) addEvent(serviceId, "sent", {}, db);
    if (!hasEvent(serviceId, "delivered")) addEvent(serviceId, "delivered", {}, db);
  });

  write();
}

export function listServices(ownerEmail: string): ServiceRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `
        SELECT *
        FROM services
        WHERE owner_email = ?
        ORDER BY created_at DESC
      `
    )
    .all(ownerEmail) as ServiceRow[];

  return rows.map(mapServiceRow);
}

export function getService(id: string, ownerEmail?: string): ServiceRecord | undefined {
  return readServiceById(id, ownerEmail);
}

export function getServiceByShortToken(token: string): ServiceRecord | undefined {
  const db = getDb();
  const row = db
    .prepare(
      `
        SELECT *
        FROM services
        WHERE short_token = ?
        LIMIT 1
      `
    )
    .get(token) as ServiceRow | undefined;

  if (!row) return undefined;
  return mapServiceRow(row);
}

export function registerOpen(serviceId: string, meta: Partial<ServiceEvent>) {
  const db = getDb();
  const row = db
    .prepare(
      `
        SELECT tracking_enabled
        FROM services
        WHERE id = ?
        LIMIT 1
      `
    )
    .get(serviceId) as { tracking_enabled: number } | undefined;

  if (!row || !row.tracking_enabled) return;

  addEvent(serviceId, "opened", {
    ipAddress: meta.ipAddress,
    city: meta.city,
    postalCode: meta.postalCode,
    userAgent: meta.userAgent,
    device: meta.device,
    os: meta.os
  });
}

export function registerClick(serviceId: string, meta: Partial<ServiceEvent>) {
  const db = getDb();
  const row = db
    .prepare(
      `
        SELECT tracking_enabled
        FROM services
        WHERE id = ?
        LIMIT 1
      `
    )
    .get(serviceId) as { tracking_enabled: number } | undefined;

  if (!row || !row.tracking_enabled) return;

  addEvent(serviceId, "clicked", {
    ipAddress: meta.ipAddress,
    city: meta.city,
    postalCode: meta.postalCode,
    userAgent: meta.userAgent,
    device: meta.device,
    os: meta.os
  });
}

export function registerReminder(serviceId: string) {
  const existing = getService(serviceId);
  if (!existing) return;
  addEvent(serviceId, "reminder_scheduled");
}

export function setCheckoutSession(serviceId: string, sessionId: string) {
  const db = getDb();
  db.prepare(
    `
      UPDATE services
      SET stripe_checkout_session_id = ?, payment_status = ?, updated_at = ?
      WHERE id = ?
    `
  ).run(sessionId, "pending", nowIso(), serviceId);
}

export function markServicePaid(serviceId: string, sessionId?: string) {
  const db = getDb();
  const paidAt = nowIso();

  if (sessionId) {
    db.prepare(
      `
        UPDATE services
        SET payment_status = ?, paid_at = ?, stripe_checkout_session_id = ?, updated_at = ?
        WHERE id = ?
      `
    ).run("paid", paidAt, sessionId, paidAt, serviceId);
    return;
  }

  db.prepare(
    `
      UPDATE services
      SET payment_status = ?, paid_at = ?, updated_at = ?
      WHERE id = ?
    `
  ).run("paid", paidAt, paidAt, serviceId);
}
