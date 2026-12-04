# Bean Scene Implementation Tasks

This file is the chronological implementation backlog for the Bean Scene Ordering System.

Priority levels:

- **P0**: Required for a usable or releasable MVP.
- **P1**: Required for the complete agreed feature set.
- **P2**: Important quality or usability work.
- **P3**: Optional polish or enhancement.

Tasks should generally be completed in file order. Dependencies identify tasks that must be complete or sufficiently understood before work begins.

## Phase 1: Project Setup

- [x] **TASK-001 - Initialise the Expo React Native application**
  - Priority: P0
  - Dependencies: None
  - Create the project using npm and Expo.
  - Enable TypeScript strict mode.
  - Confirm the Android development workflow starts successfully.

- [x] **TASK-002 - Establish the project structure**
  - Priority: P0
  - Dependencies: TASK-001
  - Create feature-oriented folders for authentication, menu, categories, orders, tables, staff, reports and shared UI.
  - Create folders for API, storage, hooks, types, utilities, constants and theme.
  - Keep the structure small and understandable.

- [x] **TASK-003 - Configure environment variables**
  - Priority: P0
  - Dependencies: TASK-001
  - Add public Expo environment configuration for the API origin.
  - Provide an example environment file with non-sensitive values.
  - Do not assume that `localhost` on an Android tablet reaches the development computer.
  - Validate required configuration at startup.

- [x] **TASK-004 - Add and configure Open Sans**
  - Priority: P1
  - Dependencies: TASK-001
  - Install or bundle Open Sans through an Expo-compatible method.
  - Configure Open Sans as the default font.
  - Configure Open Sans Light for headings.
  - Define an Arial and generic sans-serif fallback.

- [x] **TASK-005 - Create the app theme**
  - Priority: P0
  - Dependencies: TASK-001
  - Add the Bean Scene primary and secondary hex colours.
  - Define typography, spacing, radii, touch targets and text styles.
  - Enforce a minimum 13px body text size.
  - Use text and icons alongside status colours.

- [x] **TASK-006 - Add Bean Scene branding assets**
  - Priority: P1
  - Dependencies: TASK-001
  - Add the primary logo for light backgrounds.
  - Add the secondary logo for dark backgrounds.
  - Prefer SVG assets; use PNG where SVG is unavailable.
  - Preserve the style guide's minimum whitespace and tablet logo sizing guidance.
  - Record the asset gap if production-quality assets are not supplied.

- [x] **TASK-007 - Create reusable UI primitives**
  - Priority: P0
  - Dependencies: TASK-002, TASK-005
  - Create accessible primary and secondary buttons.
  - Create text inputs, cards, badges, empty states and loading indicators.
  - Create confirmation dialogs and concise error-message components.
  - Ensure large touch targets and tablet-friendly spacing.

## Phase 2: API Foundation

- [x] **TASK-008 - Generate or define shared API TypeScript types**
  - Priority: P0
  - Dependencies: TASK-002
  - Align types with `api-docs.json`.
  - Define response envelopes, pagination, staff, category, menu, table, order and report types.
  - Avoid duplicate or manually drifting API definitions.

- [x] **TASK-009 - Build the central API client**
  - Priority: P0
  - Dependencies: TASK-003, TASK-008
  - Read the configured API origin.
  - Apply `/api/v1` consistently.
  - Attach bearer tokens to protected requests.
  - Set JSON content types for JSON request bodies.
  - Support request bodies, query parameters, headers and network timeouts.

- [x] **TASK-010 - Implement API response handling**
  - Priority: P0
  - Dependencies: TASK-009
  - Parse success envelopes containing `success`, `message` and `data`.
  - Parse error envelopes containing `success`, `message` and `errors`.
  - Distinguish network failures, malformed responses and HTTP response failures.
  - Do not expose stack traces or raw server details.

- [x] **TASK-011 - Implement status-code handling**
  - Priority: P0
  - Dependencies: TASK-010
  - Clear the local session and navigate to login on `401`.
  - Display a permission message on `403`.
  - Display validation, not-found, conflict and server-error states appropriately.

- [x] **TASK-012 - Add API health integration**
  - Priority: P2
  - Dependencies: TASK-009
  - Add `GET /` to a small health or configuration check.
  - Use the result only for app diagnostics or connectivity feedback.

