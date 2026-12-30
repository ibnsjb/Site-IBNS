import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-ibns-admin-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const ALLOWED_TYPES = new Set(["request", "send"]);
const ACTION_RE = /^[A-Za-z0-9]{1,64}$/;
const PROFILE_ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;

// Leitura pública (zero credenciais no navegador)
const PUBLIC_READ_ACTIONS = new Set([
  "GetCurrentPresentation",
  "GetLyricsPlaylist",
  "GetMediaPlaylist",
  "GetSlideDescriptions",
  "GetCurrentSchedule",
  "GetSchedules",
]);

// Ações administrativas (exigem X-IBNS-Admin-Key)
const ADMIN_HOLYRICS_ACTIONS = new Set([
  "GetTokenInfo",
  "GetHolyricsPlanInfo",
  "GetSyncStatus",
  "GetSongs",
  "GetSong",
  "SearchSong",
  "CreateSong",
  "EditSong",
  "CreateLyrics",
  "EditLyrics",
  "AddToPlaylist",
  "AddLyricsToPlaylist",
  "RemoveFromMediaPlaylist",
  "RemoveFromLyricsPlaylist",
  "SetCurrentSchedule",
  "SetMediaPlaylistItem",
  "SetLyricsPlaylistItem",
  "VideoExists",
  "ImageExists",
  "AudioExists",
  "FileExists",
]);

const CACHE_TTL_MS = 4000;
const MAX_CACHE_SIZE = 50;
const HOLYRICS_TIMEOUT_MS = 8000;
const MAX_AUTH_FAILS = 10;
const MAX_AUTH_MAP_SIZE = 500;
const AUTH_WINDOW_MS = 5 * 60 * 1000;
const PBKDF2_ITERATIONS = 100_000;
const HEX_32_RE = /^[a-f0-9]{32}$/;
const HEX_64_RE = /^[a-f0-9]{64}$/;

interface HolyricsProfileRow {
  id: string;
  label: string;
  api_key: string;
  token: string;
  priority: number;
  enabled: boolean;
  last_status: string | null;
  last_version: string | null;
  last_error: string | null;
  last_checked_at: string | null;
  updated_at: string;
}

const responseCache = new Map<string, { expiresAt: number; payload: Record<string, unknown> }>();
const authFailures = new Map<string, { count: number; resetAt: number }>();

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getSupabaseAdmin() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new Error("Variáveis SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ausentes no runtime.");
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function maskSecret(val: string): string {
  const s = String(val || "");
  if (s.length < 16) return "••••";
  return `${s.slice(0, 3)}••••${s.slice(-3)}`;
}

function sanitizeProfile(row: HolyricsProfileRow) {
  return {
    id: row.id,
    label: row.label,
    api_key_masked: maskSecret(row.api_key),
    token_masked: maskSecret(row.token),
    priority: row.priority,
    enabled: row.enabled,
    last_status: row.last_status,
    last_version: row.last_version,
    last_error: row.last_error,
    last_checked_at: row.last_checked_at,
    updated_at: row.updated_at,
  };
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return toHex(digest);
}

async function hashSecret(secret: string, saltHex?: string): Promise<string> {
  const saltBytes = saltHex
    ? new Uint8Array(saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const salt = saltHex || toHex(saltBytes.buffer);
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    256,
  );
  return `pbkdf2:${PBKDF2_ITERATIONS}:${salt}:${toHex(bits)}`;
}

