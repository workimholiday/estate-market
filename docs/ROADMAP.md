# Roadmap

## Phase 0: Planning And Foundations

Goal: lock product scope, design direction, and technical architecture.

Deliverables:

- PRD
- Design direction
- Technical architecture
- Data model draft
- Seed-data strategy

Acceptance:

- MVP scope is clear.
- Main screens are defined.
- Stack decision is made.
- Legal/data constraints are documented.

## Phase 1: Project Setup

Goal: create the first runnable app.

Recommended stack:

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Prisma
- PostgreSQL with PostGIS
- Naver Maps API or Kakao Maps API

Deliverables:

- App scaffold
- Base layout
- Theme tokens
- Sample property seed data
- Initial routes

Routes:

- `/map`
- `/properties/[id]`
- `/complexes/[id]`
- `/favorites`
- `/admin`

Acceptance:

- App runs locally.
- `/map` loads a basic layout.
- Seed listings can be rendered in the UI.

## Phase 2: Map Search MVP

Goal: deliver the core map/listing exploration loop.

Deliverables:

- Map canvas
- Listing pins
- Cluster pins
- Listing panel
- Bounds-based listing filtering
- Transaction type filter
- Price, area, property type filters
- Sort options

Acceptance:

- Moving the map updates visible results.
- Clicking a pin selects the matching listing.
- Clicking a listing highlights the pin.
- Filters update pins and listing panel together.

## Phase 3: Listing Detail

Goal: let users evaluate a listing.

Deliverables:

- Listing detail route
- Photo gallery
- Price and property facts
- Location block
- Broker/contact box
- Similar listings
- Favorite listing action

Acceptance:

- Listing detail page renders complete data.
- Users can save and unsave listings.
- Users can return to the previous map state.

## Phase 4: Complex Detail

Goal: add Hogangnono-inspired apartment-complex analysis.

Deliverables:

- Complex detail route
- Complex summary
- Current listings in complex
- Transaction trend chart
- Unit-size summary
- Nearby schools, transit, amenities
- Residence Score v1
- Price Context v1

Acceptance:

- Complex detail page renders from seeded data.
- Users can compare listing prices with recent transactions.
- Users can save and compare complexes.

## Phase 5: Admin Supply Tools

Goal: enable direct listing management.

Deliverables:

- Admin listing table
- Listing create/edit form
- Address geocoding workflow
- Image upload
- Listing statuses: draft, pending, active, expired, rejected
- Basic quality checklist

Acceptance:

- Admin can create and publish a listing.
- Listing appears on map after publishing.
- Expired/rejected listings do not appear publicly.

## Phase 6: Data Integration

Goal: prepare credible real estate data foundations.

Deliverables:

- Public transaction data import pipeline draft
- Region hierarchy model
- Complex import format
- Source metadata tracking
- Duplicate detection rules
- Active listing source model: manual, partner feed, user submission
- Public/reference data source matrix

Acceptance:

- Public transaction data can be imported into staging tables.
- Imported transactions link to regions or complexes where possible.
- Data source and import timestamp are stored.
- Active listings are never confused with public transaction records.

## Phase 7: Differentiation Layer

Goal: make the product more than a listing board.

Deliverables:

- Compare Tray
- Compare table
- Saved searches
- Residence Score refinement
- Price Context refinement
- Area watchlist

Acceptance:

- Users can compare 2 to 4 listings or complexes.
- Users can save filter + map area combinations.
- Score explanations are transparent and inspectable.

## Phase 8: Production Readiness

Goal: deploy a reliable first public beta.

Deliverables:

- Authentication
- Role-based admin access
- Error handling
- Loading and empty states
- Mobile QA
- Basic analytics
- Deployment pipeline

Acceptance:

- App deploys successfully.
- Core flows work on desktop and mobile.
- Admin routes are protected.
- No proprietary third-party data is copied into production.

## Implementation Priority

Build in this order:

1. Static map page layout with seeded listings
2. Map pins and listing panel sync
3. Filters
4. Listing detail
5. Complex detail
6. Favorites
7. Admin create/edit
8. Transaction data
9. Compare Tray
10. Saved searches and alerts

## First Sprint

Sprint length: 1 week

Goals:

- Scaffold app
- Build map page skeleton
- Render seeded listings
- Create initial design tokens
- Create static listing detail page

Tasks:

- Choose map provider
- Create Next.js project
- Add Tailwind and component base
- Create seed data file
- Implement desktop map layout
- Implement mobile bottom sheet layout
- Implement listing cards
- Implement mock pins
- Add project README

Definition of done:

- Local dev server runs.
- User can open `/map`.
- User can see map area, listing panel, filters, and sample listing cards.
- UI direction matches the design document.
