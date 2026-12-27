# PROJECT MASTER SPEC V3 — Production Operations Platform

## 1. Status

This document is the current architecture and implementation contract for the unified production operations platform. It supersedes earlier drafts where numerical audit results differ.

### Current baseline
- One platform, one authentication boundary, one project context, one customer context, one equipment master.
- Seven primary workspaces: CamPlot, Live Setup, PC Build, Rundown & Budget, Stage Timer, Studio Planner, Venue Planner.
- Two roles: `admin`, `user`.
- Target runtime: Ubuntu + Nginx + Cloudflare Tunnel + Node.js + PostgreSQL.

## 2. Master Excel audit baseline

Source: `Master_Database_Perlengkapan_Produksi_Full.xlsx`.

After explicit detection of section titles, subheaders and valid equipment IDs, the workbook contains **5,906 equipment records with valid source IDs**:

| Source | Records |
|---|---:|
| C1-C7 PC components | 1,066 |
| C8 Audio | 1,926 |
| C9 Camera / Visual | 1,031 |
| C10 Capture / Switcher | 241 |
| C11 Compute / Network | 893 |
| C12 Lighting | 749 |
| **Total** | **5,906** |

`BELUM DIPROSES` values remain source data and are not guessed. Records containing such values receive `needs_review=true`. The raw source row is preserved in JSON in `equipment_models.raw_source` and `equipment_import_rows.raw_row`.

## 3. Data architecture

Shared core:

```text
users
customers
projects
project_members
files
project_files
notifications
audit_logs

                       +--------------------+
                       | equipment master   |
                       | 5,906 source rows  |
                       +---------+----------+
                                 |
       +-------------------------+-------------------------+
       |          |          |          |          |       |
     PC Build  Live Setup  CamPlot  Studio Plan  Venue   Budget
       |          |          |          |          |
       +----------+----------+----------+----------+
                                 |
                              Project
                                 |
                            Rundown / Timer
```

## 4. Seven workspace responsibilities

### CamPlot
Camera positions, optical planning, camera objects, field-of-view calculations and camera department layout.

### Live Setup
Signal topology, nodes, ports, connections, patching and deployment topology.

### PC Build
Build configurations, component selection, compatibility checks, cost and deployment profiles.

### Rundown & Budget
Run-of-show timeline, cue management, staffing/resource lines and financial planning.

### Stage Timer
Timer definitions, cue bindings and live timer runs driven from project/rundown context rather than a second independent schedule.

### Studio Planner
Studio/set layout, fixtures, production zones and spatial planning.

### Venue Planner
Venue, stage footprint, FOH, obstacles, infrastructure and spatial constraints.

## 5. Cross-module contracts

1. **PC Build → Live Setup**: a completed PC build can be instantiated as a Live Setup node.
2. **CamPlot → Live Setup**: camera outputs become video/signal nodes or source requirements.
3. **Venue Planner → Studio Planner**: stage/room constraints become the spatial boundary for studio/set planning.
4. **Venue Planner → Live Setup**: FOH, room, infrastructure and cable-routing context inform deployment.
5. **Rundown → Stage Timer**: cue timing is bound to one rundown; no duplicate schedule authority.
6. **Equipment Master → every module**: modules reference the same equipment IDs rather than duplicating inventory.
7. **Equipment → Budget**: project allocations can become budget lines and later actual-cost reconciliation.
8. **Billing → entitlements**: payment/subscription status determines access to paid modules without embedding billing logic into each workspace.

## 6. Authentication / authorization

### Development mode
`DEMO_MODE=true` permits visual shell testing without PostgreSQL.

### Production mode
`DEMO_MODE=false` requires:
- PostgreSQL schema
- `002_auth_sessions.sql`
- database user records with bcrypt password hashes
- HttpOnly session cookie
- project-level access checks

### Roles

**Admin** may manage global users, customers, projects, equipment master, imports, payments, audit logs and system configuration.

**User** may work inside projects they own or are assigned to and use the seven workspaces according to project permissions.

## 7. Import pipeline

```text
Master_Database...xlsx
       |
       v
section/header detection
       |
       v
raw normalized CSV (5,906 rows)
       |
       v
PostgreSQL import batch
       |
       +--> equipment_models
       +--> subtype spec table
       +--> equipment_import_rows
       |
       v
needs_review validation
```

The importer deliberately treats C1-C7 as multi-section data because the worksheet contains embedded section titles and more than one GPU sub-section.

## 8. Database safety rules

- Never overwrite source data without keeping `raw_source`.
- Never replace `BELUM DIPROSES` with guessed values.
- Every import gets an `equipment_import_batches` row.
- Every source row gets an `equipment_import_rows` row.
- Production sessions are database-backed.
- Payment truth comes from verified provider webhook events, not browser success state.
- Project access is enforced at API level and can be reinforced with PostgreSQL RLS.

## 9. Deployment

```text
Internet
  |
Cloudflare
  |
cloudflared
  |
Nginx :8080
  |
Node :3000
  |
PostgreSQL
```

The application itself should not be exposed directly to the public internet.

## 10. Implemented in V2 foundation

- Home / login / dashboard / project shell
- seven domain folders
- PostgreSQL base schema
- authentication session table
- login/logout/session API
- admin user/import-batch API
- deterministic Excel importer
- 5,906-row raw master inventory CSV
- bootstrap-admin script
- Nginx/systemd/Cloudflare deployment templates

## 11. Remaining gates

### Gate C — database + real auth
- run SQL migration on actual PostgreSQL
- bootstrap admin
- import master data
- validate counts and warnings
- verify project-level access

### Gate D — admin console
- users
- customers
- equipment review queue
- import history
- audit log
- payment records

### Gate E — workspace implementation
Implement original/reference behavior for each workspace while preserving the shared contracts above.

### Gate F — integrations
Test real cross-workspace flows, not only navigation:
- PC Build → Live Setup
- CamPlot → Live Setup
- Venue → Studio
- Venue → Live
- Rundown → Timer
- Equipment → Budget

### Gate G — production hardening
- backups
- secret rotation
- rate limiting
- CSRF strategy where required
- security headers
- structured logs
- error tracking
- webhook replay/idempotency checks
- deployment rollback procedure

## 12. Acceptance criteria

The platform is not considered production-ready until:

1. The 7 folders remain distinct domains but operate under the same project context.
2. Admin/User permissions are enforced server-side.
3. All 5,906 valid source records can be imported without losing raw data.
4. `BELUM DIPROSES` fields remain visibly unresolved rather than guessed.
5. PC Build data can instantiate Live Setup nodes.
6. Rundown cues can drive Stage Timer bindings.
7. Venue context can constrain Studio and Live planning.
8. Equipment references are shared rather than duplicated.
9. Payment state comes from persisted provider events.
10. The application runs behind Ubuntu/Nginx/Cloudflare Tunnel without requiring a public application port.
