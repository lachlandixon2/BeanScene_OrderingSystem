# Product Requirements Document

## 1. Document Purpose

This document defines the complete product requirements for the Bean Scene Ordering System mobile application.

The app is an Android tablet application for restaurant staff. It is built with React Native and Expo, uses TypeScript, and communicates with the existing Bean Scene REST API described by `api-docs.json`.

This is a university assignment and learning project. Requirements should be implemented using clear, maintainable code rather than unnecessary complexity.

## 2. Product Summary

Bean Scene Ordering System allows staff to:

- log in with API-issued credentials;
- browse and search an available menu;
- continue browsing a cached menu while offline;
- select restaurant tables;
- create customer orders;
- view active and historical orders;
- update permitted order statuses;
- cancel permitted orders;
- manage categories and menu items where authorised;
- manage staff accounts where authorised;
- view order activity reports where authorised.

The app is staff-facing only. It must not present guest-facing functionality or customer accounts.

## 3. Goals

1. Provide fast, reliable order entry on an Android tablet.
2. Give waitstaff clear access to menu and table information.
3. Present order information clearly for kitchen or fulfilment workflows.
4. Restrict manager functionality to authorised manager users.
5. Preserve the latest menu snapshot for read-only offline browsing.
6. Keep API authorisation and server-side validation authoritative.
7. Support responsive portrait and landscape layouts.
8. Provide an implementation-ready baseline for creating a discrete `TASKS.md`.

## 4. Visual Identity

The app shall follow the supplied Bean Scene Corporate Style Guide.

### 4.1 Logo

- Use the primary logo on light backgrounds.
- Use the secondary logo on dark backgrounds.
- Preserve adequate whitespace around the logo.
- Use vector SVG assets where available and PNG assets otherwise.
- Recommended minimum digital logo widths are 150px for tablets and 120px for mobile.
- The logo in the style guide PDF is reference artwork; separate production-quality logo asset files must be supplied or exported before implementation.

### 4.2 Typography

- Open Sans shall be the default body and interface typeface.
- Open Sans Light shall be used for headings.
- Tangerine shall be reserved for large titles or major display headings.
- Arial shall be used as a fallback where Open Sans is unavailable, followed by a generic sans-serif typeface.
- Body copy shall be at least 13px on screen.
- All-caps text shall be limited to short labels, menus and headings.

### 4.3 Colour

The primary colour palette shall be:

- Bean Dark Blue: `#083944`
- Bean Mid Blue: `#2F6672`
- Bean Light Blue: `#4AA1B5`
- White: `#FFFFFF`

The secondary palette shall be used sparingly:

- Bean Gold: `#EBC136`
- Bean Pale Gold: `#F8E8B5`
- Bean Dark Gold: `#CC9E09`
- Bean Light Grey: `#E0E0E0`

The interface shall apply the palette as follows:

- main headings use Bean Light Blue;
- sub-headings use Bean Dark Blue;
- further sub-headings use Bean Mid Blue;
- body text uses Bean Dark Blue;
- hyperlinks and primary actions use Bean Light Blue;
- Bean Gold or Bean Dark Gold may be used as backup action colours.

### 4.4 Accessibility

The interface shall meet WCAG 2.0 Level A as a minimum and shall aspire to Level AA.

Foreground text, icons and interactive elements shall maintain clear colour contrast against their backgrounds.

Status and availability shall not be communicated by colour alone.

## 5. Non-goals

The following are not included unless the supplied OpenAPI contract explicitly supports them:

- guest-facing ordering;
- customer accounts or customer profiles;
- a separate client-side backend or database;
- a kitchen role that is not defined by the API;
- menu photo uploads;
- payment processing;
- offline order creation or offline order updates;
- queued or synchronised offline orders;
- client-side API authorisation enforcement that replaces server authorisation;
- replacement or duplication of API-calculated order totals;
- automated test infrastructure that is not already established;
- modification of the supplied API specification.

