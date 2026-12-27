# Production Operations Platform — Master Specification V2

## 1. Status

**Status:** Architecture locked / Foundation implementation in progress  
**Primary deployment target:** Ubuntu Linux + Nginx + Cloudflare Tunnel  
**Application runtime:** Node.js LTS  
**Database:** PostgreSQL  
**Primary source inventory:** `Master_Database_Perlengkapan_Produksi_Full.xlsx`

This document is the single source of truth for the project until a later version explicitly supersedes it.

---

## 2. Core Decisions

1. The seven requested menus are **seven application domains inside one platform**, not seven independent websites.
2. There is **one authentication system**, one project context, one customer model, one equipment master, one billing core, and one audit log.
3. Each major menu remains physically separated in `src/modules/<menu>` so that development stays modular.
4. Equipment from Excel is imported once into a centralized master catalog and referenced by every module.
5. Raw imported values are preserved. `BELUM DIPROSES` is never silently invented, replaced, or guessed.
6. Admin and User are the only top-level roles for the initial release.
7. Payment state is reconciled from trusted gateway/webhook events, not from a browser success screen.
8. Production deployment terminates at Nginx and is exposed through Cloudflare Tunnel; the Node application remains an internal upstream.

---

## 3. Seven Main Menus

| # | Folder | UI Menu | Purpose | Main Outputs |
|---|---|---|---|---|
| 01 | `camplot` | CamPlot | Camera, shot, lens, position and visual planning | Camera plan, shot list, camera assignments |
| 02 | `live-setup` | Live Setup | Signal, device, network, input/output and live-production topology | Nodes, links, routes, patches |
| 03 | `pc-build` | PC Build | Build and validate production PCs/workstations | PC build, compatibility, parts list |
| 04 | `rundown-budget` | Rundown & Budget | Timeline, cues, tasks and financial plan | Rundown, cues, budget, actual-vs-plan |
| 05 | `stage-timer` | Stage Timer | Timer/cue-oriented operational timing | Timer sessions, countdowns, cue states |
| 06 | `studio-planner` | Studio Planner | Spatial/studio layout and production placement | Studio layout, fixtures, zones |
| 07 | `venue-planner` | Venue Planner | Venue, room, stage, FOH and spatial infrastructure | Venue model, rooms, spatial constraints |

---

## 4. Global Application Structure

```text
Home
  -> Login / Register / Password Recovery
  -> Dashboard
  -> Project Workspace
       -> Customer
       -> Team / Members
       -> Equipment
       -> Files
       -> Financial Context
       -> Schedule / Cues
       -> Venue Context
       -> 7 Production Modules
  -> Admin Console (Admin only)
```

### Project context

Every domain action must be traceable to a project unless explicitly marked as a global/master action.

Minimum project context:

- project id
- customer id
- project name
- project status
- owner
- project members
- created/updated timestamps
- selected venue, when applicable
- billing/plan state, when applicable

---

## 5. Shared Platform Domains

### 5.1 Authentication

Required production concepts:

- users
- login credentials/provider accounts
- sessions
- password recovery
- account status
- last login
- role

Demo role detection in V1 is **not** production authentication. It must be replaced before deployment.

### 5.2 Authorization

Two initial roles:

#### ADMIN

May:

- manage users
- manage customers
- manage all projects
- manage equipment master
- execute/import master-data batches
- see financial records
- see payment records
- see audit logs
- manage system configuration

#### USER

May:

- access own/assigned projects
- create and edit allowed project data
- use the seven production modules
- use project equipment
- view project financial context allowed by policy
- use project files

A User must not be able to bypass application authorization by calling hidden routes directly.

---

## 6. Master Equipment Model

The Excel source is treated as a **master-data import source**, not as the runtime database itself.

### Source groups audited

- C1–C7 PC Components
- C8 Audio
- C9 Camera / Visual
- C10 Capture / Switcher
- C11 Compute / Network
- C12 Lighting

### Current audited record count

**5,914 equipment records with valid source IDs.**

The source also contains **18,323 `BELUM DIPROSES` field values** across the audited source data.

### Import principles

1. Preserve source row identity.
2. Preserve original source values.
3. Record import batch and source sheet.
4. Keep unresolved fields unresolved.
5. Normalize categories without destroying source labels.
6. Avoid duplicates through stable source keys where available.
7. Never overwrite a manually validated record from a later raw import without an explicit reconciliation rule.

### Canonical relationship

```text
Master Equipment
   -> Project Equipment
      -> Module-specific reference
```

Example:

```text
Sony FX6
   -> Project P001 equipment
      -> CamPlot camera
      -> Live Setup video node
      -> Rundown/Budget cost line
```

---

## 7. Seven-Menu Integration Contract

### 7.1 PC Build -> Live Setup

A completed PC Build can be promoted into a Live Setup compute node.

```text
PC Build
  CPU / GPU / RAM / Storage / NIC / Capture
            |
            v
Live Setup Node
```

Required future relation:

- `pc_builds`
- `pc_build_parts`
- `equipment_models`
- `live_nodes`