- [x] **TASK-013 - Create endpoint service modules**
  - Priority: P0
  - Dependencies: TASK-009
  - Create authentication, staff, category, menu, table, order and report service functions.
  - Match exact paths, methods and documented request fields.
  - Keep HTTP operations outside presentational components.

## Phase 3: Authentication and Session

- [x] **TASK-014 - Create secure token storage**
  - Priority: P0
  - Dependencies: TASK-002
  - Use an Expo-compatible secure storage package.
  - Store only the access token and required authenticated staff identity.
  - Never store tokens in plain application storage.

- [x] **TASK-015 - Create authentication state**
  - Priority: P0
  - Dependencies: TASK-013, TASK-014
  - Store the authenticated staff ID, name, email and role.
  - Expose login, logout and session-restoration actions.
  - Preserve a clear unauthenticated state.

- [x] **TASK-016 - Build the login screen**
  - Priority: P0
  - Dependencies: TASK-007, TASK-013, TASK-015
  - Add email and password fields.
  - Submit `POST /auth/login`.
  - Validate required fields before the request.
  - Add loading, validation and actionable authentication error states.

- [x] **TASK-017 - Store the login session**
  - Priority: P0
  - Dependencies: TASK-014, TASK-015, TASK-016
  - Save the access token securely.
  - Store API-provided staff information.
  - Support `Bearer` token type and `expiresIn`.

- [x] **TASK-018 - Restore existing sessions**
  - Priority: P0
  - Dependencies: TASK-014, TASK-015
  - Restore a valid saved session at startup.
  - Handle missing or rejected sessions.
  - Clear invalid sessions and return to login.

- [x] **TASK-019 - Implement logout**
  - Priority: P0
  - Dependencies: TASK-015, TASK-016
  - Call `POST /auth/logout` where appropriate.
  - Clear local token and application state regardless of API acknowledgement.
  - Return to login.

- [x] **TASK-020 - Configure role-aware navigation**
  - Priority: P0
  - Dependencies: TASK-015
  - Show staff functionality for `staff`.
  - Show manager-only navigation for `manager`.
  - Do not assume a kitchen role exists.
  - Treat hidden controls only as UI behaviour, not API authorisation.

## Phase 4: Connectivity and Offline Menu

- [x] **TASK-021 - Add Expo-compatible connectivity detection**
  - Priority: P0
  - Dependencies: TASK-001
  - Detect connected, disconnected and uncertain connectivity states.
  - Expose the state through a small shared hook or store.

- [x] **TASK-022 - Implement menu snapshot storage**
  - Priority: P0
  - Dependencies: TASK-014
  - Persist the latest snapshot, ETag and retrieval state locally.
  - Store categories and available menu items from the snapshot.
  - Keep the snapshot separate from server operation state.

- [x] **TASK-023 - Implement snapshot retrieval and ETag revalidation**
  - Priority: P0
  - Dependencies: TASK-013, TASK-022
  - Call `GET /menu-items/snapshot`.
  - Send `If-None-Match` using the stored ETag.
  - Keep the cache unchanged on `304`.
  - Replace snapshot and ETag on `200`.

- [x] **TASK-024 - Implement cached startup menu display**
  - Priority: P0
  - Dependencies: TASK-021, TASK-022, TASK-023
  - Display cached data immediately when available.
  - Revalidate from the API after startup.
  - Clearly distinguish cached and live data where appropriate.

- [x] **TASK-025 - Build offline and no-cache states**
  - Priority: P0
  - Dependencies: TASK-021, TASK-022
  - Show a persistent offline notice while disconnected.
  - Show the cached menu when one exists.
  - Show a clear first-launch no-cache state.

- [x] **TASK-026 - Block server operations offline**
  - Priority: P0
  - Dependencies: TASK-021
  - Block order creation and updates.
  - Block status changes and cancellation.
  - Block manager CRUD operations.
  - Do not queue or claim to synchronise offline changes.

## Phase 5: Menu Browsing

- [x] **TASK-027 - Build the menu list**
  - Priority: P0
  - Dependencies: TASK-007, TASK-013, TASK-024
  - Retrieve menu items from `GET /menu-items`.
  - Display name, price, category, availability, tags and photo.
  - Use a tablet-appropriate scrollable grid or list.

- [x] **TASK-028 - Add category browsing**
  - Priority: P0
  - Dependencies: TASK-013, TASK-027
  - Get categories from `GET /categories`.
  - Filter menu items using the API `category` parameter.
  - Preserve a clear All Categories option.

