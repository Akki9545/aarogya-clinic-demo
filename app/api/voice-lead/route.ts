/**
 * Webhook receiver + read/update/delete API for AI Voice Agent leads.
 *
 * The local voice agent (default `http://127.0.0.1:8000`) POSTs a
 * standardized payload; when `VOICE_AGENT_WEBHOOK_SECRET` is set we
 * verify `X-Webhook-Signature` (HMAC-SHA256 of the raw request text),
 * persist to `data/voice-leads.json` (dedup by `lead_id`), and expose
 * a small read/update/delete surface for the Admin Console.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { normalizeVoiceLeadInput, type VoiceLeadRecord } from "@/lib/voiceLeads";

/** Project-relative path to the voice-leads JSON store. */
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "voice-leads.json");

/** Read the JSON store, returning an empty array on first run or corrupt file. */
async function readLeads(): Promise<VoiceLeadRecord[]> {
  try {
    const raw = await readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return parsed as VoiceLeadRecord[];
  } catch {
    // Missing or corrupt file: start fresh.
  }
  return [];
}

/**
 * Atomically persist the JSON store: write a temp file and rename so a
 * concurrent webhook retry never observes a half-written file.
 */
async function writeLeads(leads: VoiceLeadRecord[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(leads, null, 2), "utf-8");
  await rename(tmp, DATA_FILE);
}

/**
 * Verify the `X-Webhook-Signature` header against the raw request text.
 * Accepts either a bare hex digest or the `sha256=<hex>` prefixed form.
 * Uses `timingSafeEqual` so response time leaks nothing about the digest.
 * Returns true when no secret is configured (quick local testing).
 */
function verifySignature(
  rawText: string,
  signature: string | null,
  secret: string,
): boolean {
  if (secret === "") return true;
  if (signature === null || signature.trim() === "") return false;

  const expected = createHmac("sha256", secret)
    .update(rawText, "utf-8")
    .digest("hex");
  const given = signature.trim().toLowerCase();
  const normalized = given.startsWith("sha256=")
    ? given.slice(7)
    : given;

  if (normalized.length !== expected.length) return false;
  return timingSafeEqual(
    Buffer.from(expected, "hex"),
    Buffer.from(normalized, "hex"),
  );
}

/**
 * POST /api/voice-lead — receive a lead from the voice agent.
 * Returns 200 `{ ok: true, id, duplicate }` on success,
 * 400 on an invalid payload, 401 on a bad/missing signature.
 */
export async function POST(request: Request): Promise<Response> {
  // Read the raw text first — HMAC verification needs the exact bytes.
  const rawText = await request.text();
  const secret = process.env.VOICE_AGENT_WEBHOOK_SECRET ?? "";

  if (!verifySignature(rawText, request.headers.get("x-webhook-signature"), secret)) {
    return Response.json({ ok: false, error: "invalid signature" }, { status: 401 });
  }

  const record = parsePayload(rawText, new Date().toISOString());
  if (record === null) {
    return Response.json(
      { ok: false, error: "invalid payload: missing lead_id or bad JSON" },
      { status: 400 },
    );
  }

  const leads = await readLeads();
  const isDuplicate = leads.some((l) => l.lead_id === record.lead_id);
  if (!isDuplicate) {
    leads.unshift(record);
    await writeLeads(leads);
  }

  return Response.json({ ok: true, id: record.lead_id, duplicate: isDuplicate });
}

/** Parse + sanitize the standardized payload; returns null when unusable. */
function parsePayload(
  rawText: string,
  fallbackCreatedAt: string,
): VoiceLeadRecord | null {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    return normalizeVoiceLeadInput(parsed as Record<string, unknown>, fallbackCreatedAt);
  } catch {
    return null;
  }
}

/**
 * GET /api/voice-lead — return all leads, newest first, with status counts.
 */
export async function GET(): Promise<Response> {
  const leads = await readLeads();
  leads.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));

  const counts = {
    total: leads.length,
    new: leads.filter((l) => l.status === "new").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    converted: leads.filter((l) => l.status === "converted").length,
  };

  return Response.json({ leads, counts });
}

/**
 * PATCH /api/voice-lead — update a lead's workflow status.
 * Body: `{ lead_id: string, status: "new" | "contacted" | "converted" }`
 */
export async function PATCH(request: Request): Promise<Response> {
  let body: { lead_id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "bad request" }, { status: 400 });
  }

  const leadId = typeof body.lead_id === "string" ? body.lead_id.trim() : "";
  const status =
    body.status === "new" || body.status === "contacted" || body.status === "converted"
      ? body.status
      : null;

  if (leadId === "" || status === null) {
    return Response.json(
      { ok: false, error: "lead_id and a valid status are required" },
      { status: 400 },
    );
  }

  const leads = await readLeads();
  const found = leads.find((l) => l.lead_id === leadId);
  if (found === undefined) {
    return Response.json({ ok: false, error: "lead not found" }, { status: 404 });
  }
  found.status = status;
  await writeLeads(leads);
  return Response.json({ ok: true, id: leadId, status });
}

/**
 * DELETE /api/voice-lead?id=<lead_id> — remove a single lead.
 */
export async function DELETE(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const leadId = url.searchParams.get("id") ?? "";
  if (leadId === "") {
    return Response.json({ ok: false, error: "?id= is required" }, { status: 400 });
  }

  const leads = await readLeads();
  const remaining = leads.filter((l) => l.lead_id !== leadId);
  if (remaining.length === leads.length) {
    return Response.json({ ok: false, error: "lead not found" }, { status: 404 });
  }
  await writeLeads(remaining);
  return Response.json({ ok: true, id: leadId });
}