## 6. Users and Roles

### 6.1 Staff

Staff use the app to browse the menu, select tables, create orders, and perform order actions permitted by the API.

### 6.2 Manager

Managers have all staff capabilities and may access:

- category administration;
- menu item administration;
- staff account administration;
- order reports;
- orders and order actions permitted by the API.

### 6.3 Role assumptions

- The authenticated user's API-provided role determines which navigation items and actions are shown.
- The only API role values are `staff` and `manager`.
- Manager-only functions must not be presented to ordinary staff.
- Hidden controls are not a substitute for API authorisation.
- The app must not assume that a separate kitchen role exists.
- Order ownership and resource permissions must be handled according to the API response.
- If the API does not permit staff to view or fulfil the required order set, the implementation must identify this as an API permission gap rather than bypassing it in the client.

## 7. Source-of-truth API contract

The supplied `api-docs.json` OpenAPI document is the implementation contract.

The document must define:

- API origin and environment configuration;
- authentication endpoints;
- endpoint paths and HTTP methods;
- query parameters;
- request bodies;
- response envelopes and schemas;
- pagination metadata;
- role permissions;
- status transitions;
- editable resource fields;
- report filters and response fields.

No endpoint, field, status, permission or response shape may be invented where it is absent from the API contract.

The API contract is now available as `api-docs.json`. It shall remain the source of truth if implementation details differ from the general constitution or this PRD.

## 8. Functional Requirements

## FR-1 Authentication

### FR-1.1 Login

The app shall provide a staff login screen with:

- email input;
- password input;
- loading feedback;
- field or general validation feedback;
- an actionable authentication error state.

The app shall authenticate with `POST /auth/login` using the documented request fields.

A successful login response shall provide a session containing:

- `accessToken`;
- `tokenType`, with the documented value `Bearer`;
- `expiresIn`;
- `staff.id`;
- `staff.name`;
- `staff.email`;
- `staff.role`, which is either `staff` or `manager`.

### FR-1.2 Secure session storage

The app shall store authentication credentials using an Expo-compatible secure storage mechanism.

JWT access tokens shall not be stored in plain, unprotected application storage.

### FR-1.3 Session restoration

The app shall restore an authenticated session when appropriate.

The app shall handle a missing, invalid or expired session by returning the user to login.

### FR-1.4 Protected requests

Protected API requests shall include the returned JWT as a bearer token.

### FR-1.5 Logout

Logout shall:

- call `POST /auth/logout` where appropriate;
- discard the local access token;
- clear authenticated application state;
- return the user to the login screen.

The app shall recognise that API logout is stateless and that a JWT may remain valid on the API until expiry.

### FR-1.6 HTTP authentication handling

- `401` shall clear the invalid session and direct the user to login.
- `403` shall display a permission-denied message.
- `400` shall display validation or invalid-request feedback.
- `404` shall display a resource-not-found message.
- `409` shall display the relevant conflict message.
- `500` shall display a concise unexpected-server-error message.
- Network or timeout failures shall be separate from API response failures.

## FR-2 Navigation and Role-aware Experience

The app shall provide a task-based navigation experience that allows staff to move between:

- menu browsing;
- order creation;
- order viewing and permitted actions;
- staff-appropriate account functionality.

Manager-only navigation shall be limited to managers based on the API-provided role.

The app shall use a responsive task-based layout:

- menus and order lists shall remain usable in portrait and landscape orientations;
- important actions shall remain visible or easily reachable;
- smaller tablets shall use compact but usable layouts;
- larger tablets shall make productive use of available space.

## FR-3 Menu Browsing

### FR-3.1 Menu list

The app shall retrieve and display menu items using the documented menu endpoints.

Each menu item shall display the documented available information, including where supplied:

- `id`;
- `name`;
- `description`;
- `price`;
- `photoUrl`;
- `allergens.tags` and `allergens.notes`;
- `dietaryRequirements.tags` and `dietaryRequirements.notes`;
- `availability`;
- `category` ID.

Unavailable menu items shall be visibly identified.

Unavailable menu items shall not be selectable for a new order.

### FR-3.2 Category browsing

The app shall allow users to browse menu items by documented category.

### FR-3.3 Search

The app shall provide menu search using the documented search parameter or parameters.

### FR-3.4 Menu filters and sorting

Where supported by the API, the app shall allow or expose:

- `search`;
- `category`;
- `dietary`;
- `allergen`;
- `availability`;
- `sortBy`;
- `sortOrder`;
- `page`;
- `limit`.

### FR-3.5 Menu item details

The app shall provide a menu item detail view or equivalent with the item's documented fields.

### FR-3.6 Menu images

The app shall use documented `photoUrl` values for menu images.

The app shall provide a visual fallback if an image cannot be loaded.

The app shall not provide or imply a photo-upload feature.

## FR-4 Offline Menu Access

### FR-4.1 Snapshot caching

The app shall cache the latest successfully retrieved menu snapshot and its ETag on the device.

The cached snapshot shall contain categories and available menu items.

### FR-4.2 Cached startup display

When a cached snapshot exists, the app shall use it for a fast initial menu display.

The app may indicate that cached data is being displayed until live revalidation succeeds.

### FR-4.3 Snapshot revalidation

When refresh or startup revalidation is attempted:

- the app shall send `If-None-Match` using the stored ETag;
- a `304` response shall retain the existing cached snapshot;
- a `200` response shall replace the cached snapshot and ETag;
- the app shall handle malformed or unexpected responses consistently.

### FR-4.4 Offline state

When network connectivity is unavailable:

- the app shall display the last cached snapshot when available;
- the app shall clearly indicate that it is offline;
- the app shall not imply that live menu data is current;
- the app shall display a clear explanatory state when no cache exists.

### FR-4.5 Server operations offline

When offline:

- order creation shall be blocked;
- order editing shall be blocked;
- order status changes shall be blocked;
- order cancellation shall be blocked;
- staff and manager CRUD operations shall be blocked;
- the app shall not claim that a server operation succeeded.

The app shall not implement an offline order queue unless a separate approved requirement is added.

### FR-4.6 Connectivity recovery

When connectivity returns, the app shall provide a sensible refresh action and remove the offline notice once the API is reachable.

## FR-5 Tables

The app shall retrieve restaurant tables from the documented tables endpoint.

For each table, the app shall display the documented available fields, including where supplied:

- `tableNumber`, a positive integer;
- `section`;
- `capacity`, a positive integer;
- `status`, which shall use exactly `Available`, `Occupied`, `Reserved` or `Out of service`.

An order shall use the API-provided table ID rather than a display name.

The app shall allow the user to select a table clearly before order submission.

The app shall handle API conflict responses if the selected table has an active order or cannot be used.

### FR-5.1 Manager table administration

Because the API exposes table maintenance endpoints, manager users shall be able to:

- view tables;
- create a table;
- update or replace a table;
- delete a table where permitted.

Table numbers shall be unique according to the API.

Referenced tables that cannot be deleted shall display the API conflict clearly.

## FR-6 Order Creation

### FR-6.1 Order prerequisites

An order shall not be submitted until:

- a table is selected;
- at least one available menu item is included;
- each quantity is a positive whole number.

The app shall prevent unavailable menu items from being added.

### FR-6.2 Order items

For each order item, the app shall submit:

- `menuItem` ID;
- `quantity`, a positive whole number.

It shall include optional documented fields such as:

- `dietaryRequirements`, with optional tags and notes;
- `specialRequest`;
- `note`.

The app shall not send unit prices or subtotal values when creating an order.

### FR-6.3 Order submission

The app shall:

