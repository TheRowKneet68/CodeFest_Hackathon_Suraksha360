"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";
import {
  HeartPulse, LayoutDashboard, UsersRound, Stethoscope, Brain,
  Search, CalendarDays, LogOut, Megaphone, FilePenLine, Siren,
  Building2, Clock, Hospital, FileSearch, SearchX, ArrowLeft,
  PhoneCall, ShieldAlert, AlertTriangle, Pill, Plus, Trash2,
  ShieldCheck, ShieldOff, UserCheck, UserX, CheckCheck, X, FileHeart,
  ClipboardList, Activity, Thermometer, Droplets, Timer
} from "lucide-react";

type Doctor = { name?: string; department?: string; hospital?: string; specialty?: string; qualification?: string; opd_timing?: string; photo_url?: string };
type Disease = { name?: string; department?: string; symptoms?: string[]; context?: string };
type EdgeCase = { case_id?: string; title?: string; patient_profile?: string; diagnostic_challenge?: string; reported_symptoms?: string[]; expected_department?: string; recommended_action?: string };

function initials(name: string) {
  return name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
}

function riskRank(risk: string) {
  return { low: 1, medium: 2, high: 3 }[risk] || 0;
}

type Vitals = { bp?: string; hr?: string; temp?: string; spo2?: string; rr?: string };
type Patient = { id: string; name: string; condition: string; department: string; risk: string; note: string; time: string; vitals?: Vitals };
type Appointment = { time: string; patient: string; type: string; status: string };
type DoctorPrescription = { id: string; patientName: string; medication: string; dosage: string; frequency: string; route: string; notes: string; date: string };

const DOCTOR_PRESCRIPTIONS: DoctorPrescription[] = [
  { id: "RX-D1", patientName: "Anita Poudel", medication: "Amlodipine 5mg", dosage: "5mg", frequency: "Once daily", route: "Oral", notes: "Monitor BP weekly. Follow up in 2 weeks.", date: "2026-07-24" },
  { id: "RX-D2", patientName: "Sita Gurung", medication: "Paracetamol 650mg", dosage: "650mg", frequency: "Every 6 hours PRN", route: "Oral", notes: "For fever. Max 4 doses/day. Return if vomiting worsens.", date: "2026-07-24" },
  { id: "RX-D3", patientName: "Ram Kumar", medication: "Metformin 500mg", dosage: "500mg", frequency: "Twice daily with meals", route: "Oral", notes: "Continue current regimen. HbA1c check in 3 months.", date: "2026-07-23" },
];

const DUMMY_PATIENTS = [
  { id: "DUMMY-001", name: "Hari Sharma", email: "hari.sharma@example.com", blood_group: "A+", gender: "male" },
  { id: "DUMMY-002", name: "Sunita Karki", email: "sunita.karki@example.com", blood_group: "O+", gender: "female" },
  { id: "DUMMY-003", name: "Rajan Thapa", email: "rajan.thapa@example.com", blood_group: "B-", gender: "male" },
  { id: "DUMMY-004", name: "Anita Poudel", email: "anita.poudel@example.com", blood_group: "AB+", gender: "female" },
  { id: "DUMMY-005", name: "Ram Kumar", email: "ram.kumar@example.com", blood_group: "O-", gender: "male" },
  { id: "DUMMY-006", name: "Sita Gurung", email: "sita.gurung@example.com", blood_group: "A-", gender: "female" },
  { id: "DUMMY-007", name: "Bikash Magar", email: "bikash.magar@example.com", blood_group: "B+", gender: "male" },
  { id: "DUMMY-008", name: "Maya Shrestha", email: "maya.shrestha@example.com", blood_group: "AB-", gender: "female" },
];

const STATIC_PATIENTS: Patient[] = [
  { id: "PAT-1024", name: "Anita Poudel", condition: "Hypertension", department: "Cardiology", risk: "medium", note: "BP log rising for three days", time: "09:10 AM", vitals: { bp: "158/95", hr: "88", temp: "98.6°F", spo2: "97%", rr: "18" } },
  { id: "PAT-1031", name: "Ram Kumar", condition: "Type 2 Diabetes", department: "General Medicine", risk: "low", note: "Follow-up glucose review", time: "09:35 AM", vitals: { bp: "126/82", hr: "74", temp: "98.4°F", spo2: "98%", rr: "16" } },
  { id: "PAT-1042", name: "Sita Gurung", condition: "Dengue warning signs", department: "Emergency Medicine", risk: "high", note: "Vomiting and severe abdominal pain", time: "10:05 AM", vitals: { bp: "98/60", hr: "112", temp: "103.2°F", spo2: "94%", rr: "24" } },
  { id: "PAT-1056", name: "Bikash Magar", condition: "Asthma flare", department: "Pulmonology", risk: "medium", note: "Shortness of breath after cold exposure", time: "10:30 AM", vitals: { bp: "122/78", hr: "96", temp: "99.1°F", spo2: "93%", rr: "22" } },
  { id: "PAT-1063", name: "Maya Shrestha", condition: "Cataract review", department: "Ophthalmology", risk: "low", note: "Post-op one week check", time: "11:00 AM", vitals: { bp: "118/76", hr: "72", temp: "98.2°F", spo2: "99%", rr: "14" } },
];

const STATIC_APPOINTMENTS: Appointment[] = [
  { time: "09:10", patient: "Anita Poudel", type: "BP review", status: "Checked in" },
  { time: "09:35", patient: "Ram Kumar", type: "Diabetes follow-up", status: "Waiting" },
  { time: "10:05", patient: "Sita Gurung", type: "Urgent triage", status: "Priority" },
  { time: "11:00", patient: "Maya Shrestha", type: "Eye follow-up", status: "Scheduled" },
];