- [x] **TASK-029 - Add menu search and filters**
  - Priority: P1
  - Dependencies: TASK-027
  - Add `search`, `dietary`, `allergen`, `availability`, `sortBy` and `sortOrder`.
  - Send only documented values and parameters.
  - Add loading and empty states.

- [x] **TASK-030 - Add menu item detail view**
  - Priority: P0
  - Dependencies: TASK-027
  - Display description, photo, price, tags and notes.
  - Display availability clearly.
  - Prevent unavailable items from being added to an order.

- [x] **TASK-031 - Add menu image fallbacks**
  - Priority: P1
  - Dependencies: TASK-027
  - Load only documented `photoUrl` values.
  - Show a styled fallback for missing or failed images.
  - Do not implement photo uploads.

- [x] **TASK-032 - Add paginated menu loading**
  - Priority: P1
  - Dependencies: TASK-027
  - Respect `page`, `limit`, `total` and `totalPages`.
  - Use a documented maximum limit of 50.
  - Avoid repeated or duplicate page requests.

## Phase 6: Tables

- [x] **TASK-033 - Build table retrieval**
  - Priority: P0
  - Dependencies: TASK-013
  - Call `GET /tables`.
  - Display table number, section, capacity and status.
  - Use exact statuses: `Available`, `Occupied`, `Reserved` and `Out of service`.

- [x] **TASK-034 - Build table selection**
  - Priority: P0
  - Dependencies: TASK-007, TASK-033
  - Allow clear table selection using API table IDs.
  - Indicate unavailable or occupied tables.
  - Prevent an order from proceeding without a selected table.

- [x] **TASK-035 - Build manager table administration**
  - Priority: P1
  - Dependencies: TASK-020, TASK-033
  - Add create, detail, replace, partial update and delete operations.
  - Validate positive table number and capacity.
  - Require confirmation for deletion.
  - Display uniqueness and referenced-record conflicts clearly.

## Phase 7: Order Creation

- [x] **TASK-036 - Create order-entry state**
  - Priority: P0
  - Dependencies: TASK-027, TASK-033
  - Store selected table and selected menu items.
  - Store quantity and optional dietary, special-request and note fields.
  - Preserve state through recoverable validation and API errors.

- [x] **TASK-037 - Add order item controls**
  - Priority: P0
  - Dependencies: TASK-036
  - Allow positive whole-number quantities.
  - Prevent unavailable menu items from being added.
  - Provide accessible add, remove and quantity controls.

- [x] **TASK-038 - Build order review**
  - Priority: P0
  - Dependencies: TASK-036, TASK-037
  - Review table, item quantities and request fields before submission.
  - Do not display or send client-calculated unit prices or totals.

- [x] **TASK-039 - Submit order creation**
  - Priority: P0
  - Dependencies: TASK-013, TASK-026, TASK-036, TASK-038
  - Submit `POST /orders` with table ID and `OrderItemInput` records.
  - Include only documented optional fields.
  - Prevent duplicate submissions.
  - Confirm success only after API acknowledgement.

- [x] **TASK-040 - Handle order creation conflicts**
  - Priority: P0
  - Dependencies: TASK-039
  - Display one-active-order conflict information clearly.
  - Preserve entered data for recoverable errors.
  - Redirect or refresh table availability after conflict resolution.

## Phase 8: Order Viewing and Fulfilment

- [x] **TASK-041 - Build order list**
  - Priority: P0
  - Dependencies: TASK-013
  - Call `GET /orders`.
  - Support `page`, `limit`, `status`, `table` and `createdBy` filters.
  - Respect staff ownership and manager-wide access.

- [x] **TASK-042 - Build order detail**
  - Priority: P0
  - Dependencies: TASK-041
  - Call `GET /orders/{id}`.
  - Display table, creator, status, dates, items, requests and API-provided prices.
  - Display the supplied `completedAt` when present.

- [x] **TASK-043 - Add manual refresh and screen return refresh**
  - Priority: P0
  - Dependencies: TASK-041
  - Add a clear manual refresh action.
  - Refresh order data when the order screen is re-entered.
  - Avoid excessive timed requests.

- [x] **TASK-044 - Build the kitchen or fulfilment presentation**
  - Priority: P0
  - Dependencies: TASK-042
  - Highlight table, order time, status, quantities and request information.
  - Use exact status values and clear text alongside status colours.
  - Keep common actions easily reachable on tablets.

