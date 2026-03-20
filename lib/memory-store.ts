import { randomUUID } from "crypto";
import { buildPricing } from "@/lib/pricing";
import { buildSubjectLine } from "@/lib/subject";
import type { CreateServiceInput, EventType, ServiceEvent, ServiceRecord } from "@/lib/types";

type RuntimeStore = {
  records: Map<string, ServiceRecord>;
  shortLinks: Map<string, string>;
};

const globalStore = globalThis as typeof globalThis & { __ghostserveStore?: RuntimeStore };

if (!globalStore.__ghostserveStore) {
  globalStore.__ghostserveStore = {
    records: new Map<string, ServiceRecord>(),
    shortLinks: new Map<string, string>()
  };
}

const records = globalStore.__ghostserveStore.records;
const shortLinks = globalStore.__ghostserveStore.shortLinks;

function nowIso() {
  return new Date().toISOString();
}

function addEvent(
  record: ServiceRecord,
  type: EventType,
  meta: Partial<Omit<ServiceEvent, "id" | "serviceId" | "type" | "timestamp">> = {}
) {
  const event: ServiceEvent = {
    id: randomUUID(),
    serviceId: record.id,
    type,
    timestamp: nowIso(),
    ...meta
  };

  record.events.push(event);
  record.updatedAt = event.timestamp;

  if (type === "sent" || type === "delivered" || type === "opened" || type === "clicked") {
    record.status = type;
  }
}

export function createService(input: CreateServiceInput): ServiceRecord {
  const createdAt = nowIso();
  const reportReadyAt = new Date(Date.now() + 8 * 60 * 1000).toISOString();
  const pricing = buildPricing(input.channels, input.ironcladReport);

  const record: ServiceRecord = {
    id: randomUUID(),
    attorneyEmail: input.attorneyEmail,
    caseName: input.caseName,
    subjectLine: input.subjectLine?.trim() || buildSubjectLine(input.recipientName),
    recipientName: input.recipientName,
    recipientEmail: input.recipientEmail,
    recipientPhone: input.recipientPhone,
    channels: input.channels,
    subpoenaText: input.subpoenaText,
    subpoenaFileName: input.subpoenaFileName,
    trackingEnabled: input.trackingEnabled,
    ironcladReport: input.ironcladReport,
    pricing,
    paymentStatus: "unpaid",
    status: "draft",
    reportReadyAt,
    createdAt,
    updatedAt: createdAt,
    events: []
  };

  addEvent(record, "queued");

  if (record.trackingEnabled) {
    const token = randomUUID().slice(0, 8);
    shortLinks.set(token, record.id);
    record.shortToken = token;
  }

  records.set(record.id, record);
  return record;
}

export function markServiceDispatched(serviceId: string) {
  const record = records.get(serviceId);
  if (!record) return;

  const hasSent = record.events.some((item) => item.type === "sent");
  const hasDelivered = record.events.some((item) => item.type === "delivered");

  if (!hasSent) addEvent(record, "sent");
  if (!hasDelivered) addEvent(record, "delivered");
}

export function listServices(): ServiceRecord[] {
  return Array.from(records.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getService(id: string): ServiceRecord | undefined {
  return records.get(id);
}

export function getServiceByShortToken(token: string): ServiceRecord | undefined {
  const serviceId = shortLinks.get(token);
  if (!serviceId) return undefined;
  return records.get(serviceId);
}

export function registerOpen(serviceId: string, meta: Partial<ServiceEvent>) {
  const record = records.get(serviceId);
  if (!record || !record.trackingEnabled) return;

  addEvent(record, "opened", {
    ipAddress: meta.ipAddress,
    city: meta.city,
    postalCode: meta.postalCode,
    userAgent: meta.userAgent,
    device: meta.device,
    os: meta.os
  });
}

export function registerClick(serviceId: string, meta: Partial<ServiceEvent>) {
  const record = records.get(serviceId);
  if (!record || !record.trackingEnabled) return;

  addEvent(record, "clicked", {
    ipAddress: meta.ipAddress,
    city: meta.city,
    postalCode: meta.postalCode,
    userAgent: meta.userAgent,
    device: meta.device,
    os: meta.os
  });
}

export function registerReminder(serviceId: string) {
  const record = records.get(serviceId);
  if (!record) return;
  addEvent(record, "reminder_scheduled");
}

export function setCheckoutSession(serviceId: string, sessionId: string) {
  const record = records.get(serviceId);
  if (!record) return;

  record.stripeCheckoutSessionId = sessionId;
  record.paymentStatus = "pending";
  record.updatedAt = nowIso();
}

export function markServicePaid(serviceId: string, sessionId?: string) {
  const record = records.get(serviceId);
  if (!record) return;

  record.paymentStatus = "paid";
  record.paidAt = nowIso();
  if (sessionId) record.stripeCheckoutSessionId = sessionId;
  record.updatedAt = nowIso();
}
