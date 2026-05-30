# Public Market Data Plan

## Product Position

Estate Market is now planned as a public-data-first real-estate price map.

The core product is not a broker listing marketplace. It should show physically existing homes, buildings, and apartment complexes, then explain their price context with public transactions and public asset data.

## MVP Data Layers

### 1. Complex And Building Inventory

Use public apartment-complex and building datasets to create the base inventory.

- Apartment complex name
- Address and legal-dong code
- Coordinates
- Household count
- Building count
- Approval or built year
- Unit sizes
- Management and facility facts where available

Primary sources:

- K-apt / 공동주택관리정보시스템
- 한국부동산원 공동주택 단지 식별정보
- Building register or building fact datasets
- Road-name address and geocoding APIs

### 2. Transaction-Based Prices

Use Ministry of Land transaction APIs as the primary price source.

- Apartment sale
- Apartment jeonse/monthly rent
- Officetel sale and rent
- Villa / row-house / multiplex sale and rent
- Detached and multi-family where coverage is usable

Normalize by:

- Legal-dong code
- Contract year-month
- Complex or building identity
- Exclusive area bucket
- Floor
- Deal type

### 3. Derived Price Points

The map should display derived price points rather than third-party active listings.

Examples:

- Recent median sale price by complex and area
- Recent jeonse range by complex and area
- Monthly rent deposit/rent range
- Last transaction price
- Transaction count and recency
- Price context compared with the local median

### 4. Map Layers

The first map layers should be:

- Price points
- Complexes
- Transactions
- Heat or density
- Saved comparison targets

The UI can still use the existing internal `Property` type temporarily, but the user-facing language should say price point, public price, complex, or transaction instead of active listing.

## What We Should Not Do

- Do not scrape third-party active listings.
- Do not copy platform photos, broker contacts, descriptions, or proprietary analysis.
- Do not call public transaction records "available listings."
- Do not imply that a home is currently for sale or rent unless we have a direct licensed listing source.

## Implementation Order

1. Keep the current map provider abstraction.
2. Rename user-facing UI from listing-first to price-first.
3. Build normalized region and legal-dong code lookup.
4. Ingest public transaction API responses into a normalized transaction model.
5. Match transactions to complexes and address-derived building records.
6. Compute map price points by complex, unit size, and deal type.
7. Replace sample price points with database-backed derived price points.