- [x] **TASK-045 - Implement permitted status transitions**
  - Priority: P0
  - Dependencies: TASK-013, TASK-041
  - Submit `PATCH /orders/{id}/status`.
  - Present transitions only according to API permissions and workflow.
  - Display workflow `409` conflicts clearly.

- [x] **TASK-046 - Implement order cancellation**
  - Priority: P0
  - Dependencies: TASK-013, TASK-041
  - Submit `POST /orders/{id}/cancel`.
  - Require confirmation.
  - Respect ownership and workflow rules.

- [x] **TASK-047 - Implement active order editing**
  - Priority: P1
  - Dependencies: TASK-013, TASK-041
  - Submit `PATCH /orders/{id}` only for active orders.
  - Support documented table, item, special request and notes fields.
  - Preserve input after recoverable errors.
  - Do not infer edits or fields unsupported by the API.

## Phase 9: Manager Category Administration

- [ ] **TASK-048 - Build category list and detail**
  - Priority: P1
  - Dependencies: TASK-020, TASK-013
  - Call `GET /categories`.
  - Support pagination.
  - Display category name and description.

- [ ] **TASK-049 - Implement category create and update**
  - Priority: P1
  - Dependencies: TASK-048
  - Submit `POST /categories`.
  - Support `PUT` replacement and `PATCH` partial update.
  - Use only name and description fields.

- [ ] **TASK-050 - Implement category deletion**
  - Priority: P1
  - Dependencies: TASK-048
  - Require confirmation.
  - Call `DELETE /categories/{id}`.
  - Display referenced-category conflicts clearly.

## Phase 10: Manager Menu Administration

- [ ] **TASK-051 - Build manager menu item administration**
  - Priority: P1
  - Dependencies: TASK-020, TASK-027
  - Provide a manager menu list and detail view.
  - Display category ID, availability, prices and tag structures.

- [ ] **TASK-052 - Implement menu item create**
  - Priority: P1
  - Dependencies: TASK-051
  - Submit documented create fields.
  - Validate price and category.
  - Use `photoUrl` only as a URL field; do not implement uploads.

- [ ] **TASK-053 - Implement menu item replace and patch**
  - Priority: P1
  - Dependencies: TASK-051
  - Support `PUT /menu-items/{id}` and `PATCH /menu-items/{id}`.
  - Allow description and `photoUrl` to be cleared where supported.

- [ ] **TASK-054 - Implement menu item deletion**
  - Priority: P1
  - Dependencies: TASK-051
  - Require confirmation.
  - Call `DELETE /menu-items/{id}`.
  - Display referenced-menu conflicts clearly.

## Phase 11: Manager Staff Administration

- [ ] **TASK-055 - Build paginated staff list**
  - Priority: P1
  - Dependencies: TASK-020, TASK-013
  - Call `GET /staff`.
  - Display ID, name, email and role.
  - Never display passwords or password hashes.

- [ ] **TASK-056 - Implement staff create**
  - Priority: P1
  - Dependencies: TASK-055
  - Submit `name`, `email`, `password` and optional `role`.
  - Default omitted role to `staff`.
  - Use email validation.

- [ ] **TASK-057 - Implement staff detail and update**
  - Priority: P1
  - Dependencies: TASK-055
  - Support staff detail, replace and partial update operations.
  - Leave password unchanged when omitted.
  - Prevent a manager from changing their own role.

- [ ] **TASK-058 - Implement staff deletion**
  - Priority: P1
  - Dependencies: TASK-055
  - Call `DELETE /staff/{id}`.
  - Require confirmation.
  - Display conflicts or not-found states clearly.

## Phase 12: Manager Reports

- [ ] **TASK-059 - Build order report screen**
  - Priority: P1
  - Dependencies: TASK-020, TASK-013
  - Call `GET /reports/orders`.
  - Display `inProgressCount`, `completedCount` and `matchingOrderCount`.
  - Display matching orders.

- [ ] **TASK-060 - Add report filters**
  - Priority: P1
  - Dependencies: TASK-059
  - Add `startDate`, `endDate`, `createdBy`, `table` and `status`.
  - Implement endDate as the entire UTC day.
  - Use API-returned counts rather than calculating totals locally.

## Phase 13: Validation and User Experience

- [ ] **TASK-061 - Implement responsive tablet layouts**
  - Priority: P0
  - Dependencies: TASK-005, TASK-007
  - Support small and large Android tablets.
  - Support portrait and landscape orientations.
  - Keep forms, dialogs and actions usable at each size.

