- Pricelist data lives in `pricelist_items` (one row per item, `category` column); bulk updates go through the admin/staff-only `replace_pricelist` RPC so an Excel import replaces a category atomically.

- Oil pricelist uses dedicated item_code, item_name and unit columns with category-aware parsing, search and views; this preserves the Excel meaning without overloading tire fields.

- Pricelist item names and inline vehicle details use `PricelistItemName` with ResizeObserver-based overflow detection; this keeps the conditional detail control accurate when the available width changes.

- Dashboard main headings belong to `AdminLayout`; panels keep only distinct section headings. Detail pages opt out with `showPageHeading={false}` and render their own specific `h1`, preventing duplicate titles without hiding navigation or actions.
- SPK reads use bounded requests with explicit failure/retry states; optional branch metadata loads after the record, so connection failures cannot leave saved documents waiting indefinitely.
- App updates are never mandatory: the shared `requiresNativeUpdate` predicate returns false so the route gate and force dialog stay off; update notices (UpdateDialogHost, UpdateAvailableToast, VersionGate, UpdatePopup) are not mounted; admins push new web code with Force Refresh.
- Native version comparisons read App.getInfo (installed versionName/versionCode), never Vite's web build timestamp; realtime native events recheck the same source to keep enforcement consistent.
- Published `app_releases` rows must carry the Android versionCode as `build_number` (required by the release form); the registry returns null for a missing build, because installed AABs compare it against their own versionCode and a date fallback makes every phone look outdated.
- Keep public active-banner SELECT separate from authenticated staff SELECT on `home_banners`; this avoids anonymous role-helper evaluation while preserving existing write policies.
- Policy target changes must use an audited inventory guard and compare complete policy snapshots with only approved roles replaced; this prevents expression drift and out-of-scope changes for transactions, master data, and operational data.
- Catalog detail URLs include a readable name and stable UUID; resolve active records by UUID to avoid schema changes and slug collisions.
- Catalog detail metadata is owned by Helmet; BrandingSync and SEOMeta skip product metadata, and SEOMeta releases its own canonical on route changes with no static canonical, preventing overwrites and duplicate links. Client-only tags do not guarantee social crawler previews.
- Customer-detail loyalty adjustments use the existing `adjust_loyalty_points` RPC with signed amounts and the authenticated actor; refresh balance/history after success to preserve atomic accounting and server-side authorization.
- Home search links carry category and `q` into the catalog; initialize and refresh catalog search from `q` so direct links and in-app navigation retain the query.
- Loyalty tabs are controlled by router URL state through the shared tab resolver, with legacy voucher hashes supported, so navigation and browser history cannot leave a stale active tab.

- Customer verification filters synchronize with URL parameters and preserve unrelated query parameters, so dashboard deep links and browser history retain the selected list.
- Account favorites and cart items are user-owned database rows with owner-only writes and combined owner/staff reads; cart rows store no prices so booking pricing remains server-calculated.

- Restore homepage presentation through its page and home-only components, without rolling back catalog, booking, authentication or database code; this preserves independently shipped features.
- All customer pages using Navbar opt into the shared solid neutral mobile header without a route allowlist; keep desktop surfaces and scroll styling independent so new pages inherit the approved mobile appearance.
- Shared Navbar uses a mobile-only marker for the rounded lower edge and home shadow token, overriding legacy shadow resets without changing surfaces, controls or desktop geometry.
- Use the homepage surface token for mobile header, spacer, canvas and runtime theme color; keeping one source prevents status-bar seams after scrolling.
- Keep the homepage header and descendants free of refraction filters, and target notification counts separately from icon colors so global glass rules cannot obscure them.
- Mobile homepage content scrolls inside `[data-home-scroll]` below the fixed header and real status strip; scroll consumers must use that element on mobile and the window elsewhere to preserve navigation and refresh behavior.
- The home account SPK chart groups vehicle-owned, non-deleted, non-cancelled records over the latest six calendar months, with a separate exact total query; this avoids demo metrics and unrelated vehicle history.
- Home account cards use equal fixed-token inset on all four sides and independent flex columns anchored at top and bottom; avoid shared row stretching that creates empty gaps inside the account information.

