-- PRODUCTION OPERATIONS PLATFORM
-- PostgreSQL schema v0.1 (architecture-first, not application code)
-- Source inventory: Master_Database_Perlengkapan_Produksi_Full.xlsx

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE app_role AS ENUM ('admin','user');
CREATE TYPE project_status AS ENUM ('draft','planning','active','completed','archived');
CREATE TYPE membership_role AS ENUM ('owner','manager','editor','viewer');
CREATE TYPE equipment_lifecycle AS ENUM ('master','active','retired','needs_review');
CREATE TYPE import_status AS ENUM ('queued','processing','completed','completed_with_warnings','failed');
CREATE TYPE module_code AS ENUM ('camplot','live_setup','pc_build','rundown_budget','stage_timer','studio_planner','venue_planner');
CREATE TYPE payment_status AS ENUM ('pending','paid','failed','expired','refunded','cancelled');
CREATE TYPE invoice_status AS ENUM ('draft','open','paid','void','uncollectible');
CREATE TYPE schedule_status AS ENUM ('draft','confirmed','live','completed','cancelled');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text,
  full_name text NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_code text NOT NULL UNIQUE,
  company_name text,
  contact_name text NOT NULL,
  email text,
  phone text,
  billing_email text,
  address text,
  tax_id text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code text NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES customers(id),
  owner_user_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  description text,
  status project_status NOT NULL DEFAULT 'draft',
  start_at timestamptz,
  end_at timestamptz,
  active_module module_code,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE project_members (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role membership_role NOT NULL DEFAULT 'viewer',
  added_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by uuid REFERENCES users(id),
  storage_key text NOT NULL UNIQUE,
  original_name text NOT NULL,
  mime_type text NOT NULL,
  byte_size bigint NOT NULL,
  checksum_sha256 text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE project_files (
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  file_id uuid NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  purpose text NOT NULL DEFAULT 'attachment',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, file_id)
);

CREATE TABLE equipment_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  parent_id uuid REFERENCES equipment_categories(id),
  module_code module_code,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE equipment_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES equipment_categories(id),
  source_id text NOT NULL,
  source_sheet text NOT NULL,
  source_subtype text,
  brand_name text NOT NULL,
  model_name text,
  lifecycle equipment_lifecycle NOT NULL DEFAULT 'master',
  needs_review boolean NOT NULL DEFAULT false,
  notes text,
  raw_source jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_sheet, source_id)
);

CREATE TABLE equipment_import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  file_checksum_sha256 text,
  imported_by uuid REFERENCES users(id),
  status import_status NOT NULL DEFAULT 'queued',
  source_record_count integer NOT NULL DEFAULT 0,
  inserted_count integer NOT NULL DEFAULT 0,
  updated_count integer NOT NULL DEFAULT 0,
  warning_count integer NOT NULL DEFAULT 0,
  error_count integer NOT NULL DEFAULT 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE equipment_import_rows (
  id bigserial PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES equipment_import_batches(id) ON DELETE CASCADE,
  sheet_name text NOT NULL,
  source_row integer NOT NULL,
  source_id text,
  raw_row jsonb NOT NULL,
  normalized_equipment_id uuid REFERENCES equipment_models(id),
  validation_status text NOT NULL DEFAULT 'pending',
  validation_message text,
  UNIQUE (batch_id, sheet_name, source_row)
);

-- Structured subtype data. Unresolved source attributes remain nullable and are
-- always preserved in equipment_models.raw_source and equipment_import_rows.raw_row.
CREATE TABLE cpu_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  socket text,
  generation text,
  bit_architecture text
);
CREATE TABLE motherboard_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  socket_chipset text,
  form_factor text
);
CREATE TABLE ram_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  memory_type text,
  capacity text,
  speed text,
  ecc text,
  cas_latency text
);
CREATE TABLE gpu_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  chip text,
  vram text,
  memory_type text,
  tdp text,
  interface text
);
CREATE TABLE storage_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  storage_type text,
  capacity text,
  interface text,
  form_factor text,
  read_speed text,
  write_speed text
);
CREATE TABLE psu_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  wattage text,
  efficiency text,
  modular text,
  form_factor text
);
CREATE TABLE cooler_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  cooler_type text,
  compatible_sockets text,
  fan_speed_rpm text,
  noise_dba text,
  dimensions_hh_mm text
);
CREATE TABLE audio_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  polar_pattern text,
  frequency_response text,
  sensitivity text,
  connector text
);
CREATE TABLE camera_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  sensor_type text,
  max_resolution text,
  mount_type text,
  connectivity text
);
CREATE TABLE capture_switcher_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  max_input_resolution text,
  max_output_resolution text,
  interface text
);
CREATE TABLE compute_network_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  cpu_chip text,
  ram_memory text,
  storage text,
  display_network_ports text
);
CREATE TABLE lighting_specs (
  equipment_id uuid PRIMARY KEY REFERENCES equipment_models(id) ON DELETE CASCADE,
  color_temperature text,
  cri text,
  power_output text,
  mount_type text
);