- prevent duplicate submissions while a request is pending;
- preserve form input after recoverable errors;
- display a clear validation or API error state;
- show a confirmation only after API success;
- handle a table conflict as an actionable conflict.

The API shall calculate authoritative pricing and totals.

## FR-7 Order Viewing

The app shall show order information that is available from the API, including where supplied:

- `id`;
- `table` ID;
- `createdBy` ID;
- `createdAt`;
- `updatedAt`;
- `completedAt`;
- `status`;
- `items`;
- `specialRequest`;
- `notes`;
- server-calculated item `unitPrice` and `subtotal`;
- server-calculated order totals only when supplied by the API.

The app shall respect API ownership and resource permissions.

### FR-7.1 Scanning and fulfilment

Order presentation shall make information easy to scan on a tablet.

Permitted status transitions shall use clear controls and exact API status values:

- `Placed`
- `Preparing`
- `Ready`
- `Completed`
- `Cancelled`

The app shall not substitute `in-progress` for an API status.

### FR-7.2 Refresh

The app shall offer manual refresh.

The app shall refresh order data when returning to an order screen.

Timed automatic polling is optional and shall not be implemented if it would create excessive API requests.

### FR-7.3 Fulfilment permissions

The app shall only present status controls if the API permits the action for the authenticated user.

The API remains the source of truth for permitted transitions.

## FR-8 Order Editing and Cancellation

Only active orders shall be presented for editing.

If the API documents an order editing operation and its request fields:

- the app may allow permitted active-order item editing;
- the app shall preserve user input after recoverable errors;
- the app shall revalidate the order against API rules;
- the app shall not send unavailable or undocumented fields.

Cancellation shall only be presented where permitted by the API.

Destructive or workflow-changing actions shall require clear confirmation where appropriate.

## FR-9 Manager Category Administration

Managers shall be able to perform category operations exposed by the API:

- view categories;
- create a category;
- view category details;
- update a category;
- delete a category where permitted.

Create and edit forms shall use only fields documented by the API.

Delete actions shall require confirmation.

Referenced categories that cannot be deleted shall display the API conflict clearly.

## FR-10 Manager Menu Administration

Managers shall be able to perform menu item operations exposed by the API:

- view menu items;
- create a menu item;
- view menu item details;
- update a menu item;
- delete a menu item where permitted.

Create and edit forms shall use only fields documented by the API.

No photo-upload endpoint or undocumented photo field shall be introduced.

Referenced menu items that cannot be deleted shall display the API conflict clearly.

Unavailable menu items shall remain clearly identified.

## FR-11 Manager Staff Administration

Managers shall be able to perform staff operations exposed by the API:

- view staff accounts;
- create a staff account;
- view staff account details;
- update a staff account;
- deactivate or delete a staff account only if supported by the API.

Create and edit forms shall use only fields and roles documented by the API.

The app shall not hard-code staff accounts, passwords or roles.

The create operation shall accept `name`, `email`, `password` and optional `role`; omitted role defaults to `staff`.

The app shall support both replace and partial-update operations where appropriate.

A manager shall not be able to change their own role.

Destructive account actions shall require confirmation.

## FR-12 Manager Reports

The reports feature shall be manager-only.

The app shall retrieve `GET /reports/orders` and display the documented values, including:

- `inProgressCount`;
- `completedCount`;
- `matchingOrderCount`;
- matching orders.

The app shall expose these documented filters when supported:

- `startDate`;
- `endDate`;
- `createdBy`;
- `table`;
- `status`.

The app shall respect API pagination and return metadata.

The app shall not calculate report totals from incomplete or paginated local data if authoritative counts are provided by the API.

## FR-13 Error and Empty States

Every data or form feature shall provide appropriate:

- loading state;
- empty state;
- validation state;
- recoverable API error;
- permission error;
- not-found state;
- offline state where relevant;
- success confirmation.

Messages shall be concise and actionable in Australian English.

