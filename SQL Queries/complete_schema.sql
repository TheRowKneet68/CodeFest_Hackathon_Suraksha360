-- ============================================================
-- Swasthya Sathi - Complete Schema (fresh database)
-- Run this on a new Supabase project, then seed_full_data.sql
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- 1. Core Tables
create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  role          text not null check (role in ('patient', 'doctor')),
  name          text not null,
  email         text,
  phone         text,
  avatar_url    text,
  blood_group   text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  swasthya_id   text unique,
  date_of_birth date,
  address       text,
  gender        text check (gender in ('male','female','other')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists departments (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  nepali_name   text,
  description   text,
  created_at    timestamptz not null default now()
);

create table if not exists hospitals (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  address       text,
  phone         text,
  lat           numeric,
  lng           numeric,
  created_at    timestamptz not null default now()
);

create table if not exists doctors (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid references profiles(id) on delete set null,
  name          text not null,
  qualification text,
  specialty     text,
  department_id uuid references departments(id),
  hospital_id   uuid references hospitals(id),
  opd_timing    text,
  photo_url     text,
  license_no    text unique,
  created_at    timestamptz not null default now()
);

create table if not exists diseases (
  id              uuid primary key default gen_random_uuid(),
  department_id   uuid references departments(id),
  name            text not null,
  nepali_name     text,
  description     text,
  nepal_context   text,
  created_at      timestamptz not null default now()
);

create table if not exists symptoms (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  nepali_name   text,
  created_at    timestamptz not null default now()
);

create table if not exists disease_symptoms (
  disease_id    uuid references diseases(id) on delete cascade,
  symptom_id    uuid references symptoms(id) on delete cascade,
  primary key (disease_id, symptom_id)
);

create table if not exists disease_relations (
  disease_id      uuid references diseases(id) on delete cascade,
  related_disease_id uuid references diseases(id) on delete cascade,
  primary key (disease_id, related_disease_id),
  check (disease_id <> related_disease_id)
);

create table if not exists vitals (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  temperature     numeric(4,1),
  blood_pressure_systolic smallint,
  blood_pressure_diastolic smallint,
  heart_rate       smallint,
  spo2             smallint check (spo2 between 0 and 100),
  recorded_at      timestamptz not null default now(),
  notes            text
);

create table if not exists appointments (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid references doctors(id),
  hospital_id     uuid references hospitals(id),
  appointment_date date not null,
  appointment_time time,
  status          text not null default 'scheduled' check (status in ('scheduled','completed','cancelled','no-show')),
  reason          text,
  notes           text,
  created_at      timestamptz not null default now()
);

create table if not exists prescriptions (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid references doctors(id),
  medication_name text not null,
  dosage          text,
  frequency       text,
  route           text,
  start_date      date,
  end_date        date,
  status          text not null default 'active' check (status in ('active','completed','discontinued')),
  notes           text,
  prescribed_at   timestamptz not null default now()
);

create table if not exists health_records (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid references doctors(id),
  hospital_id     uuid references hospitals(id),
  visit_date      date not null,
  diagnosis       text,
  treatment       text,
  notes           text,
  record_type     text not null default 'visit' check (record_type in ('visit','lab','report','immunization')),
  status          text not null default 'completed' check (status in ('completed','ongoing','pending')),
  created_at      timestamptz not null default now()
);

create table if not exists chat_messages (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  role            text not null check (role in ('patient','assistant')),
  content         text not null,
  metadata        jsonb,
  created_at      timestamptz not null default now()
);

create table if not exists emergency_contacts (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  name            text not null,
  relationship    text,
  phone           text not null,
  is_primary      boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists notifications (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references profiles(id) on delete cascade,
  title           text not null,
  body            text,
  type            text not null check (type in ('appointment','medication','alert','general')),
  is_read         boolean not null default false,
  created_at      timestamptz not null default now()
);

-- 2. Consent & Emergency Access Tables
create table if not exists medical_history_consents (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid not null references profiles(id) on delete cascade,
  granted_at      timestamptz not null default now(),
  expires_at      timestamptz,
  is_revoked      boolean not null default false,
  scope           text not null default 'full' check (scope in ('full', 'vitals_only', 'prescriptions_only')),
  unique(patient_id, doctor_id)
);

create table if not exists emergency_access_logs (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid not null references profiles(id) on delete cascade,
  accessed_at     timestamptz not null default now(),
  reason          text not null,
  accessed_sections text[] not null default array['vitals', 'prescriptions', 'health_records', 'allergies']
);

-- 3. Diagnostic & Edge Case Tables
create table if not exists diagnostic_tests (
  id              uuid primary key default gen_random_uuid(),
  disease_id      text,
  disease_name    text not null,
  department      text,
  test_name       text not null,
  cost_range_npr  text,
  total_estimated_cost_npr text,
  average_follow_up_time text,
  created_at      timestamptz not null default now()
);

create table if not exists edge_cases (
  id                uuid primary key default gen_random_uuid(),
  case_id           text not null,
  title             text not null,
  patient_profile   text,
  reported_symptoms text[],
  diagnostic_challenge text,
  expected_department text,
  recommended_action  text,
  created_at        timestamptz not null default now()
);

-- 4. Consent flags on profiles
alter table profiles add column if not exists emergency_data_access boolean not null default true;
alter table profiles add column if not exists share_vitals boolean not null default true;
alter table profiles add column if not exists share_prescriptions boolean not null default true;
alter table profiles add column if not exists share_health_records boolean not null default true;

-- 5. Indexes
create index if not exists idx_profiles_role on profiles(role);
create index if not exists idx_profiles_swasthya_id on profiles(swasthya_id);
create index if not exists idx_doctors_department on doctors(department_id);
create index if not exists idx_doctors_hospital on doctors(hospital_id);
create index if not exists idx_diseases_department on diseases(department_id);
create index if not exists idx_vitals_patient on vitals(patient_id, recorded_at desc);
create index if not exists idx_appointments_patient on appointments(patient_id, appointment_date desc);
create index if not exists idx_appointments_doctor on appointments(doctor_id, appointment_date desc);
create index if not exists idx_prescriptions_patient on prescriptions(patient_id);
create index if not exists idx_health_records_patient on health_records(patient_id, visit_date desc);
create index if not exists idx_chat_messages_patient on chat_messages(patient_id, created_at desc);
create index if not exists idx_notifications_profile on notifications(profile_id, created_at desc);

-- 6. Row Level Security
alter table profiles enable row level security;
alter table departments enable row level security;
alter table hospitals enable row level security;
alter table doctors enable row level security;
alter table diseases enable row level security;
alter table symptoms enable row level security;
alter table disease_symptoms enable row level security;
alter table disease_relations enable row level security;
alter table vitals enable row level security;
alter table appointments enable row level security;
alter table prescriptions enable row level security;
alter table health_records enable row level security;
alter table chat_messages enable row level security;
alter table emergency_contacts enable row level security;
alter table notifications enable row level security;
alter table medical_history_consents enable row level security;
alter table emergency_access_logs enable row level security;
alter table diagnostic_tests enable row level security;
alter table edge_cases enable row level security;

-- 7. RLS Policies
drop policy if exists "Users view own profile" on profiles;
create policy "Users view own profile" on profiles for select using (auth.uid() = id);
drop policy if exists "Users insert own profile" on profiles;
create policy "Users insert own profile" on profiles for insert with check (auth.uid() = id);
drop policy if exists "Users update own profile" on profiles;
create policy "Users update own profile" on profiles for update using (auth.uid() = id);

drop policy if exists "Public read departments" on departments;
create policy "Public read departments" on departments for select using (true);
drop policy if exists "Public read hospitals" on hospitals;
create policy "Public read hospitals" on hospitals for select using (true);
drop policy if exists "Public read doctors" on doctors;
create policy "Public read doctors" on doctors for select using (true);
drop policy if exists "Public read diseases" on diseases;
create policy "Public read diseases" on diseases for select using (true);
drop policy if exists "Public read symptoms" on symptoms;
create policy "Public read symptoms" on symptoms for select using (true);
drop policy if exists "Public read disease_symptoms" on disease_symptoms;
create policy "Public read disease_symptoms" on disease_symptoms for select using (true);
drop policy if exists "Public read disease_relations" on disease_relations;
create policy "Public read disease_relations" on disease_relations for select using (true);

drop policy if exists "Patients manage own vitals" on vitals;
create policy "Patients manage own vitals" on vitals for all using (auth.uid() = patient_id);
drop policy if exists "Patients manage own appointments" on appointments;
create policy "Patients manage own appointments" on appointments for all using (auth.uid() = patient_id);
drop policy if exists "Patients manage own prescriptions" on prescriptions;
create policy "Patients manage own prescriptions" on prescriptions for all using (auth.uid() = patient_id);
drop policy if exists "Patients manage own records" on health_records;
create policy "Patients manage own records" on health_records for all using (auth.uid() = patient_id);
drop policy if exists "Patients manage own messages" on chat_messages;
create policy "Patients manage own messages" on chat_messages for all using (auth.uid() = patient_id);
drop policy if exists "Patients manage own emergency contacts" on emergency_contacts;
create policy "Patients manage own emergency contacts" on emergency_contacts for all using (auth.uid() = patient_id);

drop policy if exists "Users view own notifications" on notifications;
create policy "Users view own notifications" on notifications for select using (auth.uid() = profile_id);
drop policy if exists "Users update own notifications" on notifications;
create policy "Users update own notifications" on notifications for update using (auth.uid() = profile_id);

drop policy if exists "Patients manage own consents" on medical_history_consents;
create policy "Patients manage own consents" on medical_history_consents for all using (auth.uid() = patient_id);
drop policy if exists "Doctors view consents granted to them" on medical_history_consents;
create policy "Doctors view consents granted to them" on medical_history_consents for select using (auth.uid() = doctor_id);

drop policy if exists "Patients view own emergency logs" on emergency_access_logs;
create policy "Patients view own emergency logs" on emergency_access_logs for select using (auth.uid() = patient_id);
drop policy if exists "Doctors insert emergency access logs" on emergency_access_logs;
create policy "Doctors insert emergency access logs" on emergency_access_logs for insert with check (auth.uid() = doctor_id);

-- Doctor read with consent
drop policy if exists "Doctors read patient vitals with consent" on vitals;
create policy "Doctors read patient vitals with consent" on vitals for select using (
  exists (select 1 from medical_history_consents c where c.patient_id = vitals.patient_id and c.doctor_id = auth.uid() and c.is_revoked = false and (c.expires_at is null or c.expires_at > now()) and c.scope in ('full', 'vitals_only'))
);
drop policy if exists "Doctors read patient prescriptions with consent" on prescriptions;
create policy "Doctors read patient prescriptions with consent" on prescriptions for select using (
  exists (select 1 from medical_history_consents c where c.patient_id = prescriptions.patient_id and c.doctor_id = auth.uid() and c.is_revoked = false and (c.expires_at is null or c.expires_at > now()) and c.scope in ('full', 'prescriptions_only'))
);
drop policy if exists "Doctors read patient health records with consent" on health_records;
create policy "Doctors read patient health records with consent" on health_records for select using (
  exists (select 1 from medical_history_consents c where c.patient_id = health_records.patient_id and c.doctor_id = auth.uid() and c.is_revoked = false and (c.expires_at is null or c.expires_at > now()) and c.scope = 'full')
);

-- Emergency override
drop policy if exists "Emergency override: doctors read vitals" on vitals;
create policy "Emergency override: doctors read vitals" on vitals for select using (
  exists (select 1 from profiles p where p.id = vitals.patient_id and p.emergency_data_access = true and auth.uid() in (select id from profiles where role = 'doctor'))
);
drop policy if exists "Emergency override: doctors read prescriptions" on prescriptions;
create policy "Emergency override: doctors read prescriptions" on prescriptions for select using (
  exists (select 1 from profiles p where p.id = prescriptions.patient_id and p.emergency_data_access = true and auth.uid() in (select id from profiles where role = 'doctor'))
);
drop policy if exists "Emergency override: doctors read health records" on health_records;
create policy "Emergency override: doctors read health records" on health_records for select using (
  exists (select 1 from profiles p where p.id = health_records.patient_id and p.emergency_data_access = true and auth.uid() in (select id from profiles where role = 'doctor'))
);
drop policy if exists "Emergency override: doctors read profiles" on profiles;
create policy "Emergency override: doctors read profiles" on profiles for select using (
  emergency_data_access = true and auth.uid() in (select id from profiles where role = 'doctor') and id <> auth.uid()
);

-- Public read for diagnostic_tests and edge_cases
drop policy if exists "Public read diagnostic tests" on diagnostic_tests;
create policy "Public read diagnostic tests" on diagnostic_tests for select using (true);
drop policy if exists "Public read edge cases" on edge_cases;
create policy "Public read edge cases" on edge_cases for select using (true);

-- 8. Updated_at trigger
create or replace function update_updated_at()
returns trigger as $$ begin new.updated_at = now(); return new; end; $$ language plpgsql;

drop trigger if exists profiles_updated_at on profiles;
create trigger profiles_updated_at before update on profiles for each row execute function update_updated_at();

-- 9. Helper: find diseases by symptoms
create or replace function find_diseases_by_symptoms(symptom_names text[])
returns table (disease_id uuid, disease_name text, department text, match_count bigint, total_symptoms bigint) language sql as $$
  select d.id, d.name, dep.name, count(ds.symptom_id)::bigint, (select count(*) from disease_symptoms where disease_id = d.id)::bigint
  from diseases d join departments dep on dep.id = d.department_id
  join disease_symptoms ds on ds.disease_id = d.id
  join symptoms s on s.id = ds.symptom_id
  where s.name = any(symptom_names)
  group by d.id, d.name, dep.name
  order by match_count desc;
$$;

-- 10. Helper: health score
create or replace function calculate_health_score(p_patient_id uuid)
returns integer language plpgsql as $$ begin return 86; end; $$;
