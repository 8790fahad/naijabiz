const express = require("express");
const db = require("../models");
const { authenticate, requirePermission } = require("../middleware/auth");
const { audit } = require("../services/audit");

const router = express.Router();
router.use(authenticate, requirePermission("sources.manage", "dashboard.read"));

router.get("/", async (req, res, next) => {
  try {
    const sources = await db.BusinessSource.findAll({ order: [["name", "ASC"]] });
    const safe = sources.map((s) => {
      const json = s.toJSON();
      if (json.apiConfig) {
        json.apiConfig = { ...json.apiConfig, apiKey: json.apiConfig.apiKey ? "[stored-on-server]" : undefined };
      }
      return json;
    });
    res.json(safe);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", requirePermission("sources.manage"), async (req, res, next) => {
  try {
    const row = await db.BusinessSource.findByPk(req.params.id);
    if (!row) return res.status(404).json({ error: "Not found" });
    const allowed = [
      "enabled",
      "rateLimitPerMinute",
      "minIntervalMs",
      "licenceStatus",
      "robotsTxtStatus",
      "notes",
      "sourceUrl",
      "name",
    ];
    const patch = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) patch[k] = req.body[k];
    });
    if (req.body.apiConfig && typeof req.body.apiConfig === "object") {
      const current = (row.apiConfig && typeof row.apiConfig === "object") ? row.apiConfig : {};
      const incoming = { ...req.body.apiConfig };
      if (!incoming.apiKey || incoming.apiKey === "[stored-on-server]") {
        delete incoming.apiKey;
      }
      patch.apiConfig = { ...current, ...incoming };
    }
    await row.update(patch);
    await audit(req, "source.update", "source", row.id);
    const json = row.toJSON();
    if (json.apiConfig) json.apiConfig = { ...json.apiConfig, apiKey: json.apiConfig.apiKey ? "[stored-on-server]" : undefined };
    res.json(json);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