The app shall not expose raw response objects, stack traces or sensitive server details.

## 9. API Client Requirements

The app shall centralise HTTP communication in a reusable API client.

The API client shall:

- read the API origin from environment-specific Expo configuration;
- use `/api/v1` paths consistently;
- attach bearer tokens to protected requests;
- send JSON content types for JSON requests;
- parse success and error response envelopes;
- distinguish network failures from HTTP responses;
- handle `401`, `403`, `404`, `409`, `400`, `500` and unexpected responses;
- support conditional menu snapshot requests;
- respect pagination metadata;
- avoid exposing sensitive server details.

The API origin shall not be hard-coded throughout the codebase.

## 10. Data and Type Requirements

The app shall use TypeScript strict mode.

API types shall be aligned with `api-docs.json`.

Duplicate or drifting API type definitions shall be avoided.

IDs returned by the API shall be treated as identifiers.

The app shall not substitute display names where an API ID is required.

The app shall not calculate authoritative order totals or reports using client-side prices.

## 11. User Experience Requirements

### 10.1 Tablet usability

The app shall support:

- small and large Android tablets;
- portrait and landscape orientations;
- responsive grids or lists;
- large, readable text;
- sufficiently large touch targets;
- usable dialogs, forms and action buttons.

The interface shall be checked at more than one tablet size and orientation.

### 10.2 Accessibility

The app shall use:

- accessible labels;
- clear text indicators alongside status colours;
- sufficiently high contrast;
- understandable focus or selection states;
- familiar tablet-friendly controls.

### 10.3 Confirmation and duplication

The app shall confirm potentially destructive actions.

The app shall prevent accidental duplicate submissions.

The app shall preserve recoverable form input.

## 12. Performance Requirements

The app shall:

- use appropriate React Native list components for potentially long collections;
- avoid unnecessary re-renders;
- avoid repeated API requests for unchanged data;
- load images efficiently;
- provide an image fallback;
- use API pagination for paginated collections;
- avoid loading large datasets when a smaller documented subset is available;
- tolerate slower or unreliable restaurant Wi-Fi with clear loading and retry behaviour.

## 13. Security and Privacy Requirements

- Authentication tokens shall be stored securely.
- Secrets and signing credentials shall not be committed.
- `.env` or equivalent local configuration shall not be committed.
- The app shall not hard-code staff credentials or JWTs.
- API authorisation shall remain server-side.
- Public Expo configuration shall contain only values intended for the client.
- No server secrets shall be placed in the app.

## 14. Environment and Configuration Requirements

The app shall use environment-specific Expo configuration for:

- API origin;
- other public runtime values required by the app.

The project shall provide an example environment file with:

- variable names;
- non-sensitive example values.

Required configuration shall be validated at startup with a useful development error.

The app shall not assume `localhost` on a tablet refers to the development computer.

## 15. Architecture Requirements

The implementation shall use a straightforward feature-oriented structure.

Recommended areas include:

- app entry points and route layouts;
- reusable UI components;
- authentication;
- menu and categories;
- orders;
- tables;
- staff administration;
- reports;
- centralised API communication;
- secure and local storage;
- shared hooks, constants, types, utilities and theme values.

Network requests and complex business logic shall remain outside presentational components.

## 16. Coding Requirements

- TypeScript strict mode shall be enabled.
- Functional React components and hooks shall be used.
- `async` and `await` shall be used for asynchronous operations.
- Australian English shall be used in comments and user-facing copy.
- Styling values and API configuration shall not be repeatedly hard-coded.
- Existing project patterns shall be reused once implementation has begun.
- The app shall use npm.

## 17. Acceptance Criteria

The product is acceptable when all of the following are verified.

### AC-1 Greenfield setup

- The Expo React Native application starts successfully.
- TypeScript strict mode is enabled.
- Environment configuration is documented and validated.
- API origin configuration is external to source code.

### AC-2 Authentication

