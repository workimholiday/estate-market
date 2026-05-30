# UI/UX Gap Plan

## 1. Current State

The current implementation is a sprint-zero skeleton. It proves the app runs and routes exist, but it is not yet a competitive real estate search experience.

Current strengths:

- Map-first page exists.
- Listing panel and pins are synchronized at a basic level.
- Listing detail and complex detail routes exist.
- Basic filters work.
- Admin list exists.

Current gaps:

- The map is still a visual mock, not a real map SDK.
- Filters are shallow.
- No real search suggestions.
- No draw-area or map-bounds query.
- No listing drawer.
- No compare tray behavior.
- No saved search flow.
- No real favorites persistence.
- No real admin create/edit form.
- No loading, empty, stale, duplicate, or verification states.
- No public-data-backed charts.

## 2. Target Experience

Estate Market should feel closer to a professional property search cockpit:

- Users search by region, station, school, or complex.
- Map moves and results update by bounds.
- Filters are easy to combine and clear.
- Listing cards expose enough information to scan quickly.
- Selecting a listing opens a drawer without losing map context.
- Complex intelligence is visible from the map.
- Users can compare and save without leaving exploration.
- Data provenance is visible when public reference data is used.

## 3. Priority UX Features

### P0: Real Search And Map Loop

- Real map SDK integration
- Bounds-based listing query
- Region/station/complex search suggestions
- Price pins and cluster pins
- Selected listing drawer
- Hover/focus sync between card and pin

### P0: Better Filter System

- Price range
- Deposit/monthly split
- Exclusive area range
- Property type multi-select
- Room count
- Building age
- Floor range
- Move-in date
- Parking
- Active filter chips
- Reset all

### P1: Listing Detail UX

- Sticky price/contact summary
- Photo gallery grid
- Property facts table
- Listing verification status
- Maintenance fee block
- Nearby complex and transaction context
- Similar listings
- Report listing issue

### P1: Complex Intelligence UX

- Transaction trend chart
- Unit-size tabs
- Current listings by unit size
- Management fee comparison
- School/transit/amenity panels
- Residence Score explanation
- Price Context explanation

### P1: Compare And Save

- Compare tray
- Compare table
- Favorite listing
- Favorite complex
- Saved search
- Recently viewed

### P2: Admin Supply UX

- Create/edit listing form
- Address geocoding step
- Image uploader with reorder
- Publish/expire/reject statuses
- Duplicate warning
- Missing-field checklist
- Source metadata fields

## 4. Screen Changes Needed

### `/map`

Replace current skeleton with:

- Real map provider
- Search suggestions dropdown
- Sticky filter toolbar
- Left listing panel on desktop
- Listing detail drawer over map
- Bottom sheet on mobile
- Compare tray
- Data source labels

### `/properties/[id]`

Add:

- Larger gallery
- Sticky action box
- Full fact grid
- Price history/context
- Map location
- Broker verification
- Nearby context

### `/complexes/[id]`

Add:

- Transaction chart
- Unit-size segmentation
- Management fee chart
- Current listing breakdown
- Nearby school/transit cards
- Score explanation

### `/admin`

Add:

- Listing table filters
- Inline status controls
- Create/edit form route
- Upload flow
- Source and verification fields

## 5. Next Implementation Sprint

Sprint goal: make the product feel like a real searchable real-estate app, even before full data integration.

Tasks:

1. Replace mock map with a proper map abstraction layer.
2. Add advanced filter state and active chips.
3. Add selected listing drawer on `/map`.
4. Add compare tray UI.
5. Add richer listing detail layout.
6. Add richer complex detail layout with mock chart data.
7. Add data source badges so users understand mock vs public vs partner data.
8. Add admin listing creation form shell.

Definition of done:

- The app still passes lint and build.
- The map page has at least 8 meaningful user interactions.
- Users can filter, select, inspect, save, and compare from the map page.
- UI clearly labels data as sample/public/partner/manual where applicable.
