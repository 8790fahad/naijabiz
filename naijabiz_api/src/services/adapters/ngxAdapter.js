"use strict";

const BaseAdapter = require("./baseAdapter");
const { normalizeName, normalizePhone, normalizeWebsite, normalizeEmail, completenessScore } = require("../../utils/normalize");

const NGX_API_URL =
  "https://doclib.ngxgroup.com/_api/Web/Lists/GetByTitle('Dealing Members')/items?$top=500&$orderby=Firm_x0020_Name";

function decodeEntities(s) {
  if (s == null) return s;
  return String(s)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function firstPhone(raw) {
  if (!raw) return null;
  const s = decodeEntities(raw);
  const parts = s.split(/[,;\n]/);
  for (const p of parts) {
    const digits = p.replace(/\D/g, "");
    if (digits.length >= 7) {
      const cleaned = p.trim().replace(/\s+/g, " ");
      return cleaned.length <= 32 ? cleaned : cleaned.slice(0, 32);
    }
  }
  return null;
}

function firstWebsite(raw) {
  if (!raw) return null;
  const s = decodeEntities(raw);
  if (/not available/i.test(s)) return null;
  // strip leading labels like "Website:", "New Website:"
  const stripped = s.replace(/^(new\s+)?website\s*:\s*/i, "");
  // find first url-like token
  const m = stripped.match(/(https?:\/\/\S+|www\.\S+|[a-z0-9][a-z0-9.-]*\.[a-z]{2,}\S*)/i);
  const token = m ? m[1] : stripped;
  return token.replace(/[.,;]+$/, "").trim() || null;
}

function firstEmail(raw) {
  if (!raw) return null;
  const s = decodeEntities(raw);
  const m = s.match(/[^\s,;<>]+@[^\s,;<>]+\.[^\s,;<>]+/);
  return m ? m[0] : null;
}

class NgxAdapter extends BaseAdapter {
  async discoverBusinesses(query = {}) {
    const response = await fetch(NGX_API_URL, {
      headers: { Accept: "application/json;odata=verbose" },
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) throw new Error(`NGX API returned ${response.status}`);
    const payload = await response.json();
    const rows = Array.isArray(payload?.d?.results) ? payload.d.results : [];
    const activeOnly = query.activeOnly !== false;
    const filtered = activeOnly
      ? rows.filter((r) => String(r.Status || "").trim().toLowerCase() === "active")
      : rows;
    return filtered
      .map((row, i) => this.normalizeBusinessData(row, { ...query, index: i }))
      .filter((r) => this.validateBusinessData(r).ok);
  }

  normalizeBusinessData(row, query = {}) {
    const name = decodeEntities(row.Firm_x0020_Name);
    const status = decodeEntities(row.Status);
    const address = decodeEntities(row.Head_x0020_Office_x0020_Address);
    const phoneRaw = firstPhone(row.Phone_x0020_Numbers);
    const emailRaw = firstEmail(row.Email);
    const websiteRaw = firstWebsite(row.Website);
    const allPhones = decodeEntities(row.Phone_x0020_Numbers);
    const descParts = [`NGX dealing member. Status: ${status || "unknown"}.`];
    if (allPhones && allPhones !== phoneRaw) descParts.push(`Phones: ${allPhones}`);
    const normalized = {
      name,
      tradingName: null,
      description: descParts.join(" "),
      address,
      city: null,
      stateCode: query.stateCode || null,
      lgaName: null,
      phone: phoneRaw,
      email: normalizeEmail(emailRaw),
      website: websiteRaw,
      cacNumber: null,
      latitude: null,
      longitude: null,
      categorySlug: query.categorySlug || "stockbrokers",
      sourceUrl: "https://ngxgroup.com/exchange/trade/becoming-an-investor/find-a-broker/",
      sourceRef: `ngx-${row.Id || row.ID || query.index}`,
    };
    normalized.normalizedName = normalizeName(normalized.name);
    normalized.normalizedPhone = normalizePhone(normalized.phone);
    normalized.normalizedWebsite = normalizeWebsite(normalized.website);
    normalized.completenessScore = completenessScore(normalized);
    return normalized;
  }
}

module.exports = NgxAdapter;