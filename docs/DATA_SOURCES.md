# Data Sources

## 1. Important Distinction

Estate Market needs two different kinds of real estate data:

1. Public price and asset data
2. Public reference data

The current product direction prioritizes public price and asset data. In other words, the MVP should answer:

- Which homes, buildings, and apartment complexes physically exist here?
- What recent sale, jeonse, or monthly-rent transactions are reported?
- What is the area or complex-level price context?
- How does the price vary by area, unit size, building age, and transaction type?

This is different from a current broker-listing marketplace. Public data usually cannot provide live broker listings like the ones visible on Naver Real Estate, but it can power transaction history, complex profiles, management fees, building facts, region codes, and nearby context.

Active listings can be added later through direct registration, broker partnerships, licensed feeds, or user-submitted inventory. They are not required for the core MVP.

## 2. Optional Active Listing Data

This is optional and later-stage. It is not the current MVP dependency.

### Possible Future Sources

#### 1. Direct Admin Registration

Use this only if the product later adds current availability.

- Admin or broker enters listings manually.
- Photos are uploaded directly.
- Address is geocoded.
- Listing status is controlled internally.

Pros:

- Legally clean
- Fastest to launch
- Full control over quality

Cons:

- Supply is limited until operators or brokers enter data.

#### 2. Broker/Agency Partner Feed

Use this after MVP.

- Partner brokers provide listing data by CSV, spreadsheet, API, or internal admin access.
- Each listing stores source metadata and expiration date.
- Duplicate and stale listing detection is required.

Pros:

- Real active listings
- Scales better than manual entry

Cons:

- Requires business partnerships
- Data quality varies by broker

#### 3. User-Submitted Listings

Use later, with moderation.

- Owners or tenants submit listings.
- Admin verifies before publishing.

Pros:

- Can grow supply organically

Cons:

- Fraud, duplicate, and stale-listing risk

### Do Not Use

- Do not scrape Naver Real Estate listings.
- Do not scrape Hogangnono private/service data.
- Do not copy listing photos, copy, coordinates, broker contacts, or proprietary analysis from third-party services.

## 3. Public Reference Data

### A. Transaction Prices

Primary source:

- Public Data Portal: Ministry of Land, Infrastructure and Transport apartment transaction APIs
- Examples:
  - Apartment sale transaction data
  - Apartment sale transaction detail data
  - Officetel sale transaction data
  - Row house/multiplex sale transaction data
  - Detached/multi-family sale transaction data
  - Jeonse/monthly rent transaction data by property type

Use for:

- Recent transaction charts
- Price Context
- Comparable transaction range
- Area-level trend
- Transaction volume

Notes:

- Query pattern commonly uses legal-dong code prefix and contract year-month.
- Public transaction data is not the same as current active listings.
- Some fields are limited for privacy.

### B. Apartment Complex Data

Primary source:

- K-apt / 공동주택관리정보시스템 data through Public Data Portal

Use for:

- Complex list
- Complex basic information
- Household count
- Building count
- Heating type
- Management type
- Parking/facility information where available
- Management fee context

Notes:

- Coverage is strongest for managed apartment complexes.
- Smaller villas, studios, and non-mandatory buildings may have weak coverage.

### C. Management Fees And Energy

Primary source:

- K-apt management fee APIs and related public datasets

Use for:

- Monthly management fee comparison
- Complex operating cost indicators
- Energy-cost context

Notes:

- Public management fee data can lag.
- Compare similar area/complex type rather than showing raw values without context.

### D. Address, Region, And Coordinates

Primary sources:

- Road name address APIs
- Legal-dong code tables
- VWorld, Kakao Maps, or Naver Maps geocoding APIs

Use for:

- Address search
- Geocoding listings
- Region filtering
- Map bounds queries
- Administrative hierarchy

Notes:

- Store both road address and legal-dong code where possible.
- Store geocoding provider and precision metadata.

### E. Building Facts

Primary sources:

- Building register APIs
- Building HUB/open building datasets where available

Use for:

- Approval/use year
- Main use
- Building structure
- Floor information
- Site/building area

Notes:

