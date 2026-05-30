# Estate Market PRD

## 1. Product Definition

Estate Market is a map-first public real-estate price product for Korean housing search. It benchmarks the map ergonomics of Naver Real Estate and the complex-centered decision support of Hogangnono, while using original UI, public/licensed data, and a differentiated scoring/comparison layer.

The MVP is not a broker listing marketplace. It should show homes, buildings, and apartment complexes that physically exist, then explain price context with public transaction data and public asset data.

The product should help users answer four questions quickly:

1. What homes, buildings, and complexes exist in this area?
2. Which apartment complexes are worth comparing?
3. Is the price reasonable against recent transactions and local context?
4. Which price points or complexes should I save and revisit?

## 2. Benchmarking Position

### Naver Real Estate Reference

Use as a benchmark for:

- Map-first spatial search ergonomics
- Top-level search and filter ergonomics
- Price pins and list-panel coordination
- Dense detail information patterns

Do not copy:

- Visual identity, colors, icons, typography, or exact component shapes
- Listing data, copy, imagery, or proprietary map overlays
- Screen-by-screen layouts that would feel like a replica

### Hogangnono Reference

Use as a benchmark for:

- Apartment-complex-centered browsing
- Recent transaction and price trend emphasis
- Neighborhood context around schools, transit, amenities, and livability
- Decision-support UX for comparing complexes
- Community/interest signals as future expansion

Do not copy:

- Brand identity, exact ranking logic, visual language, or proprietary analysis
- User-generated content or data presentation that depends on their private dataset

## 3. Target Users

### Primary Users

- People searching for homes to buy, lease, or rent
- Users comparing apartment complexes before visiting agents
- Users monitoring a district or school-zone area over time

### Secondary Users

- Admin operators reviewing public-data matches and quality
- Investors comparing transaction trends and local signals

## 4. MVP Scope

### Included

- Map-based public price search
- Deal type filters: sale, jeonse, monthly rent
- Property filters: apartment, officetel, villa, studio, detached, commercial
- Price, area, room count, floor, building age filters
- Map pins, clustering, and synchronized price panel
- Price-point detail page
- Apartment complex detail page
- Favorite price points and favorite complexes
- Admin public-data correction workflow
- Initial transaction-price data model
- Responsive desktop and mobile layouts

### Excluded From MVP

- Direct payment or contract workflow
- Chat between user and broker
- Third-party active-listing ingestion
- Personalized push notifications
- Community posts and comments
- AI valuation model
- Native mobile app

## 5. Differentiation

Estate Market should not be a plain listing clone. The first product-level differentiators are:

- Residence Score: transit, school, amenity, building age, and neighborhood convenience signals
- Price Context: recent transaction range, derived price position, and area-level trend
- Compare Tray: compare 2 to 4 price points or complexes side by side
- Saved Search: store filters and area bounds for later alerts

## 6. Core User Flows

### Flow 1: Search Price Points On Map

1. User opens `/map`
2. User searches a region, station, school, or complex
3. Map moves to the selected area
4. User applies transaction and property filters
5. Pins and price panel update together
6. User opens a price point or saves it

### Flow 2: Evaluate A Price Point

1. User selects a map pin or price card
2. Detail drawer or page opens
3. User reviews price, area, floor, maintenance fee, data source, and transaction evidence
4. User checks nearby complex and transaction context
5. User saves or compares the price point

### Flow 3: Compare Apartment Complexes

1. User selects an apartment complex pin
2. Complex detail opens
3. User checks basic info, transaction trend, unit sizes, and area context
4. User adds the complex to Compare Tray
5. User compares price, age, transit, school, and transaction trend

### Flow 4: Correct Or Add A Price Point

1. Admin opens `/admin/properties/new`
2. Enters address, legal-dong code, property facts, and reference price
3. System geocodes address and stores coordinates
4. System links matching public transaction records
5. Price point is saved as draft or pending review
6. Admin publishes the corrected public-data view

## 7. Primary Screens

### `/map`

- Search bar
- Transaction type tabs
- Filter bar
- Map canvas
- Listing/complex pins
- Listing panel
- Compare tray
- Mobile bottom sheet

### `/properties/[id]`

- Photo gallery
- Price summary
- Property facts
- Location block
- Complex context when available
- Data provenance area
- Save and compare actions

### `/complexes/[id]`

- Complex profile
- Recent transaction graph
- Unit-size summary
- Price points in the complex
- Nearby transit, schools, and amenities
- Residence Score and Price Context

### `/favorites`

- Saved price points
- Saved complexes
- Saved searches

### `/admin`

- Price-point table
- Status filters
- Create/edit public-data correction
- Data-source checklist

## 8. Data Principles

- Never rely on unauthorized copying from Naver Real Estate, Hogangnono, or other proprietary services.
- Use public transaction, complex, address, building, and management-fee datasets first.
- Clearly separate derived price points from active broker listings.
- Store original source metadata for public datasets.
- Keep data status explicit: sample, imported, corrected, verified, stale.

## 9. Success Metrics

### Activation

- Search-to-price-detail rate
- Filter usage rate
- Map pin click rate

### Engagement

- Favorites per user
- Compare Tray usage
- Complex detail views per session
- Saved search creation

### Data Quality

- Price points matched to transactions
- Complexes with precise coordinates
- Records with legal-dong code
- Stale or duplicate public-data matches

## 10. MVP Acceptance Criteria

- Users can search and filter map price points without page reloads.
- Pins and price panel stay synchronized with map bounds.
- Users can open price-point and complex detail pages.
- Users can save price points and complexes.
- Admin can create, edit, verify, and mark public-data corrections stale.
- The UI works on desktop and mobile.
- The app can be deployed with seeded sample data.
