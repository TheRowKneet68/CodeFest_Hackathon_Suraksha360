# CodeFest_Hackathon_Suraksha360
People often struggle to identify their symptoms and find the right doctor or healthcare facility in time, leading to deplayed or inappropriate care.

# Swasthya Sathi

> **An AI-Powered Digital Healthcare Ecosystem**  
> Developed by **Team Suraksha360**

Swasthya Sathi is an intelligent healthcare platform designed to simplify healthcare access through Artificial Intelligence, secure Electronic Health Records (EHR), smart doctor discovery, appointment management, and emergency assistance. The platform aims to bridge the gap between patients and healthcare providers by delivering accurate, accessible, and centralized healthcare services.

---

## Overview

Healthcare information is often fragmented across hospitals, clinics, and paper-based records, making it difficult for patients to access their medical history or receive timely care. Swasthya Sathi addresses these challenges by providing a unified digital platform that enables users to securely manage health records, receive AI-assisted medical guidance, and connect with the right healthcare professionals.

---

## Key Features

### AI Symptom Analysis
- AI-powered symptom assessment
- Possible disease identification
- Severity evaluation
- Specialist recommendations
- Personalized health guidance

### Electronic Health Records (EHR)
- Secure cloud-based medical records
- Prescription history
- Laboratory reports
- Diagnosis history
- Medication tracking
- Health timeline

### Doctor Discovery
- Search by specialization
- Find doctors based on symptoms or diseases
- Appointment scheduling
- Healthcare provider profiles

### Appointment Management
- Book appointments
- Manage schedules
- Appointment history
- Status tracking

### AI Healthcare Assistant
- Conversational AI support
- Medical information assistance
- Health-related guidance
- Context-aware interactions

### Emergency Assistance
Integrated IoT prototype supporting:
- Emergency SOS
- GPS location tracking
- GSM-based emergency alerts
- OLED status display

---

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript

### Backend
- Next.js API Routes
- Node.js

### Database
- Supabase (PostgreSQL)

### Artificial Intelligence
- OpenAI API
- AI-powered healthcare assistant

### Hardware
- ESP32 / ESP8266
- SIM800L GSM Module
- GPS Module
- OLED Display

---

## Project Structure

```
CodeFest_Hackathon_Suraksha360
│
├── app/
├── components/
├── lib/
├── public/
├── supabase/
├── SQL Queries/
├── Json Files/
├── Hardware/
├── package.json
└── README.md
```

---

## Installation

### Clone the Repository

```bash
git clone https://github.com/TheRowKneet68/CodeFest_Hackathon_Suraksha360.git
```

### Navigate to the Project

```bash
cd CodeFest_Hackathon_Suraksha360
```

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env.local` file.

```env
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

OPENAI_API_KEY=YOUR_OPENAI_API_KEY
```

### Run the Development Server

```bash
npm run dev
```

Visit:

```
http://localhost:3000
```

---

## Database

The application uses **Supabase PostgreSQL** to manage:

- Users
- Doctors
- Diseases
- Symptoms
- Medical Records
- Appointments
- Emergency Contacts

Database schema and migration files are available in the `SQL Queries` and `supabase` directories.

---

## System Workflow

```text
Patient
   │
   ▼
User Authentication
   │
   ▼
AI Symptom Analysis
   │
   ▼
Possible Conditions
   │
   ▼
Specialist Recommendation
   │
   ▼
Appointment Booking
   │
   ▼
Medical Records Updated
   │
   ▼
Emergency Assistance (Optional)
```

---

## Future Roadmap

- Wearable Device Integration
- Heart Rate & SpO₂ Monitoring
- Blood Pressure Monitoring
- ECG Support
- Telemedicine
- Hospital Management Dashboard
- Pharmacy Integration
- Ambulance Tracking
- Voice Assistant
- Predictive Healthcare Analytics
- Offline Support

---

## Business Model

Swasthya Sathi follows a scalable Software-as-a-Service (SaaS) model.

- **Individual Users** – Premium health subscriptions with advanced AI features.
- **Hospitals & Clinics** – Subscription-based healthcare management platform.
- **Healthcare APIs** – Secure integrations for hospitals, insurance providers, and healthcare organizations.
- **IoT Solutions** – Smart healthcare and emergency monitoring devices.
- **Enterprise Solutions** – Custom healthcare platforms for institutions and government agencies.

---

## Team

**Project:** Swasthya Sathi

**Developed by:** **Team Suraksha360**

---

## Vision

Our vision is to build a secure, intelligent, and accessible digital healthcare ecosystem that empowers individuals with lifelong health records, AI-assisted medical guidance, and seamless connectivity between patients, healthcare professionals, and emergency services.

---

## License

This project is released under the **MIT License**.

---

<p align="center">
<strong>Swasthya Sathi</strong><br>
<i>Your Health. Your Record. Your Control.</i><br><br>
Developed with ❤️ by <strong>Team Suraksha360</strong>
</p>