- Staff and manager users can log in using documented credentials and API fields.
- Invalid or expired sessions return the user to login.
- Protected requests include the bearer token.
- Logout clears the local session.
- Manager-only navigation is not shown to ordinary staff.

### AC-3 Menu

- Menu items can be browsed and searched.
- Category and other documented filters work.
- Menu item details show documented fields.
- Unavailable items are visibly unavailable and cannot be added to a new order.
- Menu images have fallbacks.

### AC-4 Offline menu

- A cached menu snapshot is shown on startup where available.
- The ETag is used for conditional revalidation.
- `304` retains the cache.
- `200` replaces the cache and ETag.
- Offline menu browsing works after a previously successful snapshot retrieval.
- First-launch offline use has a clear no-cache state.
- Server operations are blocked and clearly identified while offline.

### AC-5 Tables and order creation

- Tables are loaded from the API.
- A table can be selected using its API ID.
- An order cannot be submitted without a table and item.
- Quantities must be positive whole numbers.
- Special requests and documented item notes can be entered.
- Unit prices and subtotals are not submitted.
- The API calculates the order price.
- Table conflicts are shown clearly.
- A successful order is only confirmed after API success.

### AC-6 Orders

- Permitted orders are displayed with clear table, status and item details.
- Manual refresh works.
- Orders refresh when the screen is re-entered.
- Only permitted status controls are shown.
- Exact API status values are used.
- Permitted status transitions work.
- Permitted cancellation works.
- Unauthorized actions are not presented as successful.

### AC-7 Manager features

- Manager-only category, menu, staff and report screens are restricted to managers.
- Manager-only table maintenance is restricted to managers.
- CRUD operations use documented fields and endpoints.
- Destructive actions require confirmation.
- Delete conflicts are shown clearly.
- Report counts and matching orders are displayed from API responses.

### AC-8 Responsive layouts

- Core workflows are usable on small and large Android tablets.
- Portrait and landscape layouts are both usable.
- Important actions remain visible or reachable.

### AC-9 Error handling

- `400`, `401`, `403`, `404`, `409`, `500`, malformed responses and network failures are handled.
- Field-level API validation is shown where useful.
- Recoverable form input is preserved.
- Raw server details are not displayed.

### AC-10 Testing and verification

- Login and logout are tested for staff and manager accounts.
- Role-specific navigation is verified.
- Menu browsing and search are verified.
- Offline cached and first-launch offline states are verified.
- Order creation, updates and cancellation are verified against the API.
- Manager CRUD operations and reports are verified.
- Small and large tablet portrait and landscape layouts are checked.
- No existing API or database records are changed during testing without permission.

## 18. Contract Implementation Notes

The implementation shall follow these contract-derived details:

- Staff roles are `staff` and `manager`.
- Table statuses are `Available`, `Occupied`, `Reserved` and `Out of service`.
- Order statuses are `Placed`, `Preparing`, `Ready`, `Completed` and `Cancelled`.
- Menu item and staff IDs use MongoDB object identifier patterns.
- Menu and order tag structures use `tags` arrays and optional `notes`.
- Orders have one active-order conflict rule per table.
- Staff see orders permitted by ownership rules; managers may access all orders.
- Exact permitted status transitions shall be enforced by the API and treated as a `409` conflict where the workflow rejects a transition.
- The API does not document a menu photo-upload endpoint.
- The API documents table create, replace, partial-update and delete operations in addition to table browsing.

If a required behaviour is not represented in `api-docs.json`, it shall be recorded as an API gap and handled by an API change request rather than implemented as invented client behaviour.

## 19. Success Metrics

The primary success indicator is that staff can complete core tasks without bypassing API rules:

- log in;
- browse and filter the menu;
- browse offline using the cached snapshot;
- select a table;
- create a valid order;
- see order status and permitted actions;
- allow managers to administer menu, category, staff and report data.