function getClientIp(req: Request): string {
  const cfIp = (req.headers.get("cf-connecting-ip") || "").trim();
  if (cfIp) return cfIp;
  const realIp = (req.headers.get("x-real-ip") || "").trim();
  if (realIp) return realIp;
  const xff = (req.headers.get("x-forwarded-for") || "").trim();
  if (!xff) return "unknown";
  const parts = xff.split(",").map((p) => p.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "unknown";
}

function setBoundedCache(key: string, payload: Record<string, unknown>): void {
  const now = Date.now();
  if (responseCache.size >= MAX_CACHE_SIZE) {
    for (const [k, v] of responseCache) {
      if (now >= v.expiresAt) responseCache.delete(k);
    }
    while (responseCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = responseCache.keys().next().value;
      if (oldestKey === undefined) break;
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(key, { expiresAt: now + CACHE_TTL_MS, payload });
}

function canonicalizeValue(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(canonicalizeValue);
  if (val && typeof val === "object") {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      sorted[k] = canonicalizeValue((val as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return val;
}

function isRateLimited(ip: string): boolean {
  const entry = authFailures.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    authFailures.delete(ip);
    return false;
  }
  return entry.count >= MAX_AUTH_FAILS;
}

function recordAuthFailure(ip: string): void {
  // shortcut: in-memory isolate rate limit; persist counter in Postgres if multi-region brute-force occurs
  const now = Date.now();
  const entry = authFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    if (authFailures.size >= MAX_AUTH_MAP_SIZE) {
      for (const [k, v] of authFailures) {
        if (now > v.resetAt) authFailures.delete(k);
      }
      while (authFailures.size >= MAX_AUTH_MAP_SIZE) {
        const oldestKey = authFailures.keys().next().value;
        if (oldestKey === undefined) break;
        authFailures.delete(oldestKey);
      }
    }
    authFailures.set(ip, { count: 1, resetAt: now + AUTH_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

async function verifyAdminKey(
  req: Request,
  sb: ReturnType<typeof createClient>,
): Promise<{ ok: boolean; status?: number; error?: string }> {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return { ok: false, status: 429, error: "Muitas tentativas inválidas. Aguarde alguns minutos." };
  }
  const provided = (req.headers.get("x-ibns-admin-key") || "").trim();
  if (!provided) {
    return { ok: false, status: 401, error: "Chave ADM obrigatória." };
  }

  const { data, error } = await sb
    .from("ibns_holyrics_admin")
    .select("secret_hash")
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    console.error("verifyAdminKey db error:", error.message);
    return { ok: false, status: 500, error: "Configuração de autenticação ADM indisponível." };
  }

  // Fallback para IBNS_ADMIN_SECRET somente enquanto não houver registro persistido no banco
  if (!data?.secret_hash) {
    const envSecret = (Deno.env.get("IBNS_ADMIN_SECRET") || "").trim();
    if (!envSecret) {
      return { ok: false, status: 500, error: "Configuração de autenticação ADM indisponível." };
    }
    const [providedDigest, envDigest] = await Promise.all([
      sha256Hex(provided),
      sha256Hex(envSecret),
    ]);
    if (timingSafeEqual(providedDigest, envDigest)) {
      authFailures.delete(ip);
      return { ok: true };
    }
    recordAuthFailure(ip);
    return { ok: false, status: 401, error: "Chave ADM inválida." };
  }

  const parts = String(data.secret_hash).split(":");
  if (parts.length !== 4) {
    return { ok: false, status: 500, error: "Hash ADM inválido no servidor." };
  }
  const [scheme, iterStr, salt, expectedHash] = parts;
  if (
    scheme !== "pbkdf2" ||
    Number(iterStr) !== PBKDF2_ITERATIONS ||
    !HEX_32_RE.test(salt) ||
    !HEX_64_RE.test(expectedHash)
  ) {
    return { ok: false, status: 500, error: "Hash ADM inválido no servidor." };
  }

  const computedParts = (await hashSecret(provided, salt)).split(":");
  const computedHash = computedParts[3] || "";
  if (timingSafeEqual(computedHash, expectedHash)) {
    authFailures.delete(ip);
    return { ok: true };
  }

  recordAuthFailure(ip);
  return { ok: false, status: 401, error: "Chave ADM inválida." };
}

function slugifyId(label: string): string {
  const base = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || `perfil-${Date.now()}`;
}

async function callHolyrics(
  profile: HolyricsProfileRow,
  action: string,
  payload: string,
  type: string,
): Promise<{ ok: boolean; status: string; data?: unknown; response?: unknown; error?: string; key?: string; version?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HOLYRICS_TIMEOUT_MS);
  try {
    const res = await fetch(`https://api.holyrics.com.br/${type}/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api_key": profile.api_key,
        "token": profile.token,
      },
      body: payload || "{}",
      signal: controller.signal,
    });
    const text = await res.text();
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, status: "error", key: "invalid_json", error: `Resposta inválida do Holyrics (HTTP ${res.status})` };
    }

    if (json.status === "error") {
      const errObj = json.error as Record<string, unknown> | string | undefined;
      const errKey = typeof errObj === "object" && errObj ? String(errObj.key || "error") : "error";
      const errMsg = typeof errObj === "object" && errObj
        ? String(errObj.message || errKey)
        : String(errObj || "Erro na API Holyrics");
      if (errKey === "device_disconnected") {
        return { ok: false, status: "error", key: "device_disconnected", error: `Holyrics (${profile.label}) desconectado ou fechado.` };
      }
      if (errKey === "invalid_api_key") {
        return { ok: false, status: "error", key: "invalid_api_key", error: `API Key (${profile.label}) inválida.` };
      }
      return { ok: false, status: "error", key: errKey, error: errMsg };
    }

    if (json.response_status === "timeout") {
      return { ok: false, status: "error", key: "timeout", error: `Tempo esgotado aguardando ${profile.label}.` };
    }

    const inner = json.response as Record<string, unknown> | undefined;
    if (inner && inner.status === "error") {
      const innerErr = inner.error;
      const msg = typeof innerErr === "string" ? innerErr : "Token inválido ou sem permissão.";
      return { ok: false, status: "error", key: "holyrics_error", error: msg };
    }

    if (json.status === "ok") {
      const data = inner && "data" in inner ? inner.data : (json.data ?? inner ?? null);
      const version = data && typeof data === "object" && "version" in (data as Record<string, unknown>)
        ? String((data as Record<string, unknown>).version)
        : undefined;
      return {
        ok: true,
        status: "ok",
        data,
        response: inner || { status: "ok", data },
        version,
      };
    }

    return { ok: false, status: "error", key: "unknown", error: "Resposta inesperada do servidor Holyrics." };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      status: "error",
      key: isAbort ? "timeout" : "network_error",
      error: isAbort
        ? `Timeout (${HOLYRICS_TIMEOUT_MS / 1000}s) aguardando ${profile.label}.`
        : `Erro de rede ao conectar em ${profile.label}.`,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function listProfiles(sb: ReturnType<typeof createClient>, onlyEnabled = false): Promise<HolyricsProfileRow[]> {
  let q = sb
    .from("ibns_holyrics_profiles")
    .select("*")
    .order("priority", { ascending: true })
    .order("created_at", { ascending: true });
  if (onlyEnabled) q = q.eq("enabled", true);
  const { data, error } = await q;
  if (error) throw new Error(`Erro ao carregar perfis: ${error.message}`);
  return (data || []) as HolyricsProfileRow[];
}

async function probeAndPersist(
  sb: ReturnType<typeof createClient>,
  profile: HolyricsProfileRow,
) {
  const probe = await callHolyrics(profile, "GetTokenInfo", "{}", "request");
  const status = probe.ok ? "online" : (probe.key === "device_disconnected" || probe.key === "timeout" ? "offline" : "error");
  const patch = {
    last_status: status,
    last_version: probe.ok ? (probe.version || profile.last_version || null) : profile.last_version,
    last_error: probe.ok ? null : (probe.error || "Falha de conexão"),
    last_checked_at: new Date().toISOString(),
  };
  await sb.from("ibns_holyrics_profiles").update(patch).eq("id", profile.id);
  return { ...sanitizeProfile({ ...profile, ...patch }), online: probe.ok };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const sb = getSupabaseAdmin();
    const url = new URL(req.url);
    const mode = (url.searchParams.get("mode") || "").trim();

    // ========================================================
    // MODO ADM: Gestão centralizada dos perfis na nuvem
    // ========================================================
    if (mode === "admin-config") {
      const auth = await verifyAdminKey(req, sb);
      if (!auth.ok) {
        return jsonResp({ status: "error", error: auth.error }, auth.status || 401);
      }

      if (req.method === "GET") {
        const profiles = await listProfiles(sb, false);
        return jsonResp({ status: "ok", profiles: profiles.map(sanitizeProfile) });
      }

      if (req.method !== "POST") {
        return jsonResp({ status: "error", error: "Método não permitido." }, 405);
      }

      const rawBody = await req.text();
      let body: Record<string, unknown> = {};
      if (rawBody && rawBody.trim()) {
        if (rawBody.length > 25000) {
          return jsonResp({ status: "error", error: "Payload excede o limite de 25 KB." }, 413);
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawBody);
        } catch {
          return jsonResp({ status: "error", error: "JSON inválido no corpo da requisição." }, 400);
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return jsonResp({ status: "error", error: "O corpo da requisição deve ser um objeto JSON." }, 400);
        }
        body = parsed as Record<string, unknown>;
      }
      const op = String(body.op || "").trim();

      if (op === "test_all") {
        const profiles = await listProfiles(sb, false);
        const results = await Promise.all(profiles.map((p) => probeAndPersist(sb, p)));
        responseCache.clear();
        return jsonResp({ status: "ok", profiles: results });
      }

      if (op === "upsert") {
        const label = String(body.label || "").trim();
        if (!label || label.length > 80) {
          return jsonResp({ status: "error", error: "Informe um nome válido (1 a 80 caracteres)." }, 400);
        }
        const rawId = String(body.id || "").trim().toLowerCase();
        if (rawId && !PROFILE_ID_RE.test(rawId)) {
          return jsonResp({ status: "error", error: "ID de perfil inválido." }, 400);
        }
        const id = rawId || slugifyId(label);
        if (!PROFILE_ID_RE.test(id)) {
          return jsonResp({ status: "error", error: "ID de perfil inválido." }, 400);
        }

        const { data: existing, error: exErr } = await sb
          .from("ibns_holyrics_profiles")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        if (exErr) throw new Error(exErr.message);

        const apiKey = String(body.api_key || "").trim() || (existing ? String(existing.api_key) : "");
        const token = String(body.token || "").trim() || (existing ? String(existing.token) : "");
        if (apiKey.length < 8 || apiKey.length > 256 || token.length < 4 || token.length > 128) {
          return jsonResp({ status: "error", error: "API Key e Token são obrigatórios para novo perfil (mín. 8 e 4 chars)." }, 400);
        }

        const priority = Number.isFinite(Number(body.priority))
          ? Math.min(9999, Math.max(0, Math.round(Number(body.priority))))
          : (existing ? existing.priority : 10);
        const enabled = typeof body.enabled === "boolean" ? body.enabled : (existing ? existing.enabled : true);

        const { data: saved, error: saveErr } = await sb
          .from("ibns_holyrics_profiles")
          .upsert({
            id,
            label,
            api_key: apiKey,
            token,
            priority,
            enabled,
            updated_at: new Date().toISOString(),
          }, { onConflict: "id" })
          .select("*")
          .single();
        if (saveErr || !saved) {
          throw new Error(saveErr?.message || "Falha ao salvar perfil.");
        }

        const probed = await probeAndPersist(sb, saved as HolyricsProfileRow);
        responseCache.clear();
        const allProfiles = await listProfiles(sb, false);
        return jsonResp({
          status: "ok",
          profile: probed,
          profiles: allProfiles.map(sanitizeProfile),
        });
      }

      if (op === "delete") {
        const id = String(body.id || "").trim().toLowerCase();
        if (!PROFILE_ID_RE.test(id)) {
          return jsonResp({ status: "error", error: "ID de perfil inválido." }, 400);
        }
        const all = await listProfiles(sb, false);
        if (all.length <= 1) {
          return jsonResp({ status: "error", error: "Mantenha ao menos 1 perfil cadastrado." }, 400);
        }
        const { error: delErr } = await sb.from("ibns_holyrics_profiles").delete().eq("id", id);
        if (delErr) throw new Error(delErr.message);
        responseCache.clear();
        const updated = await listProfiles(sb, false);
        return jsonResp({ status: "ok", profiles: updated.map(sanitizeProfile) });
      }

      if (op === "reorder") {
        const orderedIds = Array.isArray(body.ordered_ids) ? body.ordered_ids.map((x) => String(x)) : [];
        if (!orderedIds.length) {
          return jsonResp({ status: "error", error: "Lista ordered_ids obrigatória." }, 400);
        }
        if (orderedIds.length > 50) {
          return jsonResp({ status: "error", error: "Lista ordered_ids excede o limite de 50 perfis." }, 400);
        }
        for (let i = 0; i < orderedIds.length; i++) {
          const pid = orderedIds[i];
          if (!PROFILE_ID_RE.test(pid)) continue;
          const { error: updErr } = await sb
            .from("ibns_holyrics_profiles")
            .update({ priority: i + 1, updated_at: new Date().toISOString() })
            .eq("id", pid);
          if (updErr) throw new Error(updErr.message);
        }
        responseCache.clear();
        const updated = await listProfiles(sb, false);
        return jsonResp({ status: "ok", profiles: updated.map(sanitizeProfile) });
      }

      if (op === "rotate_admin_key") {
        const newKey = String(body.new_key || "").trim();
        if (newKey.length < 12 || newKey.length > 128) {
          return jsonResp({ status: "error", error: "A nova chave ADM deve ter entre 12 e 128 caracteres." }, 400);
        }
        const newHash = await hashSecret(newKey);
        const { error: rotErr } = await sb
          .from("ibns_holyrics_admin")
          .upsert({ id: "default", secret_hash: newHash, updated_at: new Date().toISOString() }, { onConflict: "id" });
        if (rotErr) throw new Error(rotErr.message);
        return jsonResp({ status: "ok", message: "Chave ADM rotacionada com sucesso." });
      }

      return jsonResp({ status: "error", error: "Operação admin-config inválida." }, 400);
    }

    // ========================================================
    // MODO PROXY: Leitura Pública (whitelist) ou Escrita ADM
    // ========================================================
    const action = (url.searchParams.get("action") || "GetCurrentPresentation").trim();
    const type = (url.searchParams.get("type") || "request").trim();
    const profileFilterId = (url.searchParams.get("profile_id") || "").trim().toLowerCase();

    if (!ALLOWED_TYPES.has(type) || !ACTION_RE.test(action)) {
      return jsonResp({ status: "error", error: "Parâmetros action/type inválidos." }, 400);
    }

    if (profileFilterId && !PROFILE_ID_RE.test(profileFilterId)) {
      return jsonResp({ status: "error", error: "Parâmetro profile_id inválido." }, 400);
    }

    const isPublicRead = type === "request" && PUBLIC_READ_ACTIONS.has(action);
    const isAdminAction = ADMIN_HOLYRICS_ACTIONS.has(action);

    if (!isPublicRead && !isAdminAction) {
      return jsonResp({ status: "error", error: `Ação "${action}" não permitida no relay.` }, 403);
    }

    if ((type === "send" || isAdminAction) && req.method !== "POST") {
      return jsonResp({ status: "error", error: "Ações administrativas ou send exigem método POST." }, 405);
    }

    const requiresAdmin = !isPublicRead || Boolean(profileFilterId);
    if (requiresAdmin) {
      const auth = await verifyAdminKey(req, sb);
      if (!auth.ok) {
        return jsonResp({ status: "error", error: auth.error }, auth.status || 401);
      }
    }

    let bodyText = "{}";
    let canonicalBodyKey = "{}";
    if (req.method === "POST") {
      const raw = await req.text();
      if (raw && raw.trim()) {
        if (raw.length > 25000) {
          return jsonResp({ status: "error", error: "Payload excede o limite de 25 KB." }, 413);
        }
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return jsonResp({ status: "error", error: "JSON inválido no corpo da requisição." }, 400);
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return jsonResp({ status: "error", error: "O corpo da requisição deve ser um objeto JSON." }, 400);
        }
        const canonical = canonicalizeValue(parsed);
        canonicalBodyKey = JSON.stringify(canonical);
        bodyText = canonicalBodyKey;
      }
    }

    const cacheKey = `${action}:${canonicalBodyKey}`;
    if (!requiresAdmin) {
      const hit = responseCache.get(cacheKey);
      if (hit && Date.now() < hit.expiresAt) {
        return jsonResp({ ...hit.payload, cached: true });
      }
    }

    const allEnabled = await listProfiles(sb, true);
    const candidates = profileFilterId
      ? allEnabled.filter((p) => p.id === profileFilterId)
      : allEnabled;

    if (!candidates.length) {
      return jsonResp({
        status: "error",
        key: "no_profiles",
        error: "Nenhum perfil Holyrics habilitado na nuvem.",
      }, 503);
    }

    const attempts: Array<{ id: string; label: string; status: string; error?: string }> = [];
    for (const profile of candidates) {
      const res = await callHolyrics(profile, action, bodyText, type);
      if (res.ok) {
        const out = {
          status: "ok",
          response_status: "ok",
          response: res.response,
          data: res.data,
          activeProfile: profile.label,
          activeProfileId: profile.id,
        };
        if (!requiresAdmin) {
          setBoundedCache(cacheKey, out);
        } else {
          responseCache.clear();
        }
        return jsonResp(out);
      }
      attempts.push({
        id: profile.id,
        label: profile.label,
        status: res.key || "error",
        error: res.error,
      });
    }

    const errPayload: Record<string, unknown> = {
      status: "error",
      key: "all_offline",
      error: "Todos os PCs do Holyrics configurados estão offline ou inacessíveis.",
    };
    if (requiresAdmin) {
      errPayload.attempts = attempts;
    }
    return jsonResp(errPayload, 502);
  } catch (err) {
    console.error("holyrics-relay error:", err);
    return jsonResp({ status: "error", error: "Erro interno no holyrics-relay." }, 500);
  }
});