### 7.2 CamPlot -> Live Setup

Camera source definitions can become video input nodes/paths.

```text
CamPlot Camera
    -> Input Definition
    -> Live Setup Video Node
```

### 7.3 Venue Planner -> Studio Planner

Venue geometry constrains studio layout.

```text
Venue
  -> Room
  -> Stage / Area
  -> Clearance / Obstruction
      -> Studio Layout
```

### 7.4 Venue Planner -> Live Setup

Venue data may drive placement assumptions such as:

- FOH/control position
- cable routing zones
- network nodes
- production spaces
- equipment placement constraints

### 7.5 Studio Planner -> Live Setup

Spatial production objects can map to operational devices and patches.

```text
Studio Object
   -> Fixture/Device
   -> Operational Node
   -> Patch/Route
```

### 7.6 Rundown & Budget -> Stage Timer

Stage Timer must derive timing/cue context from the project rundown.

```text
Rundown Cue
   -> Timer Binding
      -> Stage Timer Session
```

Stage Timer must not become a second source of truth for schedules.

### 7.7 Equipment -> Rundown & Budget

Equipment selected for a project can be turned into cost lines without re-entering the item name.

```text
Project Equipment
   -> Budget Line
      -> Planned Cost
      -> Actual Cost
```

---

## 8. Database Domains

### Identity

- `users`
- `auth_accounts`
- `sessions`

### Customers / Projects

- `customers`
- `projects`
- `project_members`
- `project_files`

### Equipment

- `equipment_categories`
- `equipment_models`
- `equipment_import_batches`
- `equipment_import_rows`
- `project_equipment`

### Billing

- `billing_customers`
- `billing_products`
- `billing_prices`
- `billing_subscriptions`
- `billing_payments`
- `billing_invoices`
- `billing_webhook_events`
- `billing_entitlements`

### Operations

- module-specific tables for the seven domains
- `notifications`
- `audit_logs`
- `files`

The detailed SQL schema is stored in:

`database/DB_SCHEMA_PRODUCTION_PLATFORM.sql`

The conceptual relationship diagram is stored in:

`database/ERD_PRODUCTION_PLATFORM.mmd`

---

## 9. Admin Console Requirements

### Customers

- create customer
- update customer
- deactivate customer
- search/filter
- customer project history
- payment visibility

### Users

- create/invite user
- suspend/reactivate
- change role
- inspect project membership
- last login

### Equipment

- search/filter master
- inspect source
- validate unresolved fields
- edit canonical values
- mark deprecated
- import new workbook/batch
- import history

### Payments

- customers
- subscriptions
- payment attempts
- payment status
- invoices
- webhook status
- gateway event history

### Audit

Every sensitive mutation must generate an event containing at minimum:

- actor
- action
- entity type
- entity id
- timestamp
- request/correlation id
- result
- metadata/diff when appropriate

---

## 10. Billing Architecture

The platform uses one billing core shared by all modules.

```text
Plan / Product
    -> Checkout
    -> Gateway
    -> Verified Webhook
    -> Billing Event
    -> Subscription / Payment state
    -> Entitlement
    -> Feature Access
```

Rules:

1. Browser redirect is not authoritative payment confirmation.
2. Webhook signatures/events must be validated.
3. Webhook events must be idempotent.
4. All gateway events should be retained for troubleshooting/audit.
5. Module access is derived from entitlement state, not hardcoded button visibility alone.

---

## 11. File / Folder Architecture

```text
production-platform-v1/
├── public/
│   ├── index.html
│   └── assets/
├── src/
│   ├── server/
│   └── modules/
│       ├── camplot/
│       ├── live-setup/
│       ├── pc-build/
│       ├── rundown-budget/
│       ├── stage-timer/
│       ├── studio-planner/
│       └── venue-planner/
├── database/
├── deploy/
├── scripts/
├── package.json
└── PROJECT_MASTER_SPEC_V2.md
```

### Rule

A module folder owns its domain presentation/routes/services and must not directly manipulate unrelated module tables. Cross-module behavior must go through explicit service/API contracts.

---

## 12. Frontend Shell

The first visible product flow must be:

```text
Home
  -> Login
      -> Dashboard
          -> Project
              -> Module Launcher
```

Shared UI primitives should include:

- top navigation
- project selector
- breadcrumb
- page header
- responsive sidebar/navigation
- modal
- drawer
- toast
- confirmation dialog
- data table
- filter bar
- command/search launcher
- empty/error/loading states

Visual rule:

- keep each module's original visual identity where appropriate
- keep shared shell consistent
- do not flatten seven products into one generic CRUD template

---

## 13. Deployment Architecture

Target operational topology:

```text
Public Internet
      |
      v
Cloudflare Edge
      |
      v
cloudflared Tunnel
      |
      v
Nginx
      |
      v
Node.js Application
      |
      +------ PostgreSQL
      |
      +------ File/Object Storage
```

Nginx responsibilities:

- reverse proxy
- headers
- compression
- static assets
- websocket upgrade
- request limits
- access logging

Node responsibilities:

- authentication/session API
- authorization
- project APIs
- module APIs
- billing webhook endpoint
- realtime events
- background job orchestration

PostgreSQL responsibilities:

- transactional state
- master data
- project data
- billing state
- audit history

---

## 14. Data Import Workflow

```text
Excel Workbook
      |
      v
Import Validation
      |
      v
Batch + Row Archive
      |
      v
Normalization
      |
      v
Duplicate/Reconciliation Check
      |
      v
Canonical Equipment Master
      |
      v
Project References
```

### Required import controls

- dry-run mode
- row count report
- invalid-row report
- duplicate report
- unresolved-field report
- source-sheet report
- import batch id
- rollback strategy

---

## 15. Build Order

### Gate A — Architecture

Completed:

- seven menus identified
- shared platform architecture
- database architecture
- deployment architecture

### Gate B — Data foundation

Next:

1. run PostgreSQL migration against a real PostgreSQL instance
2. run workbook import dry-run
3. validate 5,914 source records
4. produce unresolved-field report
5. verify indexes and foreign keys

### Gate C — Identity and project core

1. real registration/login
2. secure session handling
3. role authorization
4. customer CRUD
5. project CRUD
6. project membership
7. audit logging

### Gate D — Shell

1. Home
2. Login
3. Dashboard
4. Project Workspace
5. Admin Console

### Gate E — Production modules

Recommended implementation order:

1. Rundown & Budget
2. Venue Planner
3. Live Setup
4. PC Build
5. Studio Planner
6. CamPlot
7. Stage Timer

The order is chosen so later modules have a stable project, schedule, spatial and equipment backbone.

### Gate F — Billing

1. products/plans
2. checkout
3. webhook verification
4. subscriptions/payments
5. entitlement enforcement

### Gate G — Production hardening

1. permission tests
2. API validation tests
3. database migration tests
4. backup/restore test
5. Nginx test
6. Cloudflare Tunnel test
7. websocket/realtime test
8. logging/monitoring
9. security review

---

## 16. Acceptance Criteria

The project is not considered complete merely because every page opens.

### Architecture

- one deployment
- one authentication layer
- one project context
- one master equipment catalog
- seven independently structured domains

### Data

- 5,914 equipment records imported without silent data loss
- original source values preserved
- `BELUM DIPROSES` values preserved/unresolved
- duplicate strategy documented
- foreign keys and integrity checks pass

### Authorization

- Admin can perform admin operations
- User cannot access admin operations by UI or direct API
- project-level access is enforced server-side

### Integration

- PC Build can feed Live Setup
- CamPlot can feed Live Setup
- Venue Planner can feed Studio Planner
- Venue Planner can feed Live Setup context
- Rundown can feed Stage Timer
- Project Equipment can feed Budget

### Billing

- payment events are verified
- repeated webhooks do not duplicate state
- entitlement state is reproducible from stored events

### Deployment

- app runs as a managed service on Ubuntu
- Nginx reverse-proxies the app
- Cloudflare Tunnel provides public access
- PostgreSQL is not exposed directly to the public internet

---

## 17. Important Non-Goals for the Current Foundation

The current V1 is deliberately not yet the finished 7-product clone.

Not yet production-ready:

- real authentication provider integration
- final payment gateway credentials/configuration
- complete module implementation
- complete realtime device/telemetry integrations
- full spatial editor
- full camera plotting editor
- final stage-timer hardware/control integration
- production PostgreSQL migration execution in this environment

These are subsequent gates, not assumptions.

---

## 18. Canonical Project Files

| File | Purpose |
|---|---|
| `PROJECT_MASTER_SPEC_V2.md` | Master architecture/requirements contract |
| `database/DB_SCHEMA_PRODUCTION_PLATFORM.sql` | SQL database contract |
| `database/ERD_PRODUCTION_PLATFORM.mmd` | Entity relationship model |
| `database/DATA_ARCHITECTURE_V2.md` | Data model and Excel mapping |
| `database/IMPLEMENTATION_ROADMAP.md` | Execution roadmap |
| `database/Master_Database_Perlengkapan_Produksi_Full.xlsx` | Original equipment source |
| `deploy/nginx-production-platform.conf` | Nginx configuration baseline |
| `deploy/production-platform.service` | systemd service baseline |
| `deploy/cloudflared-notes.txt` | Cloudflare Tunnel deployment notes |

---

## 19. Next Concrete Work Package

The next implementation package should be **Data Foundation + Real Authentication**, in this exact order:

```text
PostgreSQL migration
    -> Excel import dry-run
    -> Excel canonical import
    -> unresolved report
    -> real auth/session
    -> role middleware
    -> customer CRUD
    -> project CRUD
    -> audit logging
    -> Dashboard reads real data
```

Only after this package passes validation should the detailed seven workspace interfaces be implemented.

---

## 20. Change Control

Any future architectural change must explicitly state:

- which section is changing
- why the change is needed
- what tables/APIs/modules are affected
- whether backward compatibility is required
- whether the Excel import contract changes
- whether deployment configuration changes

Do not silently replace the shared architecture with seven disconnected applications.