CREATE TABLE project_equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  equipment_id uuid NOT NULL REFERENCES equipment_models(id),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  allocation_note text,
  reserved_from timestamptz,
  reserved_until timestamptz,
  status text NOT NULL DEFAULT 'planned',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, equipment_id)
);

-- PC BUILD ------------------------------------------------------------
CREATE TABLE pc_builds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  notes text,
  target_use text,
  status text NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE pc_build_parts (
  build_id uuid NOT NULL REFERENCES pc_builds(id) ON DELETE CASCADE,
  equipment_id uuid NOT NULL REFERENCES equipment_models(id),
  component_role text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  PRIMARY KEY (build_id, equipment_id, component_role)
);
CREATE TABLE pc_build_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id uuid NOT NULL REFERENCES pc_builds(id) ON DELETE CASCADE,
  check_type text NOT NULL,
  status text NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- LIVE SETUP ----------------------------------------------------------
CREATE TABLE live_setups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  canvas_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE live_setup_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setup_id uuid NOT NULL REFERENCES live_setups(id) ON DELETE CASCADE,
  label text NOT NULL,
  node_type text NOT NULL,
  equipment_id uuid REFERENCES equipment_models(id),
  x numeric,
  y numeric,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE live_setup_ports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id uuid NOT NULL REFERENCES live_setup_nodes(id) ON DELETE CASCADE,
  port_name text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('input','output','bidirectional')),
  protocol text,
  format text,
  UNIQUE (node_id, port_name)
);
CREATE TABLE live_setup_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setup_id uuid NOT NULL REFERENCES live_setups(id) ON DELETE CASCADE,
  from_port_id uuid NOT NULL REFERENCES live_setup_ports(id) ON DELETE CASCADE,
  to_port_id uuid NOT NULL REFERENCES live_setup_ports(id) ON DELETE CASCADE,
  cable_type text,
  label text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- RUNDOWN & BUDGET ----------------------------------------------------
CREATE TABLE rundowns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  status schedule_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE rundown_cues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rundown_id uuid NOT NULL REFERENCES rundowns(id) ON DELETE CASCADE,
  cue_index integer NOT NULL,
  cue_code text NOT NULL,
  start_at timestamptz,
  duration_seconds numeric,
  title text NOT NULL,
  cue_type text,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (rundown_id, cue_index)
);
CREATE TABLE budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  currency char(3) NOT NULL DEFAULT 'IDR',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  equipment_id uuid REFERENCES equipment_models(id),
  description text NOT NULL,
  category text,
  quantity numeric NOT NULL DEFAULT 1,
  unit_cost numeric(18,2) NOT NULL DEFAULT 0,
  actual_cost numeric(18,2),
  vendor text,
  status text NOT NULL DEFAULT 'planned'
);

-- STAGE TIMER ---------------------------------------------------------
CREATE TABLE stage_timers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  mode text NOT NULL DEFAULT 'countdown',
  default_duration_seconds numeric,
  display_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  integration_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE timer_cue_bindings (
  timer_id uuid NOT NULL REFERENCES stage_timers(id) ON DELETE CASCADE,
  rundown_cue_id uuid NOT NULL REFERENCES rundown_cues(id) ON DELETE CASCADE,
  action text NOT NULL DEFAULT 'start',
  offset_seconds numeric NOT NULL DEFAULT 0,
  PRIMARY KEY (timer_id, rundown_cue_id, action)
);
CREATE TABLE timer_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timer_id uuid NOT NULL REFERENCES stage_timers(id) ON DELETE CASCADE,
  status text NOT NULL,
  started_at timestamptz,
  stopped_at timestamptz,
  elapsed_seconds numeric,
  operator_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- STUDIO PLANNER ------------------------------------------------------
CREATE TABLE studio_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  canvas_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE studio_plan_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES studio_plans(id) ON DELETE CASCADE,
  object_type text NOT NULL,
  label text,
  equipment_id uuid REFERENCES equipment_models(id),
  x numeric,
  y numeric,
  z numeric,
  rotation numeric,
  width numeric,
  height numeric,
  depth numeric,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- VENUE PLANNER -------------------------------------------------------
CREATE TABLE venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id),
  name text NOT NULL,
  address text,
  city text,
  country text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE venue_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  venue_id uuid REFERENCES venues(id),
  name text NOT NULL,
  canvas_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE venue_plan_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES venue_plans(id) ON DELETE CASCADE,
  object_type text NOT NULL,
  label text,
  x numeric,
  y numeric,
  z numeric,
  rotation numeric,
  width numeric,
  height numeric,
  depth numeric,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- CAMPLOT -------------------------------------------------------------