- Mobile login uses a ratio-preserving photograph outside its swipe-locked form layer, a tokenized white fade and page-scoped white document surface; keep the OTP submit arrow beside the phone input so the reference layout does not change authentication behavior.
- Catalog service cards and their loading placeholders share a two-column mobile grid with square media above details and a separate action row; keep tire search/results independent to preserve their specialized presentation.

- Product detail uses Navbar headerActions for a solid neutral back/share-only header, keeping controls outside media and preserving shared navigation elsewhere; media renders at its natural ratio with auto height; keep product headings below it and round the lower media corners without borders or shadows. Information surfaces use card/border tokens over a contrasting page surface so boxes remain distinct in both themes.
- Feedback uses Navbar headerActions with a single back action to /profile, so it returns to Account without altering the public feedback form or shared navigation.
- Legal pages use Navbar headerActions with a single back action to /profile, so every legal document returns to Account without changing document content or complaint forms.
- Booking's custom mobile header is fixed with an opaque theme surface, safe-area spacer and the shared home edge shadow; keep these changes isolated from shared Navbar and booking logic.

- The home account and vehicle card opts into the shared order-card glass surface through its own marker class instead of the solid-home-surface marker, so both cards stay visually identical in both themes; keep the marker when restyling either card.
- Scope content-sized account actions to home-account-action and apply home-account-stat to Poin, Voucher, Ganti and Lihat riwayat for shared rounded-box geometry; this prevents global glass rules from stretching or recoloring other buttons.
- Home category tiles use the existing glisses-tile surface marker while svc3d-tile owns their geometry, so order-card styling cannot move the icons, labels or tilted boxes.
- Home account interior dividers stay invisible while transparent border tracks retain geometry; account information and the vehicle name use local offsets so actions and chart positions remain stable.
- Shared Card defaults use stroban-box and neutral Button outline/box variants use stroban-btn-box with global surface tokens; keep sizing and business behavior independent, exclude solid/primary/booking-selection surfaces, and restrict shared effects to screen media to protect printed documents.
- Paint the home search, bottom dock and booking CTA rim with shared card border/rim/shadow tokens on screen-only, pointer-transparent pseudo-elements; retain existing border widths and solid surfaces to prevent content or navigation changes.
- Catalog active-category indicators use the existing active state and a pointer-transparent primary-colored span; reserve scroller paint space with offset padding so the line is not clipped and tab coordinates stay unchanged.
- Home recommendations use the first five active services ordered by sort_order, matching the catalog All category and its original prices, not tire click ranking; preserve content-sized Cards and direct product links so home and catalog share the same source.
- Recommendation images prefer catalog thumbnails, then image media, then image_url; bottom-align text actions and media so missing legacy image_url values do not hide catalog photos or misalign actions.
- Entire recommendation Cards open catalogProductPath for each item's stable ID with click and keyboard activation; this preserves exact product navigation without nested arrow controls or invented prices.
- Scope tire search and quick-filter paint to tire-smart-search with shared surface tokens and theme-aware text; this prevents legacy glass overrides from muting inactive filters without changing catalog behavior.
- Home account card rows align across columns: preserve the greeting/vehicle and account-name/plate/Ganti offsets and line boxes; trim only the spacer below the plate row to compact the card, keeping both columns bottom-anchored so lower groups move together.
- The home account bar reads `get_my_points_bar` (own balance over the `balance_bar_target` key stored in the loyalty tier setting); tier promotion and the Profile/Loyalty tier bars keep using `get_my_loyalty_tier`, so the two rules never share a field.
- Exclude the labeled account balance progressbar from legacy glass background selectors and scope its track override to home-account-card on screen only; this keeps the empty track visible without changing other bars or dimensions.

- Cart mutations wait for hydration, use the latest quantity and serialize writes; Booking initializes selections from the hydrated cart before mirroring edits, preventing refresh resets.
