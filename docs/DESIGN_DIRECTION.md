# Design Direction

## 1. Design Position

Estate Market should feel like a serious Korean real estate workbench: fast, dense, readable, and decision-oriented. It should not feel like a marketing landing page or a decorative portfolio site.

The visual direction is:

- Map-first
- Data-dense but calm
- Clear hierarchy
- Compact controls
- Fast comparison
- Original brand expression

## 2. Benchmark Usage

### From Naver Real Estate

Reference the functional patterns:

- Search and filters stay close to the map.
- Listing cards update as the map changes.
- Map pins communicate price and listing density quickly.
- Detail screens prioritize price, area, and broker contact.

Translate into our own design:

- Use a cleaner neutral interface with stronger data hierarchy.
- Use custom pin shapes and colors.
- Use an original spacing, typography, and panel system.
- Avoid matching exact tab, button, list, or card styling.

### From Hogangnono

Reference the product thinking:

- Apartment complexes are first-class objects, not just locations.
- Recent transactions and trend context matter as much as current listings.
- Neighborhood context helps users judge livability.
- Comparison and monitoring are central to the experience.

Translate into our own design:

- Give each complex a structured intelligence panel.
- Use compact charts and score chips.
- Build a compare tray that follows the user through exploration.
- Express analysis through transparent components, not opaque claims.

## 3. Visual Language

### Mood

- Professional
- Clear
- Trustworthy
- Slightly premium
- Less playful than consumer social apps
- Less corporate than banking dashboards

### Color Direction

Use a balanced palette, not a one-hue theme.

- Base: warm off-white or very light gray
- Text: charcoal
- Primary action: deep green or teal
- Map/listing accent: blue
- Sale: red/coral accent
- Jeonse: blue accent
- Monthly rent: green accent
- Warnings: amber
- Data-positive: green
- Data-negative: red

Avoid:

- Direct Naver green as the main brand color
- Hogangnono-like heavy yellow identity
- Purple-blue gradient SaaS styling
- Overly beige real-estate brochure styling

### Typography

- Korean-first readable sans-serif
- Suggested stack: Pretendard, system sans-serif
- Dense UI sizes: 12, 13, 14, 16
- Page titles: 20 to 28
- Avoid oversized hero typography

### Shape And Depth

- Border radius: 6 to 8px
- Panels: subtle borders, light shadows only where depth helps
- Cards: use for repeated listing items, not as page-section decoration
- Buttons: compact, icon-supported where appropriate
- Chips: for active filters and property facts

## 4. Core Layout System

### Desktop Map Page

```text
┌──────────────────────────────────────────────────────────────┐
│ Header: logo | search | transaction tabs | account/admin      │
├──────────────────────────────────────────────────────────────┤
│ Filter bar: type | price | area | rooms | age | more          │
├───────────────────────┬──────────────────────────────────────┤
│ Listing panel          │ Map canvas                           │
│ - result count         │ - price pins                         │
│ - sort                 │ - complex pins                       │
│ - listing cards        │ - cluster pins                       │
│ - saved/compare        │ - selected listing preview           │
└───────────────────────┴──────────────────────────────────────┘
```

Recommended proportions:

- Listing panel: 380 to 440px
- Map: remaining width
- Header: 56px
- Filter bar: 48px

### Mobile Map Page

```text
┌──────────────────────────────┐
│ Search + current filters      │
├──────────────────────────────┤
│ Map canvas                    │
│ - pins                        │
│ - floating filter button      │
│ - floating list button        │
├──────────────────────────────┤
│ Bottom sheet listing preview  │
└──────────────────────────────┘
```

Use bottom sheets instead of side panels on mobile.

## 5. Navigation Model

Top-level navigation:

- Map
- Complexes
- Favorites
- Alerts
- Admin

MVP can expose only Map, Favorites, and Admin, while keeping the route model ready for Complexes and Alerts.

## 6. Component Plan

### Map Components

- `MapCanvas`
- `ListingPin`
- `ComplexPin`
- `ClusterPin`
- `SelectedListingPopover`
- `MapControls`

### Search And Filter Components

- `GlobalSearch`
- `TransactionTypeTabs`
- `FilterBar`
- `FilterPopover`
- `ActiveFilterChips`
- `SavedSearchButton`

### Listing Components

- `ListingPanel`
- `ListingCard`
- `ListingPrice`
- `ListingFactGrid`
- `ListingPhotoGallery`
- `BrokerContactBox`

### Complex Components

- `ComplexSummary`
- `TransactionTrendChart`
- `UnitSizeTable`
- `NearbyAmenityList`
- `ResidenceScore`
- `PriceContextPanel`

### Comparison Components

- `CompareTray`
- `CompareTable`
- `CompareMetricCell`

### Admin Components

- `AdminListingTable`
- `ListingForm`
- `AddressGeocoder`
- `ImageUploader`
- `ListingStatusBadge`

## 7. Screen-Level Design Notes

### Map Screen

The map screen is the product. It should open directly into exploration, with no landing-page hero.

Important states:

- Empty search
- Loading listings
- No results
- Too many results
- Selected listing
- Selected complex
- Active filters
- Saved search confirmation

### Listing Detail

The first viewport should show:

- Photo gallery
- Price
- Transaction type
- Area
- Floor
- Maintenance fee
- Address neighborhood
- Save and contact actions

Below the first viewport:

- Property facts
- Description
- Map location
- Complex context
- Nearby amenities
- Similar listings

### Complex Detail

The first viewport should show:

- Complex name
- Address/district
- Generation count
- Completion year
- Recent transaction summary
- Current listings in complex
- Save/compare actions

Below:

- Transaction chart
- Unit-size table
- School/transit/amenity context
- Residence Score
- Price Context

## 8. Interaction Principles

- Filtering should feel instant.
- The map should not jump unexpectedly.
- Opening a listing should preserve the user's map state.
- Compare and favorite actions should never require leaving the map.
- Mobile should prioritize thumb-friendly bottom sheets.
- Power users should be able to scan dense information quickly.

## 9. Design Risks

- Too close to Naver Real Estate visually: avoid by using distinct color, custom pins, different panel details, and original component styling.
- Too much data too early: keep score and transaction context compact in MVP.
- Map performance: use clustering, bounds-based queries, and progressive loading.
- Mobile complexity: use one primary bottom sheet, not competing overlays.

## 10. Initial Design Decision

Start with a functional dashboard-like map interface:

- Left listing panel on desktop
- Full-bleed map to the right
- Compact top search/filter system
- Detail pages with structured data sections
- Complex pages with charts and comparison tools

This is the right midpoint between Naver Real Estate's practical search flow and Hogangnono's apartment-analysis mindset.
