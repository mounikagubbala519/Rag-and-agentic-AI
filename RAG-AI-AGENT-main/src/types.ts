export enum Department {
  CARDIOLOGY = "Cardiology",
  DERMATOLOGY = "Dermatology",
  PEDIATRIC = "Pediatric Care",
  ORTHOPEDICS = "Orthopedics",
  NEUROLOGY = "Neurology",
  GENERAL_MEDICINE = "General Medicine"
}

export interface Doctor {
  id: string;
  name: string;
  department: Department;
  experienceYears: number;
  rating: number;
  price: number;
  avatarUrl: string;
  languages: string[];
  bio: string;
  availability: string[]; // e.g. ["Monday 10:00 AM - 1:00 PM", "Wednesday 2:00 PM - 5:00 PM"]
  specialties: string[];
}

export interface HospitalDocument {
  id: string;
  title: string;
  category: "Policy" | "FAQ" | "Information" | "DoctorListing";
  content: string;
  updatedAt: string;
}

export type TriageUrgency = "CRITICAL_EMERGENCY" | "OPD_COULD_WAIT" | "SPECIALIST_CONSULT" | "ROUTINE_PREVENTION";

export interface TriageResult {
  urgency: TriageUrgency;
  primaryDepartment: Department | "EMERGENCY_DEPT" | "NONE";
  explanation: string;
  homeCareAdvice: string[];
  warningSymptoms: string[];
}

export interface Appointment {
  id: string;
  patientName: string;
  patientAge: number;
  patientGender: "Male" | "Female" | "Other";
  doctorId: string;
  doctorName: string;
  department: Department;
  date: string;
  timeSlot: string;
  symptoms: string;
  triageUrgency?: TriageUrgency;
  status: "Pending" | "Approved" | "Cancelled" | "Completed";
  notes?: string;
  createdAt: string;
}

export type MedicalAgentType = "Reception" | "DoctorFinder" | "ReportAnalyzer" | "Appointment" | "Emergency";

export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  agent?: MedicalAgentType;
  timestamp: string;
  language: string;
  audioUrl?: string; // Standard base64 or PCM audio if available
  sources?: string[]; // Documents or links referenced
  highlights?: string[]; // For critical patient details/warning symptoms extracted
  triage?: TriageResult; // Attached triage data if triage occurs
  reportAnalysis?: {
    summary: string;
    metrics: Array<{ name: string; value: string; status: "normal" | "low" | "high" | "critical"; range: string }>;
    guidance: string;
  };
}

export interface HospitalAnalytics {
  totalConsultations: number;
  activeAppointments: number;
  criticalCasesCount: number;
  agentDistribution: Record<MedicalAgentType, number>;
  monthlyAppointmentsData: Array<{ month: string; value: number; urgent: number }>;
  departmentLoads: Array<{ name: string; count: number }>;
}
