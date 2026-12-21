require("dotenv").config();
const { uuid } = require("../utils/ids");
const db = require("../models");
const { createAdapter } = require("../services/adapters");
const { ingestBatch } = require("../services/ingestService");

async function main() {
  await db.sequelize.authenticate();
  const source = await db.BusinessSource.findOne({ where: { slug: "ngx-dealing-members", enabled: true } });
  if (!source) throw new Error("NGX source not found or disabled");
  const adapter = createAdapter(source);
  const records = await adapter.discoverBusinesses({ activeOnly: true, categorySlug: "stockbrokers" });
  console.log("Discovered active brokers:", records.length);
  const categories = await db.BusinessCategory.findAll();
  const categoryBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const stats = await ingestBatch(records, { source, categoryBySlug, state: null });
  console.log("Ingest stats:", stats);
  process.exit(0);
}

main().catch((err) => { console.error(err); process.exit(1); });