- Matching building-register data to listings can be messy.
- Keep building facts separate from listing facts.

### F. Nearby Context

Potential sources:

- School information APIs
- Transit station and bus stop datasets
- Local government open data portals
- Kakao/Naver local search APIs for POI enrichment

Use for:

- Residence Score
- Nearby schools
- Transit access
- Amenity density
- Area profile

Notes:

- POI and routing APIs may have commercial terms.
- Store only what the provider terms allow.

### G. KB Real Estate / KB 시세

KB Real Estate is a high-value private reference source, especially for apartment price ranges, AI estimated prices, regional market statistics, and mortgage-related valuation context.

There are three different access levels:

#### 1. Public Consumer Service

KB부동산 pages expose KB시세, AI예측시세, 실거래가, 매물평균가, 단지정보, 대출정보, and related context to end users.

Use for:

- Product benchmarking
- Understanding expected 시세 UX
- Comparing our public-data-derived Price Context with market expectations

Do not use for:

- Scraping
- Copying KB시세 into our database
- Redistributing KB values without a contract

#### 2. KB DataHub Statistics

KB부동산 데이터허브 exposes market-statistics surfaces such as KB통계보드, KB통계기상도, 주택가격동향조사, 오피스텔 통계, and public-statistics dashboards.

Use for:

- Regional market trend references
- Index-level charts
- Market overview pages

Limitations:

- This is different from per-complex or per-unit KB시세 licensing.
- Terms and allowed reuse must be checked before embedding or storing data.

#### 3. B2B / Partnership API

KB Group operates an Open API portal, and public notices reference KB부동산 API availability. Third-party data providers also advertise KB시세-related data through formal partnership routes.

Use for:

- Licensed KB시세 enrichment
- Per-complex price bands
- Address-to-KB-price mapping
- Valuation context for high-trust workflows

Limitations:

- Expect business review, contract, usage limits, and paid licensing.
- Do not make the MVP dependent on this unless a partnership is already secured.

### Recommended KB Strategy

Start without KB시세 dependency:

1. Build Price Context from Ministry of Land transaction data.
2. Add K-apt complex and management-fee data.
3. Build derived price points by complex, area, and deal type.
4. Add nullable KB fields to the data model for future enrichment.
5. Pursue KB API/partner access only after the core product flow is proven.

Suggested future fields:

- `kb_general_price`
- `kb_low_price`
- `kb_high_price`
- `kb_jeonse_general_price`
- `kb_price_base_date`
- `kb_complex_code`
- `kb_unit_type_code`
- `kb_source_partner`
- `kb_license_status`

## 4. Data Architecture

### Tables

Recommended additions:

- `price_points`
- `public_transactions`
- `complexes`
- `complex_management_fees`
- `building_registers`
- `region_codes`
- `geocoding_results`
- `poi_snapshots`
- `data_import_jobs`

### Source Metadata

Every imported record should include:

- source name
- source URL or provider
- source record ID when available
- imported timestamp
- license/terms marker
- raw payload hash

### Matching Strategy

1. Normalize legal-dong code, address, building name, and area.
2. Match transactions to complexes using complex code when available.
3. Fall back to address/name/area matching with confidence scores.
4. Never present public transaction-derived price points as active availability.
5. Keep manual correction tables for complex aliases.

## 5. MVP Data Plan

### Step 1

Use sample public price points in the UI while the ingestion pipeline is built.

### Step 2

Import public apartment sale transaction data for Seoul sample districts.

### Step 3

Import K-apt complex basics for apartment complex pages.

### Step 4

Add geocoding and legal-dong code normalization.

### Step 5

Build Price Context from public transactions, complex facts, and local medians.

### Step 6

Add optional partner listing feeds only after the public price product is stable.

## 6. Product Implication

Naver Real Estate has strong listing supply because it has broker/listing network access. Hogangnono is strong because it turns public and licensed data into complex-level intelligence.

Estate Market should start like this:

- Core product: public transaction, complex, management fee, building, and local context data
- Optional later layer: direct registration and partner feed
- Differentiation: compare, score, explain, and monitor