export default function DoctorDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [query, setQuery] = useState("");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [edgeCases, setEdgeCases] = useState<EdgeCase[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; title: string; message: string }[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [docPrescriptions, setDocPrescriptions] = useState<DoctorPrescription[]>(DOCTOR_PRESCRIPTIONS);
  const [rxForm, setRxForm] = useState({ patient: "", medication: "", dosage: "", frequency: "Once daily", route: "Oral", notes: "" });

  type ConsentRequestItem = { id: string; patient_id: string; status: string; message?: string; created_at: string; patient_name?: string };
  type ConsentedPatient = { id: string; patient_id: string; granted_at: string; scope: string; patient_name?: string; patient_email?: string };
  type PatientSummary = {
    patient_id: string;
    name: string;
    email?: string;
    blood_group?: string;
    gender?: string;
    latest_vitals?: { temperature?: number; blood_pressure_systolic?: number; blood_pressure_diastolic?: number; heart_rate?: number; spo2?: number; recorded_at?: string };
    recent_records: { diagnosis?: string; visit_date?: string; status?: string }[];
    active_rx_count: number;
    last_visit?: string;
    risk: "low" | "medium" | "high";
  };
  const [consentRequests, setConsentRequests] = useState<ConsentRequestItem[]>([]);
  const [consentedPatients, setConsentedPatients] = useState<ConsentedPatient[]>([]);
  const [patientSummaries, setPatientSummaries] = useState<Record<string, PatientSummary>>({});
  const [summariesLoading, setSummariesLoading] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");
  const [patientSearchResults, setPatientSearchResults] = useState<{ id: string; name: string; email?: string; blood_group?: string; gender?: string }[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedPatientData, setSelectedPatientData] = useState<{ vitals: any[]; prescriptions: any[]; records: any[] }>({ vitals: [], prescriptions: [], records: [] });
  const [patientDataLoading, setPatientDataLoading] = useState(false);
  const [reviewPatient, setReviewPatient] = useState<Patient | null>(null);

  const supabase = createClient();

  const showToast = useCallback((title: string, message: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3400);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    async function loadDoctorData() {
      const [docsRes, disRes, edgesRes] = await Promise.all([
        supabase.from("doctors").select("*, departments(name), hospitals(name)"),
        supabase.from("diseases").select("*, departments(name), disease_symptoms(symptoms(name))"),
        supabase.from("edge_cases").select("*"),
      ]);

      if (docsRes.data) {
        setDoctors(docsRes.data.map(d => ({
          name: d.name,
          department: (d as any).departments?.name || "General",
          hospital: (d as any).hospitals?.name,
          specialty: d.specialty,
          qualification: d.qualification,
          opd_timing: d.opd_timing,
          photo_url: d.photo_url,
        })));
      }

      if (disRes.data) {
        setDiseases(disRes.data.map(d => ({
          name: d.name,
          department: (d as any).departments?.name || "General",
          symptoms: [...new Set(((d as any).disease_symptoms || []).map((ds: any) => ds.symptoms?.name).filter((s: any) => s))] as string[],
          context: d.nepal_context || d.description || "",
        })));
      }

      if (edgesRes.data) setEdgeCases(edgesRes.data as any);
      setDataLoaded(true);
    }
    loadDoctorData();
  }, []);

  const tabTitles: Record<string, string> = {
    dashboard: "Dashboard",
    emergency: "Emergency Cases",
    queue: "Patient Queue",
    access: "Patient Access",
    prescriptions: "Prescriptions",
    directory: "Directory",
    insights: "Risk Insights",
  };

  function filterByQuery<T>(items: T[], selector: (item: T) => string): T[] {
    if (!query) return items;
    return items.filter(item => selector(item).toLowerCase().includes(query));
  }

  const searchPatients = useCallback(async (term: string) => {
    if (!term.trim()) { setPatientSearchResults([]); return; }
    const lower = term.toLowerCase();
    const matchedDummy = DUMMY_PATIENTS.filter(p =>
      p.name.toLowerCase().includes(lower) || p.email.toLowerCase().includes(lower)
    );
    let results: { id: string; name: string; email?: string; blood_group?: string; gender?: string }[] = [...matchedDummy];
    try {
      const { data, error } = await supabase.rpc("search_patients", { search_term: term });
      if (!error && data) {
        const dbResults = data as { id: string; name: string; email?: string; blood_group?: string; gender?: string }[];
        for (const r of dbResults) {
          if (!results.some(d => d.name.toLowerCase() === r.name.toLowerCase())) {
            results.push(r);
          }
        }
      }
    } catch {}
    setPatientSearchResults(results);
  }, [supabase]);

  const requestAccess = useCallback(async (patientId: string, patientName: string) => {
    if (!user) return;
    const { error } = await supabase.from("consent_requests").insert({
      patient_id: patientId,
      doctor_id: user.id,
      doctor_name: user.user_metadata?.full_name || "Doctor",
      doctor_specialty: doctors[0]?.specialty || "General",
      status: "pending",
    });
    if (error) { showToast("Error", error.message); return; }
    showToast("Request sent", `Access request sent to ${patientName}. They will be notified to approve.`);
    setPatientSearch("");
    setPatientSearchResults([]);
  }, [user, supabase, doctors, showToast]);

  const DUMMY_PATIENT_DATA: Record<string, { vitals: any[]; prescriptions: any[]; records: any[] }> = {
    "DUMMY-001": {
      vitals: [
        { recorded_at: "2026-07-24T09:00:00", temperature: 98.4, blood_pressure_systolic: 130, blood_pressure_diastolic: 85, heart_rate: 78, spo2: 97, notes: "Routine checkup" },
        { recorded_at: "2026-07-17T10:00:00", temperature: 98.6, blood_pressure_systolic: 128, blood_pressure_diastolic: 82, heart_rate: 76, spo2: 98, notes: "Follow-up" },
      ],
      prescriptions: [
        { medication_name: "Amlodipine 5mg", dosage: "5mg", frequency: "Once daily", route: "Oral", status: "active", notes: "For mild hypertension. Monitor BP." },
        { medication_name: "Paracetamol 500mg", dosage: "500mg", frequency: "As needed", route: "Oral", status: "completed", notes: "For occasional headache." },
      ],
      records: [
        { visit_date: "2026-07-24", record_type: "Checkup", diagnosis: "Mild Hypertension", treatment: "Lifestyle modification + Amlodipine", notes: "BP slightly elevated. Follow up in 2 weeks." },
        { visit_date: "2026-07-10", record_type: "Consultation", diagnosis: "General weakness", treatment: "Vitamin supplements", notes: "Patient reported fatigue. Blood tests normal." },
      ],
    },
    "DUMMY-002": {
      vitals: [
        { recorded_at: "2026-07-23T11:00:00", temperature: 100.2, blood_pressure_systolic: 118, blood_pressure_diastolic: 76, heart_rate: 92, spo2: 96, notes: "Fever for 2 days" },
      ],
      prescriptions: [
        { medication_name: "Paracetamol 650mg", dosage: "650mg", frequency: "Every 6 hours", route: "Oral", status: "active", notes: "For fever. Stay hydrated." },
      ],
      records: [
        { visit_date: "2026-07-23", record_type: "Emergency", diagnosis: "Viral Fever", treatment: "Antipyretics + fluids", notes: "Mild viral infection. Rest recommended." },
      ],
    },
  };

  const loadPatientData = useCallback(async (patientId: string) => {
    setSelectedPatientId(patientId);
    setPatientDataLoading(true);
    if (patientId.startsWith("DUMMY-")) {
      const dummy = DUMMY_PATIENT_DATA[patientId] || { vitals: [], prescriptions: [], records: [] };
      setSelectedPatientData(dummy);
      setPatientDataLoading(false);
      return;
    }
    const [vitalsRes, rxRes, recordsRes] = await Promise.all([
      supabase.from("vitals").select("*").eq("patient_id", patientId).order("recorded_at", { ascending: false }).limit(10),
      supabase.from("prescriptions").select("*").eq("patient_id", patientId).order("prescribed_at", { ascending: false }).limit(20),
      supabase.from("health_records").select("*").eq("patient_id", patientId).order("visit_date", { ascending: false }).limit(20),
    ]);
    setSelectedPatientData({
      vitals: vitalsRes.data || [],
      prescriptions: rxRes.data || [],
      records: recordsRes.data || [],
    });
    setPatientDataLoading(false);
  }, [supabase]);

  const loadPatientSummaries = useCallback(async (patients: ConsentedPatient[]) => {
    if (!patients.length) return;
    setSummariesLoading(true);
    const ids = patients.map(p => p.patient_id);

    const [vitalsRes, recordsRes, rxRes] = await Promise.all([
      supabase.from("vitals").select("*").in("patient_id", ids).order("recorded_at", { ascending: false }).limit(100),
      supabase.from("health_records").select("*").in("patient_id", ids).order("visit_date", { ascending: false }).limit(100),
      supabase.from("prescriptions").select("patient_id, status").in("patient_id", ids).eq("status", "active"),
    ]);

    const vitalsByPatient: Record<string, any[]> = {};
    (vitalsRes.data || []).forEach(v => {
      if (!vitalsByPatient[v.patient_id]) vitalsByPatient[v.patient_id] = [];
      vitalsByPatient[v.patient_id].push(v);
    });

    const recordsByPatient: Record<string, any[]> = {};
    (recordsRes.data || []).forEach(r => {
      if (!recordsByPatient[r.patient_id]) recordsByPatient[r.patient_id] = [];
      recordsByPatient[r.patient_id].push(r);
    });

    const rxCountByPatient: Record<string, number> = {};
    (rxRes.data || []).forEach(r => {
      rxCountByPatient[r.patient_id] = (rxCountByPatient[r.patient_id] || 0) + 1;
    });

    const summaries: Record<string, PatientSummary> = {};
    patients.forEach(p => {
      const vitals = vitalsByPatient[p.patient_id] || [];
      const records = recordsByPatient[p.patient_id] || [];
      const latest = vitals[0];
      const riskLabels = records.map(r => (r.diagnosis || "").toLowerCase());
      const risk: "low" | "medium" | "high" = riskLabels.some(d => d.includes("dengue") || d.includes("hypertension") || d.includes("diabetes") || d.includes("pneumonia")) ? "high" : riskLabels.some(d => d.includes("fever") || d.includes("infection") || d.includes("gastro")) ? "medium" : "low";

      summaries[p.patient_id] = {
        patient_id: p.patient_id,
        name: p.patient_name || "Unknown",
        email: p.patient_email,
        latest_vitals: latest ? {
          temperature: latest.temperature,
          blood_pressure_systolic: latest.blood_pressure_systolic,
          blood_pressure_diastolic: latest.blood_pressure_diastolic,
          heart_rate: latest.heart_rate,
          spo2: latest.spo2,
          recorded_at: latest.recorded_at,
        } : undefined,
        recent_records: records.slice(0, 3).map(r => ({ diagnosis: r.diagnosis, visit_date: r.visit_date, status: r.status })),
        active_rx_count: rxCountByPatient[p.patient_id] || 0,
        last_visit: records[0]?.visit_date,
        risk,
      };
    });
    setPatientSummaries(summaries);
    setSummariesLoading(false);
  }, [supabase]);

  useEffect(() => {
    async function loadConsentData() {
      if (!user) return;
      const [requestsRes, consentsRes] = await Promise.all([
        supabase.from("consent_requests").select("*, profiles!consent_requests_patient_id_fkey(name)").eq("doctor_id", user.id).order("created_at", { ascending: false }),
        supabase.from("medical_history_consents").select("id, patient_id, granted_at, scope, profiles!medical_history_consents_patient_id_fkey(name, email)").eq("doctor_id", user.id).eq("is_revoked", false),
      ]);
      if (requestsRes.data) setConsentRequests(requestsRes.data.map(r => ({ id: r.id, patient_id: r.patient_id, status: r.status, message: r.message, created_at: r.created_at, patient_name: (r as any).profiles?.name })));
      if (consentsRes.data) {
        const mapped = consentsRes.data.map(c => ({ id: c.id, patient_id: c.patient_id, granted_at: c.granted_at, scope: c.scope, patient_name: (c as any).profiles?.name, patient_email: (c as any).profiles?.email }));
        setConsentedPatients(mapped);
        loadPatientSummaries(mapped);
      }
    }
    loadConsentData();
  }, [user, supabase, loadPatientSummaries]);

  const visiblePatients = filterByQuery(
    STATIC_PATIENTS,
    p => [p.name, p.id, p.condition, p.department, p.note, p.risk].join(" ")
  ).sort((a, b) => riskRank(b.risk) - riskRank(a.risk));

  const filteredDoctors = filterByQuery(
    doctors,
    d => [d.name, d.department, d.hospital, d.specialty].join(" ")
  );

  const filteredEdgeCases = filterByQuery(
    edgeCases,
    e => [e.title, e.patient_profile, e.expected_department, e.recommended_action, ...(e.reported_symptoms || [])].join(" ")
  );

  const emergencyPatients = STATIC_PATIENTS.filter(p =>
    p.department.toLowerCase().includes("emergency") || p.risk === "high"
  ).sort((a, b) => riskRank(b.risk) - riskRank(a.risk));

  const highRisk = STATIC_PATIENTS.filter(p => p.risk === "high").length;
  const departments = new Set(doctors.map(d => d.department));

  const summaryCards = [
    { icon: <UsersRound />, value: STATIC_PATIENTS.length, label: "patients in queue" },
    { icon: <Siren />, value: highRisk, label: "priority case today" },
    { icon: <Stethoscope />, value: doctors.length, label: "referral doctors" },
    { icon: <Building2 />, value: departments.size, label: "departments covered" },
  ];

  const emptyState = (title: string, message: string) => (
    <div className="empty-state"><SearchX /><h3>{title}</h3><p>{message}</p></div>
  );

  if (authLoading) {
    return (
      <div className="login-view" style={{ placeItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <span className="brand-mark" style={{ width: 64, height: 64, fontSize: 28 }}><HeartPulse /></span>
          <p style={{ marginTop: 16, color: "var(--muted)" }}>Loading Doctor Console...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    router.push("/");
    return null;
  }

  if (user.user_metadata?.role !== "doctor") {
    return (
      <div className="login-view">
        <div className="login-panel">
          <div className="brand-lockup">
            <span className="brand-mark"><HeartPulse /></span>
            <div>
              <p className="eyebrow">Suraksha360</p>
              <h1>Doctor Console</h1>
            </div>
          </div>
          <p className="login-copy">This account is not registered as a doctor. Please use the patient portal, or sign up as a doctor.</p>
          <Link className="btn btn-primary btn-block" href="/" style={{ textDecoration: "none" }}>
            <ArrowLeft /> Go to Patient Portal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-shell">
      <aside className="sidebar doctor-sidebar" aria-label="Doctor navigation">
        <Link className="sidebar-brand" href="/">
          <span className="brand-mark"><HeartPulse /></span>
          <span><strong>Swasthya Sathi</strong><small>Doctor console</small></span>
        </Link>
        <nav className="side-nav">
          {([
            { key: "dashboard", icon: <LayoutDashboard />, label: "Dashboard" },
            { key: "emergency", icon: <Siren />, label: "Emergency" },
            { key: "queue", icon: <UsersRound />, label: "Patient Queue" },
            { key: "access", icon: <ShieldCheck />, label: "Patient Access" },
            { key: "prescriptions", icon: <Pill />, label: "Prescriptions" },
            { key: "directory", icon: <Stethoscope />, label: "Directory" },
            { key: "insights", icon: <Brain />, label: "Risk Insights" },
          ] as const).map(item => (
            <button
              key={item.key}
              className={`nav-item ${activeTab === item.key ? "is-active" : ""}`}
              type="button"
              onClick={() => {
                setActiveTab(item.key);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              {item.icon}<span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-card">
          <span className={`status-dot ${dataLoaded ? "is-ready" : ""}`}></span>
          <strong>Clinical data</strong>
          <p>{dataLoaded ? "All clinical data loaded from database." : "Loading data..."}</p>
        </div>
      </aside>

      <header className="topbar doctor-topbar">
        <div>
          <p className="eyebrow">Doctor shift</p>
          <h2>{tabTitles[activeTab]}</h2>
        </div>
        <div className="topbar-actions">
          <label className="search-field">
            <Search />
            <input type="search" placeholder="Search patients, departments, diseases" value={query} onChange={e => setQuery(e.target.value.trim().toLowerCase())} />
          </label>
          <Link className="btn btn-secondary" href="/appointments"><CalendarDays /> Appointments</Link>
          <button className="icon-button" type="button" onClick={async () => { await supabase.auth.signOut(); }} aria-label="Log out"><LogOut /></button>
        </div>
      </header>

      <main className="content-shell doctor-content">
        {activeTab === "dashboard" && (
          <section className="doctor-tab is-active">
            <div className="doctor-hero">
              <div>
                <p className="eyebrow">Morning clinic</p>
                <h1>Good morning, Dr. Sumin. Your queue is prioritized.</h1>
                <p>Critical cases, follow-up windows, and common regional disease patterns are grouped so a judge can understand the workflow quickly.</p>
              </div>
              <div className="hero-actions">
                <button className="btn btn-primary" type="button" onClick={() => {
                  const next = visiblePatients[0];
                  showToast("Calling next patient", next ? `${next.name} is first in the current queue.` : "No visible patients in this filter.");
                }}><Megaphone /> Call next patient</button>
                <button className="btn btn-secondary" type="button" onClick={() => showToast("Clinical note opened", "Demo note action saved locally for the presentation.")}><FilePenLine /> Write note</button>
              </div>
            </div>

            <div className="summary-grid">
              {summaryCards.map((card, i) => (
                <article key={i} className="summary-card">
                  <span className="icon-bubble">{card.icon}</span>
                  <strong>{card.value}</strong>
                  <span>{card.label}</span>
                </article>
              ))}
            </div>

            <div className="doctor-grid-layout">
              <section className="panel">
                <div className="panel-header">
                  <div><p className="eyebrow">Live queue</p><h2>Patients needing review</h2></div>
                  <span className="pill">OPD 9 AM - 1 PM</span>
                </div>
                <div className="queue-list">
                  {visiblePatients.slice(0, 4).length ? visiblePatients.slice(0, 4).map(p => (
                    <article key={p.id} className="queue-card">
                      <div className="queue-main">
                        <span className="avatar-initials">{initials(p.name)}</span>
                        <div>
                          <h3>{p.name}</h3>
                          <p>{p.condition} - {p.note}</p>
                          <div className="meta-line">
                            <span className="tag">{p.id}</span>
                            <span className="tag">{p.department}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`pill risk-${p.risk}`}>{p.risk} risk</span>
                    </article>
                  )) : emptyState("No queue matches", "Clear the doctor search to see all patients.")}
                </div>
              </section>

              <section className="panel accent-panel">
                <div className="panel-header">
                  <div><p className="eyebrow">Today</p><h2>Appointments</h2></div>
                </div>
                <div className="appointment-stack">
                  {STATIC_APPOINTMENTS.map((item, i) => (
                    <article key={i} className="appointment-card">
                      <div className="panel-header">
                        <div>
                          <h3>{item.time} - {item.patient}</h3>
                          <p>{item.type}</p>
                        </div>
                        <span className="pill">{item.status}</span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </section>
        )}

        {activeTab === "emergency" && (
          <section className="doctor-tab is-active">
            <div className="emergency-hero">
              <div>
                <p className="eyebrow">Emergency triage</p>
                <h1>Review critical cases requiring immediate attention.</h1>
                <p>Patients flagged as high-risk or routed through the Emergency Medicine department are listed here for rapid triage review.</p>
              </div>
              <div className="emergency-actions">
                <a className="btn btn-danger" href="tel:102"><PhoneCall /> Call ambulance 102</a>
                <a className="btn btn-secondary" href="tel:100"><ShieldAlert /> Police 100</a>
              </div>
            </div>

            <div className="summary-grid">
              <article className="summary-card">
                <span className="icon-bubble"><AlertTriangle /></span>
                <strong>{emergencyPatients.length}</strong>
                <span>emergency cases today</span>
              </article>
              <article className="summary-card">
                <span className="icon-bubble"><Siren /></span>
                <strong>{emergencyPatients.filter(p => p.risk === "high").length}</strong>
                <span>critical priority</span>
              </article>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div><p className="eyebrow">Active cases</p><h2>Emergency patient queue</h2></div>
              </div>
              <div className="doctor-table">
                {emergencyPatients.length ? (
                  <table>
                    <thead>
                      <tr><th>Patient</th><th>Condition</th><th>Department</th><th>Risk</th><th>Time</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      {emergencyPatients.map(p => (
                        <tr key={p.id}>
                          <td>
                            <div className="table-patient">
                              <span className="avatar-initials">{initials(p.name)}</span>
                              <div><strong>{p.name}</strong><span>{p.id}</span></div>
                            </div>
                          </td>
                          <td>{p.condition}<br /><span className="tag">{p.note}</span></td>
                          <td>{p.department}</td>
                          <td><span className={`pill risk-${p.risk}`}>{p.risk}</span></td>
                          <td>{p.time}</td>
                          <td>
                            <button className="btn btn-secondary" type="button" onClick={() => showToast("Emergency review opened", `${p.name} is ready for triage.`)}>
                              <FileSearch /> Triage
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : emptyState("No emergency cases", "No patients currently flagged for emergency triage.")}
              </div>
            </div>

            <div className="panel" style={{ marginTop: "1.5rem" }}>
              <div className="panel-header">
                <div><p className="eyebrow">Critical edge cases</p><h2>Misdiagnosis risk patterns</h2></div>
              </div>
              <div className="edge-grid">
                {filteredEdgeCases.slice(0, 4).length ? filteredEdgeCases.slice(0, 4).map((c, i) => (
                  <article key={i} className="edge-card">
                    <span className="pill">{c.case_id || "Risk case"}</span>
                    <h3>{c.title}</h3>
                    <p>{c.diagnostic_challenge || c.patient_profile || ""}</p>
                    <div className="symptom-line">
                      {(c.reported_symptoms || []).map((s, j) => <span key={j} className="tag">{s}</span>)}
                    </div>
                    <p><strong>{c.expected_department || "Escalate"}</strong></p>
                    <p>{c.recommended_action || "Escalate for clinical review."}</p>
                  </article>
                )) : emptyState("No critical edge cases", "No misdiagnosis risk data available.")}
              </div>
            </div>
          </section>
        )}

        {activeTab === "prescriptions" && (
          <section className="doctor-tab is-active">
            <div className="section-intro">
              <p className="eyebrow">Prescriptions</p>
              <h1>Write and manage patient prescriptions.</h1>
              <p>Prescriptions are visible to patients in their portal with dosage reminders.</p>
            </div>

            <div className="doctor-grid-layout">
              <section className="panel">
                <div className="panel-header">
                  <div><p className="eyebrow">New prescription</p><h2>Write prescription</h2></div>
                </div>
                <form style={{ display: "flex", flexDirection: "column", gap: 12 }} onSubmit={e => {
                  e.preventDefault();
                  if (!rxForm.patient || !rxForm.medication) { showToast("Missing fields", "Patient and medication name are required."); return; }
                  const newRx: DoctorPrescription = { id: `RX-D${Date.now()}`, patientName: rxForm.patient, medication: rxForm.medication, dosage: rxForm.dosage, frequency: rxForm.frequency, route: rxForm.route, notes: rxForm.notes, date: new Date().toISOString().slice(0, 10) };
                  setDocPrescriptions(prev => [newRx, ...prev]);
                  setRxForm({ patient: "", medication: "", dosage: "", frequency: "Once daily", route: "Oral", notes: "" });
                  showToast("Prescription saved", `${newRx.medication} prescribed to ${newRx.patientName}.`);
                }}>
                  <label>
                    <span>Patient name</span>
                    <select value={rxForm.patient} onChange={e => setRxForm(p => ({ ...p, patient: e.target.value }))} required>
                      <option value="">Select patient</option>
                      {STATIC_PATIENTS.map(p => <option key={p.id} value={p.name}>{p.name} — {p.condition}</option>)}
                    </select>
                  </label>
                  <label>
                    <span>Medication</span>
                    <input type="text" placeholder="e.g. Amoxicillin 500mg" value={rxForm.medication} onChange={e => setRxForm(p => ({ ...p, medication: e.target.value }))} required />
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <label>
                      <span>Dosage</span>
                      <input type="text" placeholder="e.g. 500mg" value={rxForm.dosage} onChange={e => setRxForm(p => ({ ...p, dosage: e.target.value }))} />
                    </label>
                    <label>
                      <span>Frequency</span>
                      <select value={rxForm.frequency} onChange={e => setRxForm(p => ({ ...p, frequency: e.target.value }))}>
                        <option>Once daily</option>
                        <option>Twice daily</option>
                        <option>Three times daily</option>
                        <option>Every 6 hours</option>
                        <option>Every 8 hours</option>
                        <option>As needed</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    <span>Route</span>
                    <select value={rxForm.route} onChange={e => setRxForm(p => ({ ...p, route: e.target.value }))}>
                      <option>Oral</option>
                      <option>IV</option>
                      <option>IM</option>
                      <option>Topical</option>
                      <option>Inhalation</option>
                    </select>
                  </label>
                  <label>
                    <span>Clinical notes</span>
                    <textarea rows={3} placeholder="Instructions, side effects to watch, follow-up..." value={rxForm.notes} onChange={e => setRxForm(p => ({ ...p, notes: e.target.value }))} style={{ resize: "vertical" }} />
                  </label>
                  <button className="btn btn-primary btn-block" type="submit"><Plus /> Save prescription</button>
                </form>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div><p className="eyebrow">Recent</p><h2>Prescribed today</h2></div>
                  <span className="pill">{docPrescriptions.length} total</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {docPrescriptions.map((rx, i) => (
                    <article key={i} style={{ padding: 14, borderRadius: "var(--radius)", background: "var(--surface-strong)", display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong style={{ color: "var(--ink)" }}>{rx.medication}</strong>
                        <button className="icon-button" type="button" onClick={() => { setDocPrescriptions(prev => prev.filter((_, j) => j !== i)); showToast("Deleted", `${rx.medication} removed.`); }}><Trash2 size={14} /></button>
                      </div>
                      <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>Patient: {rx.patientName} — {rx.dosage} {rx.frequency} ({rx.route})</p>
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--muted)" }}>{rx.notes}</p>
                      <span className="tag" style={{ alignSelf: "flex-start" }}>{rx.date}</span>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          </section>
        )}

        {activeTab === "access" && (
          <section className="doctor-tab is-active">
            <div className="section-intro">
              <p className="eyebrow">Patient access</p>
              <h1>Manage patient record access</h1>
              <p>Search for patients to request access to their medical history. Only patients who approve can be viewed.</p>
            </div>

            <div className="panel" style={{ marginBottom: 20 }}>
              <div className="panel-header">
                <div><p className="eyebrow">Search patients</p><h2>Find a patient</h2></div>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
                <label style={{ flex: 1 }}>
                  <span>Search by patient name or email</span>
                  <div style={{ position: "relative" }}>
                    <Search size={16} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                    <input type="text" placeholder="e.g. Anita Poudel" value={patientSearch} onChange={e => { setPatientSearch(e.target.value); searchPatients(e.target.value); }} style={{ paddingLeft: 36 }} />
                  </div>
                </label>
              </div>
              {patientSearchResults.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
                  {patientSearchResults.map(p => {
                    const alreadyConsented = consentedPatients.some(c => c.patient_id === p.id);
                    const alreadyRequested = consentRequests.some(r => r.patient_id === p.id && r.status === "pending");
                    return (
                      <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: "var(--radius)", background: "var(--surface-strong)" }}>
                        <span className="avatar-initials">{initials(p.name)}</span>
                        <div style={{ flex: 1 }}>
                          <strong style={{ color: "var(--ink)" }}>{p.name}</strong>
                          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--muted)" }}>{p.email || ""} {p.blood_group ? `· ${p.blood_group}` : ""}</p>
                        </div>
                        {alreadyConsented ? (
                          <span className="pill good" style={{ display: "flex", alignItems: "center", gap: 4 }}><ShieldCheck size={14} /> Access granted</span>
                        ) : alreadyRequested ? (
                          <span className="pill" style={{ display: "flex", alignItems: "center", gap: 4 }}><Timer size={14} /> Request pending</span>
                        ) : (
                          <button className="btn btn-primary" type="button" onClick={() => requestAccess(p.id, p.name)}>
                            <ShieldCheck /> Request access
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {patientSearch && patientSearchResults.length === 0 && (
                <div className="empty-state" style={{ padding: "16px 0" }}>
                  <SearchX />
                  <h3>No patients found</h3>
                  <p>No matching patients found. Try a different name or email.</p>
                </div>
              )}
            </div>

            <div className="doctor-grid-layout">
              <section className="panel">
                <div className="panel-header">
                  <div><p className="eyebrow">Requests</p><h2>Sent requests</h2></div>
                  <span className="pill">{consentRequests.length} total</span>
                </div>
                {consentRequests.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {consentRequests.map(req => (
                      <div key={req.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: "var(--radius)", background: "var(--surface-strong)" }}>
                        <div style={{ flex: 1 }}>
                          <strong style={{ color: "var(--ink)" }}>{req.patient_name || "Unknown patient"}</strong>
                          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--muted)" }}>
                            {req.status === "pending" && "Waiting for patient approval"}
                            {req.status === "approved" && "Patient approved access"}
                            {req.status === "denied" && "Patient denied access"}
                            {req.message ? ` · "${req.message}"` : ""}
                          </p>
                          <span className="tag">{new Date(req.created_at).toLocaleDateString()}</span>
                        </div>
                        <span className={`pill ${req.status === "approved" ? "good" : req.status === "denied" ? "" : ""}`}>
                          {req.status === "pending" && <><Timer size={14} /> Pending</>}
                          {req.status === "approved" && <><UserCheck size={14} /> Approved</>}
                          {req.status === "denied" && <><UserX size={14} /> Denied</>}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: "24px 0" }}>
                    <ShieldOff size={28} />
                    <h3>No requests sent</h3>
                    <p>Search for a patient above and request access to view their medical history.</p>
                  </div>
                )}
              </section>

              <section className="panel accent-panel">
                <div className="panel-header">
                  <div><p className="eyebrow">Consented patients</p><h2>Patients who granted access</h2></div>
                  <span className="pill">{consentedPatients.length} active</span>
                </div>
                {summariesLoading ? (
                  <p style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>Loading patient summaries...</p>
                ) : consentedPatients.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {consentedPatients.map(c => {
                      const s = patientSummaries[c.patient_id];
                      const v = s?.latest_vitals;
                      return (
                        <article key={c.id} className="queue-card" style={{ cursor: "pointer" }} onClick={() => loadPatientData(c.patient_id)}>
                          <div className="queue-main">
                            <span className="avatar-initials">{initials(s?.name || "?")}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <h3>{s?.name || "Unknown patient"}</h3>
                                <span className={`pill risk-${s?.risk || "low"}`}>{s?.risk || "low"} risk</span>
                              </div>
                              <p style={{ fontSize: "0.8rem", color: "var(--muted)", margin: 0 }}>
                                {c.patient_email || ""}
                                {s?.last_visit ? ` · Last visit: ${s.last_visit}` : ""}
                              </p>
                              <div className="meta-line" style={{ marginTop: 6 }}>
                                {v?.temperature && <span className="tag"><Thermometer size={12} /> {v.temperature}°C</span>}
                                {v?.blood_pressure_systolic && <span className="tag"><Activity size={12} /> {v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</span>}
                                {v?.heart_rate && <span className="tag"><HeartPulse size={12} /> {v.heart_rate} bpm</span>}
                                {v?.spo2 && <span className="tag"><Droplets size={12} /> SpO2: {v.spo2}%</span>}
                              </div>
                              <div className="meta-line" style={{ marginTop: 4 }}>
                                {s?.recent_records?.slice(0, 2).map((r, i) => (
                                  <span key={i} className="tag">{r.diagnosis || "No diagnosis"} ({r.visit_date || "?"})</span>
                                ))}
                                {s && s.active_rx_count > 0 && <span className="tag"><Pill size={12} /> {s.active_rx_count} active RX</span>}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <span style={{ color: "var(--success)" }}><ShieldCheck size={18} /></span>
                            <span className="tag">Since {new Date(c.granted_at).toLocaleDateString()}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: "24px 0" }}>
                    <ShieldOff size={28} />
                    <h3>No access granted yet</h3>
                    <p>Once a patient approves your request, their records will appear here.</p>
                  </div>
                )}
              </section>
            </div>

            {selectedPatientId && (
              <section className="panel" style={{ marginTop: 20 }}>
                <div className="panel-header">
                  <div><p className="eyebrow">Patient data</p><h2>Medical history</h2></div>
                  <button className="btn btn-secondary" type="button" onClick={() => setSelectedPatientId(null)}><X /> Close</button>
                </div>
                {patientDataLoading ? (
                  <p style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>Loading patient data...</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    {selectedPatientData.records.length > 0 && (
                      <div>
                        <strong style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}><ClipboardList size={16} /> Health records</strong>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {selectedPatientData.records.map((r: any, i: number) => (
                            <div key={i} style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "var(--surface-strong)" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                <span className="tag">{r.visit_date || "Unknown date"}</span>
                                <span className="tag">{r.record_type || "visit"}</span>
                              </div>
                              <strong style={{ color: "var(--ink)" }}>{r.diagnosis || "No diagnosis"}</strong>
                              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>{r.treatment || ""}</p>
                              {r.notes && <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{r.notes}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedPatientData.vitals.length > 0 && (
                      <div>
                        <strong style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}><Activity size={16} /> Vitals</strong>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {selectedPatientData.vitals.map((v: any, i: number) => (
                            <div key={i} style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "var(--surface-strong)" }}>
                              <span className="tag">{v.recorded_at?.split("T")[0] || "Unknown"}</span>
                              <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                                {v.temperature && <span className="tag"><Thermometer size={12} /> {v.temperature}°C</span>}
                                {v.blood_pressure_systolic && <span className="tag"><Activity size={12} /> {v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</span>}
                                {v.heart_rate && <span className="tag"><HeartPulse size={12} /> {v.heart_rate} bpm</span>}
                                {v.spo2 && <span className="tag"><Droplets size={12} /> SpO2: {v.spo2}%</span>}
                              </div>
                              {v.notes && <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{v.notes}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedPatientData.prescriptions.length > 0 && (
                      <div>
                        <strong style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}><Pill size={16} /> Prescriptions</strong>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {selectedPatientData.prescriptions.map((rx: any, i: number) => (
                            <div key={i} style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "var(--surface-strong)" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                <strong style={{ color: "var(--ink)" }}>{rx.medication_name}</strong>
                                <span className={`pill ${rx.status === "active" ? "good" : ""}`}>{rx.status || "active"}</span>
                              </div>
                              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>{rx.dosage || ""} {rx.frequency || ""} {rx.route ? `(${rx.route})` : ""}</p>
                              {rx.notes && <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>{rx.notes}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedPatientData.records.length === 0 && selectedPatientData.vitals.length === 0 && selectedPatientData.prescriptions.length === 0 && (
                      <div className="empty-state"><SearchX /><h3>No medical data found</h3><p>This patient has no recorded health data yet.</p></div>
                    )}
                  </div>
                )}
              </section>
            )}
          </section>
        )}

        {activeTab === "queue" && (
          <section className="doctor-tab is-active">
            <div className="section-intro">
              <p className="eyebrow">Patient queue</p>
              <h1>Focus on the cases with the highest risk first.</h1>
              <p>Search filters patient names, conditions, and triage notes without changing any backend contract.</p>
            </div>
            <div className="doctor-table">
              {visiblePatients.length ? (
                <table>
                  <thead>
                    <tr><th>Patient</th><th>Condition</th><th>Department</th><th>Risk</th><th>Time</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {visiblePatients.map(p => (
                      <tr key={p.id}>
                        <td>
                          <div className="table-patient">
                            <span className="avatar-initials">{initials(p.name)}</span>
                            <div><strong>{p.name}</strong><span>{p.id}</span></div>
                          </div>
                        </td>
                        <td>{p.condition}<br /><span className="tag">{p.note}</span></td>
                        <td>{p.department}</td>
                        <td><span className={`pill risk-${p.risk}`}>{p.risk}</span></td>
                        <td>{p.time}</td>
                        <td>
                          <button className="btn btn-secondary" type="button" onClick={() => setReviewPatient(p)}>
                            <FileSearch /> Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : emptyState("No patients found", "Try a broader search.")}
            </div>
          </section>
        )}

        {activeTab === "directory" && (
          <section className="doctor-tab is-active">
            <div className="section-intro">
              <p className="eyebrow">Referral directory</p>
              <h1>Coordinate care across departments.</h1>
              <p>Rendered from the same pokhara_doctors.json data used by the patient portal.</p>
            </div>
            <div className="doctor-grid">
              {filteredDoctors.length ? filteredDoctors.map((d, i) => (
                <article key={i} className="doctor-card">
                  <div className="doctor-card-header">
                    <img src={d.photo_url || "/HACK.jpg"} alt={`${d.name} profile photo`} width={58} height={58} loading="lazy" />
                    <div><h3>{d.name}</h3><p>{d.qualification || "Medical specialist"}</p></div>
                  </div>
                  <span className="pill">{d.department || "General"}</span>
                  <p>{d.specialty || "Specialist care"}</p>
                  <div className="doctor-meta">
                    <span><Hospital size={16} /> {d.hospital || "Hospital unavailable"}</span>
                    <span><Clock size={16} /> {d.opd_timing || "Confirm OPD timing"}</span>
                  </div>
                </article>
              )) : emptyState("No referral doctors found", "Try a different search term.")}
            </div>
          </section>
        )}

        {activeTab === "insights" && (
          <section className="doctor-tab is-active">
            <div className="section-intro">
              <p className="eyebrow">Risk insights</p>
              <h1>Clinical traps worth catching early.</h1>
              <p>High-risk misdiagnosis cases from the existing additional diseases JSON are presented as triage cards.</p>
            </div>
            <div className="edge-grid">
              {filteredEdgeCases.length ? filteredEdgeCases.map((c, i) => (
                <article key={i} className="edge-card">
                  <span className="pill">{c.case_id || "Risk case"}</span>
                  <h3>{c.title}</h3>
                  <p>{c.diagnostic_challenge || c.patient_profile || ""}</p>
                  <div className="symptom-line">
                    {(c.reported_symptoms || []).map((s, j) => <span key={j} className="tag">{s}</span>)}
                  </div>
                  <p><strong>{c.expected_department || "Escalate"}</strong></p>
                  <p>{c.recommended_action || "Escalate for clinical review."}</p>
                </article>
              )) : emptyState("No risk insight matches", "Clear search to see all edge cases.")}
            </div>
          </section>
        )}
      </main>

      {reviewPatient && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)" }} onClick={() => setReviewPatient(null)}>
          <div style={{ background: "linear-gradient(135deg, #0d3b3e 0%, #145c5e 50%, #0a2e30 100%)", borderRadius: "var(--radius)", padding: 28, maxWidth: 520, width: "90%", maxHeight: "85vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.4)", position: "relative", color: "#e0f2f1" }} onClick={e => e.stopPropagation()}>
            <button type="button" onClick={() => setReviewPatient(null)} style={{ position: "absolute", top: 14, right: 14, background: "rgba(255,255,255,0.1)", border: "none", cursor: "pointer", color: "#a0d2d0", padding: 6, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={20} /></button>

            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, color: "#ffffff" }}>{reviewPatient.name}</h2>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#80cbc4" }}>{reviewPatient.id}</p>
              </div>
              <span className={`pill risk-${reviewPatient.risk}`} style={{ marginLeft: "auto", fontSize: "0.85rem" }}>{reviewPatient.risk} risk</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
              <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)" }}>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Condition</p>
                <strong style={{ color: "#e0f2f1" }}>{reviewPatient.condition}</strong>
              </div>
              <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)" }}>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Department</p>
                <strong style={{ color: "#e0f2f1" }}>{reviewPatient.department}</strong>
              </div>
              <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)" }}>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Scheduled</p>
                <strong style={{ color: "#e0f2f1" }}>{reviewPatient.time}</strong>
              </div>
              <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)" }}>
                <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Risk Level</p>
                <strong style={{ color: reviewPatient.risk === "high" ? "#ef5350" : reviewPatient.risk === "medium" ? "#ffa726" : "#66bb6a" }}>{reviewPatient.risk === "high" ? "High / Critical" : reviewPatient.risk === "medium" ? "Medium / Moderate" : "Low / Stable"}</strong>
              </div>
            </div>

            <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", marginBottom: 18 }}>
              <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Triage Note</p>
              <p style={{ margin: "4px 0 0", color: "#e0f2f1" }}>{reviewPatient.note}</p>
            </div>

            {reviewPatient.vitals && (
              <div>
                <p style={{ margin: "0 0 8px", fontSize: "0.8rem", color: "#80cbc4", textTransform: "uppercase", letterSpacing: "0.05em" }}>Vitals</p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 8 }}>
                  {reviewPatient.vitals.bp && (
                    <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", textAlign: "center" }}>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4" }}>BP</p>
                      <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{reviewPatient.vitals.bp}</strong>
                    </div>
                  )}
                  {reviewPatient.vitals.hr && (
                    <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", textAlign: "center" }}>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4" }}>Heart Rate</p>
                      <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{reviewPatient.vitals.hr} bpm</strong>
                    </div>
                  )}
                  {reviewPatient.vitals.temp && (
                    <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", textAlign: "center" }}>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4" }}>Temp</p>
                      <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{reviewPatient.vitals.temp}</strong>
                    </div>
                  )}
                  {reviewPatient.vitals.spo2 && (
                    <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", textAlign: "center" }}>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4" }}>SpO2</p>
                      <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{reviewPatient.vitals.spo2}</strong>
                    </div>
                  )}
                  {reviewPatient.vitals.rr && (
                    <div style={{ padding: "10px 14px", borderRadius: "var(--radius)", background: "rgba(255,255,255,0.08)", textAlign: "center" }}>
                      <p style={{ margin: 0, fontSize: "0.75rem", color: "#80cbc4" }}>Resp Rate</p>
                      <strong style={{ fontSize: "1.1rem", color: "#ffffff" }}>{reviewPatient.vitals.rr}/min</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button type="button" onClick={() => { setReviewPatient(null); showToast("Chart opened", `${reviewPatient.name}'s chart is now available.`); }} style={{ marginTop: 20, width: "100%", padding: "12px 0", border: "none", borderRadius: "var(--radius)", background: "linear-gradient(135deg, #26a69a, #00897b)", color: "#ffffff", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <FileSearch /> Open Patient Chart
            </button>
          </div>
        </div>
      )}

      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toasts.map(t => (
          <div key={t.id} className="toast"><strong>{t.title}</strong><span>{t.message}</span></div>
        ))}
      </div>
    </div>
  );
}
