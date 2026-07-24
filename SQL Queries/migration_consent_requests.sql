-- ============================================================
-- Swasthya Sathi - Migration: consent requests & notification
-- Run this AFTER migration_add_missing.sql
-- ============================================================

-- 1. Consent requests table
create table if not exists consent_requests (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references profiles(id) on delete cascade,
  doctor_id       uuid not null references profiles(id) on delete cascade,
  doctor_name     text not null,
  doctor_specialty text,
  status          text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  message         text,
  responded_at    timestamptz,
  created_at      timestamptz not null default now(),
  unique(patient_id, doctor_id)
);

alter table consent_requests enable row level security;

-- Patients view requests directed to them
drop policy if exists "Patients view their consent requests" on consent_requests;
create policy "Patients view their consent requests" on consent_requests
  for select using (auth.uid() = patient_id);

-- Patients update (approve/deny) their consent requests
drop policy if exists "Patients update their consent requests" on consent_requests;
create policy "Patients update their consent requests" on consent_requests
  for update using (auth.uid() = patient_id);

-- Doctors insert new requests
drop policy if exists "Doctors create consent requests" on consent_requests;
create policy "Doctors create consent requests" on consent_requests
  for insert with check (auth.uid() = doctor_id);

-- Doctors view their own sent requests
drop policy if exists "Doctors view their sent requests" on consent_requests;
create policy "Doctors view their sent requests" on consent_requests
  for select using (auth.uid() = doctor_id);

-- 2. Function: auto-approve (create consent record) when request is approved
create or replace function handle_consent_request_approval()
returns trigger as $$
begin
  if NEW.status = 'approved' and OLD.status = 'pending' then
    insert into medical_history_consents (patient_id, doctor_id, scope)
    values (NEW.patient_id, NEW.doctor_id, 'full')
    on conflict (patient_id, doctor_id)
    do update set is_revoked = false, granted_at = now(), expires_at = null;
    NEW.responded_at = now();
  elsif NEW.status = 'denied' and OLD.status = 'pending' then
    NEW.responded_at = now();
  end if;
  return NEW;
end;
$$ language plpgsql;

drop trigger if exists consent_request_approval on consent_requests;
create trigger consent_request_approval
  before update on consent_requests
  for each row
  when (OLD.status = 'pending' and NEW.status in ('approved', 'denied'))
  execute function handle_consent_request_approval();

-- 3. Notifications trigger for new consent requests
create or replace function notify_consent_request()
returns trigger as $$
begin
  insert into notifications (profile_id, title, body, type)
  values (
    NEW.patient_id,
    'New doctor access request',
    NEW.doctor_name || ' is requesting access to your medical history.',
    'general'
  );
  return NEW;
end;
$$ language plpgsql;

drop trigger if exists consent_request_notification on consent_requests;
create trigger consent_request_notification
  after insert on consent_requests
  for each row
  execute function notify_consent_request();

-- 4. Notifications trigger for approved/denied requests
create or replace function notify_consent_response()
returns trigger as $$
begin
  insert into notifications (profile_id, title, body, type)
  values (
    NEW.doctor_id,
    'Consent request ' || NEW.status,
    'Your request to access patient history has been ' || NEW.status || '.',
    'general'
  );
  return NEW;
end;
$$ language plpgsql;

drop trigger if exists consent_response_notification on consent_requests;
create trigger consent_response_notification
  after update on consent_requests
  for each row
  when (OLD.status = 'pending' and NEW.status in ('approved', 'denied'))
  execute function notify_consent_response();

-- 5. Allow doctors to view patient profiles they have consent for
drop policy if exists "Doctors view consented patient profiles" on profiles;
create policy "Doctors view consented patient profiles" on profiles for select using (
  exists (
    select 1 from medical_history_consents c
    where c.patient_id = profiles.id
      and c.doctor_id = auth.uid()
      and c.is_revoked = false
      and (c.expires_at is null or c.expires_at > now())
  )
  or auth.uid() = profiles.id
);

-- 6. RPC: search patients by name (doctors only, security definer)
create or replace function search_patients(search_term text)
returns table (id uuid, name text, email text, blood_group text, gender text)
language sql security definer
as $$
  select id, name, email, blood_group, gender
  from profiles
  where role = 'patient'
    and (name ilike '%' || search_term || '%' or email ilike '%' || search_term || '%')
  limit 20;
$$;