CREATE TABLE camplot_setups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  setup_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE camplot_objects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setup_id uuid NOT NULL REFERENCES camplot_setups(id) ON DELETE CASCADE,
  object_type text NOT NULL CHECK (object_type IN ('camera','lens','subject','light','set','picture','annotation','other')),
  label text,
  equipment_id uuid REFERENCES equipment_models(id),
  x numeric,
  y numeric,
  z numeric,
  rotation numeric,
  focal_length_mm numeric,
  sensor_width_mm numeric,
  sensor_height_mm numeric,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE project_module_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  module module_code NOT NULL,
  source_type text NOT NULL,
  source_id uuid NOT NULL,
  target_type text NOT NULL,
  target_id uuid NOT NULL,
  relation_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_project_module_links_source ON project_module_links(source_type, source_id);
CREATE INDEX idx_project_module_links_target ON project_module_links(target_type, target_id);

-- BILLING -------------------------------------------------------------
CREATE TABLE billing_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'stripe',
  provider_customer_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE billing_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'stripe',
  provider_product_id text UNIQUE,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE billing_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES billing_products(id),
  provider_price_id text UNIQUE,
  currency char(3) NOT NULL,
  unit_amount bigint,
  recurring_interval text,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE billing_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id),
  provider text NOT NULL DEFAULT 'stripe',
  provider_subscription_id text UNIQUE,
  status text NOT NULL,
  price_id uuid REFERENCES billing_prices(id),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE billing_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id),
  project_id uuid REFERENCES projects(id),
  provider text NOT NULL DEFAULT 'stripe',
  provider_payment_id text UNIQUE,
  amount bigint NOT NULL,
  currency char(3) NOT NULL,
  status payment_status NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE billing_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id),
  project_id uuid REFERENCES projects(id),
  provider_invoice_id text UNIQUE,
  status invoice_status NOT NULL DEFAULT 'draft',
  subtotal bigint NOT NULL DEFAULT 0,
  total bigint NOT NULL DEFAULT 0,
  currency char(3) NOT NULL DEFAULT 'IDR',
  due_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE billing_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  signature_valid boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL,
  processed_at timestamptz,
  processing_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_event_id)
);
CREATE TABLE billing_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  module module_code NOT NULL,
  status text NOT NULL DEFAULT 'active',
  source_subscription_id uuid REFERENCES billing_subscriptions(id),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  UNIQUE (customer_id, module)
);

-- AUDIT / NOTIFICATIONS ----------------------------------------------
CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  actor_user_id uuid REFERENCES users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  project_id uuid REFERENCES projects(id),
  ip_address inet,
  user_agent text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_project_created ON audit_logs(project_id, created_at DESC);
CREATE INDEX idx_audit_actor_created ON audit_logs(actor_user_id, created_at DESC);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  read_at timestamptz,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS baseline. Application should set SET LOCAL app.user_id = '<uuid>' per transaction.
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY projects_member_select ON projects
FOR SELECT USING (
  owner_user_id = current_setting('app.user_id', true)::uuid
  OR EXISTS (
    SELECT 1 FROM project_members pm
    WHERE pm.project_id = projects.id
      AND pm.user_id = current_setting('app.user_id', true)::uuid
  )
);

CREATE POLICY project_members_member_select ON project_members
FOR SELECT USING (
  user_id = current_setting('app.user_id', true)::uuid
  OR EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_members.project_id
      AND p.owner_user_id = current_setting('app.user_id', true)::uuid
  )
);

-- Useful indexes
CREATE INDEX idx_projects_customer ON projects(customer_id);
CREATE INDEX idx_projects_owner ON projects(owner_user_id);
CREATE INDEX idx_equipment_category ON equipment_models(category_id);
CREATE INDEX idx_equipment_brand_model ON equipment_models(brand_name, model_name);
CREATE INDEX idx_equipment_review ON equipment_models(needs_review) WHERE needs_review = true;
CREATE INDEX idx_project_equipment_project ON project_equipment(project_id);
CREATE INDEX idx_rundown_cues_rundown ON rundown_cues(rundown_id, cue_index);
CREATE INDEX idx_budget_lines_budget ON budget_lines(budget_id);
CREATE INDEX idx_camplot_objects_setup ON camplot_objects(setup_id);
CREATE INDEX idx_studio_objects_plan ON studio_plan_objects(plan_id);
CREATE INDEX idx_venue_objects_plan ON venue_plan_objects(plan_id);

-- Import mapping reference (not executable):
-- C1 CPU        -> equipment_models + cpu_specs
-- C2 Motherboard-> equipment_models + motherboard_specs
-- C3 RAM        -> equipment_models + ram_specs
-- C4 GPU/Chip/AIB-> equipment_models + gpu_specs (source_subtype preserves origin)
-- C5 Storage    -> equipment_models + storage_specs
-- C6 PSU        -> equipment_models + psu_specs
-- C7 Cooler     -> equipment_models + cooler_specs
-- C8 Audio      -> equipment_models + audio_specs
-- C9 Camera     -> equipment_models + camera_specs
-- C10 Capture   -> equipment_models + capture_switcher_specs
-- C11 Compute   -> equipment_models + compute_network_specs
-- C12 Lighting  -> equipment_models + lighting_specs