- [ ] **TASK-062 - Complete loading, empty and error states**
  - Priority: P0
  - Dependencies: TASK-007
  - Add states to menu, table, order, staff, category and report views.
  - Preserve recoverable form input.
  - Avoid broad catches or silent failures.

- [ ] **TASK-063 - Add accessible labels and contrast**
  - Priority: P1
  - Dependencies: TASK-005, TASK-007
  - Add accessibility labels to controls.
  - Check text and icon contrast.
  - Avoid colour-only status or availability communication.
  - Limit all-caps copy to short labels and headings.

- [ ] **TASK-064 - Prevent accidental duplicate actions**
  - Priority: P0
  - Dependencies: TASK-007
  - Disable or guard pending login, create, update and delete actions.
  - Avoid duplicate order submissions.

- [ ] **TASK-065 - Improve retry and slow-network behaviour**
  - Priority: P2
  - Dependencies: TASK-009, TASK-021
  - Provide a documented timeout.
  - Add retry affordances for recoverable network failures.
  - Avoid repeated retries or excessive API calls.

- [ ] **TASK-066 - Review user-facing copy**
  - Priority: P2
  - Dependencies: TASK-061, TASK-062
  - Use concise Australian English.
  - Do not expose internal API errors or stack traces.
  - Ensure success copy is shown only after API confirmation.

## Phase 14: Verification

- [ ] **TASK-067 - Add no automated-test framework unless established**
  - Priority: P2
  - Dependencies: TASK-001
  - Use practical manual verification for this university project.
  - Do not introduce a test framework solely for task completion.

- [ ] **TASK-068 - Verify authentication and session lifecycle**
  - Priority: P0
  - Dependencies: TASK-014 through TASK-020
  - Test staff and manager login and logout.
  - Test session restoration and expired or rejected sessions.
  - Verify manager and staff navigation.

- [ ] **TASK-069 - Verify menu and offline behaviour**
  - Priority: P0
  - Dependencies: TASK-023 through TASK-032
  - Test live menu, cache revalidation, `304`, `200` and offline display.
  - Test first-launch offline use.
  - Verify unavailable items cannot be ordered.

- [ ] **TASK-070 - Verify tables and order creation**
  - Priority: P0
  - Dependencies: TASK-033 through TASK-040
  - Test table selection, quantities and order requests.
  - Test active table conflicts and server-calculated totals.
  - Verify no order succeeds while offline.

- [ ] **TASK-071 - Verify order workflow**
  - Priority: P0
  - Dependencies: TASK-041 through TASK-047
  - Test permitted status transitions, cancellation and active order editing.
  - Test staff ownership restrictions and manager access.
  - Test invalid workflow conflict responses.

- [ ] **TASK-072 - Verify manager CRUD and reports**
  - Priority: P1
  - Dependencies: TASK-048 through TASK-060
  - Test category, menu, table, staff and report operations.
  - Test confirmation and referenced-record conflicts.
  - Do not modify or delete existing records without permission.

- [ ] **TASK-073 - Verify API error handling**
  - Priority: P0
  - Dependencies: TASK-011, TASK-062
  - Test `400`, `401`, `403`, `404`, `409`, `500`, malformed and network failures.
  - Verify field-level validation where available.
  - Verify raw server details are not shown.

- [ ] **TASK-074 - Verify tablet layouts**
  - Priority: P0
  - Dependencies: TASK-061
  - Test small and large Android tablet sizes.
  - Test portrait and landscape orientations.
  - Test forms, dialogs, lists and important actions.

- [ ] **TASK-075 - Verify Expo build or run readiness**
  - Priority: P0
  - Dependencies: TASK-001 through TASK-074
  - Run TypeScript verification.
  - Run the app on Android.
  - Confirm environment and API configuration are usable.
  - Record unresolved API permission gaps rather than bypassing them.

## Definition of Done

An implementation task is complete only when:

- the task is implemented and visible in the relevant app workflow;
- TypeScript strict mode remains satisfied;
- API fields and endpoints match `api-docs.json`;
- role and ownership rules remain API-authoritative;
- loading, empty, validation, error and offline states are handled;
- the interface is usable on Android tablets in portrait and landscape;
- the relevant manual verification in Phase 14 is complete;
- no server operation is represented as successful unless the API confirms it.
