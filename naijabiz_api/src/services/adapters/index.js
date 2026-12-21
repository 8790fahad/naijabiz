const OverpassAdapter = require("./overpassAdapter");
const GooglePlacesAdapter = require("./googlePlacesAdapter");
const LicensedDatasetAdapter = require("./licensedDatasetAdapter");
const WebsiteEnrichmentAdapter = require("./websiteEnrichmentAdapter");
const NgxAdapter = require("./ngxAdapter");

const REGISTRY = {
  overpass: OverpassAdapter,
  google_places: GooglePlacesAdapter,
  licensed_dataset: LicensedDatasetAdapter,
  website_enrichment: WebsiteEnrichmentAdapter,
  ngx_dealing_members: NgxAdapter,
};

function createAdapter(source) {
  const Ctor = REGISTRY[source.adapterKey];
  if (!Ctor) throw new Error(`Unknown adapter ${source.adapterKey}`);
  return new Ctor(source);
}

function registerAdapter(key, ctor) {
  REGISTRY[key] = ctor;
}

module.exports = { createAdapter, registerAdapter, REGISTRY };
