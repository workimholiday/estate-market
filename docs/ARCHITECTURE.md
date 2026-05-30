# Technical Architecture

## 1. Recommended Stack

### Application

- Next.js with App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-style component primitives

### Data

- PostgreSQL
- PostGIS for geospatial queries
- Prisma ORM

### Map

Use a provider adapter instead of binding the product to one SDK:

- Naver Maps API if Korean real-estate familiarity is the priority
- Kakao Maps API if local POI/search integration is the priority
- Google Maps API if global familiarity and mature SDK behavior is the priority
- Leaflet/CARTO/OpenStreetMap as the no-key local-development fallback

Initial recommendation: start production with Kakao or Naver Maps for Korean address/search expectations. Keep map access behind the `MapProvider` abstraction so base map, geocoding, POI search, and routing can be swapped or licensed independently.

### Storage

- S3-compatible object storage for listing photos
- Store image metadata in PostgreSQL

### Deployment

- Vercel for the web app
- Supabase/Neon for PostgreSQL
- Object storage through AWS S3, Cloudflare R2, or Supabase Storage

## 2. High-Level Modules

```text
app/
  map/
  properties/[id]/
  complexes/[id]/
  favorites/
  admin/

features/
  map/
  listings/
  complexes/
  filters/
  favorites/
  comparison/
  admin/

lib/
  db/
  map/
  geocode/
  scoring/
  public-data/
```

## 3. Data Model Draft

### `users`

- id
- email
- name
- role: user, agent, admin
- created_at

### `agents`

- id
- user_id
- office_name
- license_number
- phone
- address
- status

### `properties`

- id
- title
- description
- property_type
- deal_type
- sale_price
- deposit
- monthly_rent
- maintenance_fee
- supply_area
- exclusive_area
- rooms
- bathrooms
- floor
- total_floors
- direction
- parking_count
- move_in_date
- built_year
- address
- road_address
- region_code
- lat
- lng
- complex_id
- agent_id
- status
- published_at
- expires_at
- created_at
- updated_at

### `property_images`

- id
- property_id
- url
- sort_order
- alt_text
- created_at

### `complexes`

- id
- name
- address
- region_code
- lat
- lng
- household_count
- building_count
- built_year
- developer
- heating_type
- parking_count
- created_at
- updated_at

### `transactions`

- id
- complex_id
- region_code
- property_type
- deal_type
- transaction_date
- price
- deposit
- monthly_rent
- exclusive_area
- floor
- source
- source_record_id
- imported_at

### `favorites`

- id
- user_id
- target_type: property, complex
- target_id
- created_at

### `saved_searches`

- id
- user_id
- name
- filters_json
- bounds_json
- alert_enabled
- created_at
- updated_at

### `inquiries`

- id
- user_id
- property_id
- agent_id
- message
- phone
- status
- created_at

## 4. Geospatial Query Pattern

Map search should query by current bounds:

- north
- south
- east
- west
- zoom
- filters

The backend returns:

- listing pins for the visible area
- cluster pins when zoomed out
- listing cards for the current panel
- total count

## 5. API Draft

### Public

- `GET /api/properties`
- `GET /api/properties/:id`
- `GET /api/complexes`
- `GET /api/complexes/:id`
- `GET /api/search`
- `GET /api/transactions`

### Authenticated

- `GET /api/favorites`
- `POST /api/favorites`
- `DELETE /api/favorites/:id`
- `GET /api/saved-searches`
- `POST /api/saved-searches`
- `POST /api/inquiries`

### Admin

- `GET /api/admin/properties`
- `POST /api/admin/properties`
- `PATCH /api/admin/properties/:id`
- `POST /api/admin/properties/:id/images`
- `PATCH /api/admin/properties/:id/status`

## 6. Scoring V1

### Residence Score

Inputs:

- transit distance
- school distance
- amenity count
- building age
- parking availability
- transaction stability

Output:

- score from 0 to 100
- visible explanation by category

### Price Context

Inputs:

- asking price
- recent transaction median
- area average
- transaction volume
- listing count

Output:

- below range, near range, above range
- percentage distance from recent comparable transactions

## 7. Performance Notes

- Use bounds-based queries instead of loading all listings.
- Use clustering for low zoom levels.
- Paginate listing cards separately from pins.
- Cache public region and complex metadata.
- Defer heavy transaction charts until complex detail loads.

## 8. Legal And Data Safety

- Do not scrape or store proprietary listings from Naver Real Estate, Hogangnono, or similar services.
- Use official public datasets or partner feeds.
- Store source metadata for all imported records.
- Keep benchmark references in product/design notes only, not as copied implementation artifacts.
