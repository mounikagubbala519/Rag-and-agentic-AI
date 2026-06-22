import React, { useState, useEffect } from "react";
import { 
  HeartPulse, Bot, Stethoscope, FileText, CalendarDays, 
  Building2, Globe, Sparkles, PhoneCall, AlertCircle, RefreshCw 
} from "lucide-react";

import { Doctor, Appointment, HospitalDocument, HospitalAnalytics } from "./types";
import AgentChat from "./components/AgentChat";
import TriageTool from "./components/TriageTool";
import DoctorRecommendation from "./components/DoctorRecommendation";
import ReportAnalyzer from "./components/ReportAnalyzer";
import AppointmentBooking from "./components/AppointmentBooking";
import HospitalDashboard from "./components/HospitalDashboard";

const WORLD_LANGUAGES = [
  { id: "en", label: "English" },
  { id: "es", label: "Español (Spanish)" },
  { id: "zh", label: "中文 (Chinese / Mandarin)" },
  { id: "hi", label: "हिन्दी (Hindi)" },
  { id: "te", label: "తెలుగు (Telugu)" },
  { id: "ar", label: "العربية (Arabic)" },
  { id: "bn", label: "বাংলা (Bengali)" },
  { id: "pt", label: "Português (Portuguese)" },
  { id: "ru", label: "Русский (Russian)" },
  { id: "fr", label: "Français (French)" },
  { id: "de", label: "Deutsch (German)" },
  { id: "ja", label: "日本語 (Japanese)" },
  { id: "it", label: "Italiano (Italian)" },
  { id: "ko", label: "한국어 (Korean)" },
  { id: "tr", label: "Türkçe (Turkish)" },
  { id: "vi", label: "Tiếng Việt (Vietnamese)" },
  { id: "ta", label: "தமிழ் (Tamil)" },
  { id: "ur", label: "اردو (Urdu)" },
  { id: "mr", label: "मराठी (Marathi)" },
  { id: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { id: "sw", label: "Kiswahili (Swahili)" },
  { id: "custom", label: "✍️ Other Language..." }
];

export default function App() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [documents, setDocuments] = useState<HospitalDocument[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [analytics, setAnalytics] = useState<HospitalAnalytics | null>(null);
  
  const [currentLanguage, setCurrentLanguage] = useState<string>("en");
  const [selectedLanguageOption, setSelectedLanguageOption] = useState<string>("en");
  const [customLanguageName, setCustomLanguageName] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"chat" | "triage" | "recommendation" | "reports" | "booking" | "admin">("chat");
  const [initialLoading, setInitialLoading] = useState(true);

  // Cross-component transition states
  const [preferredDocId, setPreferredDocId] = useState("");
  const [preferredDept, setPreferredDept] = useState("");
  const [passedSymptomText, setPassedSymptomText] = useState("");

  const fetchInitialData = async () => {
    try {
      const response = await fetch("/api/initial-data");
      if (response.ok) {
        const data = await response.json();
        setDoctors(data.doctors);
        setDocuments(data.documents);
        setAppointments(data.appointments);
        setAnalytics(data.analytics);
      }
    } catch (err) {
      console.error("Pathology server fetch error:", err);
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Redirection actions for deep linking pages
  const handleBookingRedirect = (doctorId?: string, department?: string) => {
    if (doctorId) setPreferredDocId(doctorId);
    else setPreferredDocId("");

    if (department) setPreferredDept(department);
    else setPreferredDept("");

    setActiveTab("booking");
  };

  const handleTriageRedirect = (symptoms: string) => {
    setPassedSymptomText(symptoms);
    setActiveTab("triage");
  };

  if (initialLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="h-14 w-14 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 mb-4 animate-spin">
          <HeartPulse className="h-6 w-6" />
        </div>
        <h2 className="font-heading font-bold text-slate-800 text-sm">Apollo Clinical Server Init...</h2>
        <span className="text-xs text-slate-400 mt-1">Booting multi-agent supervisor systems</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col text-slate-800">
      
      {/* GLOBAL HIGH ALERT BAR */}
      <div className="bg-slate-900 border-b border-slate-950 text-white py-2 px-6 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
          <span className="text-[10px] uppercase font-bold tracking-wider text-red-400 bg-red-950 px-1.5 py-0.5 rounded-md border border-red-900/50">ER Hotline</span>
          <span>Trauma ambulance fleet is active limits 15km: dial 1800-444-9111</span>
        </div>
        <div className="flex items-center gap-4 text-[10px] text-slate-400">
          <span>Server time: 10:20 PM</span>
          <span className="text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Gemini 3.5 Operational
          </span>
        </div>
      </div>

      {/* CORE NAVBAR */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-150/60 z-30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* LOGO BRANDING */}
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-teal-600 flex items-center justify-center text-white border border-teal-700 shadow-md shadow-teal-500/10">
              <HeartPulse className="h-5.5 w-5.5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-slate-900 text-base md:text-lg leading-tight flex items-center gap-1.5">
                Apollo SmartCare AI
                <span className="text-[9px] font-semibold bg-teal-50 text-teal-805 border border-teal-155 px-1.5 py-0.2 rounded-md">V2.5</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">Multi-Agent Healthcare Logistics Portal</p>
            </div>
          </div>

          {/* VIEWPORT CONTROLLERS */}
          <nav className="flex items-center bg-slate-100 rounded-2xl border border-slate-200/80 p-1 overflow-x-auto max-w-full">
            {[
              { id: "chat", label: "Care Assistant", icon: Bot },
              { id: "triage", label: "Triage Desk", icon: AlertCircle },
              { id: "recommendation", label: "Match Doctors", icon: Stethoscope },
              { id: "reports", label: "Read Reports", icon: FileText },
              { id: "booking", label: "Book Token", icon: CalendarDays },
              { id: "admin", label: "Administration", icon: Building2 }
            ].map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 text-[10.5px] font-bold px-3 py-2 whitespace-nowrap rounded-xl transition-all cursor-pointer ${
                    active 
                      ? "bg-white text-teal-700 shadow-xs scale-102" 
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* WORLD LOGISTICS GLOBAL LANGUAGE SELECTOR */}
          <div className="flex flex-col sm:flex-row items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-2xl shadow-3xs">
              <Globe className="h-3.5 w-3.5 text-teal-600 mr-2 shrink-0" />
              <label className="text-[10px] font-bold text-slate-500 mr-1.5 uppercase shrink-0">Logistics Language:</label>
              <select
                value={selectedLanguageOption}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedLanguageOption(val);
                  if (val !== "custom") {
                    setCurrentLanguage(val);
                  } else {
                    setCurrentLanguage(customLanguageName || "Spanish");
                  }
                }}
                className="bg-transparent border-0 text-[11px] font-extrabold text-slate-800 focus:outline-none focus:ring-0 max-w-[160px] cursor-pointer"
              >
                {WORLD_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id} className="text-slate-800 bg-white font-semibold">
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
            {selectedLanguageOption === "custom" && (
              <input
                type="text"
                value={customLanguageName}
                placeholder="Type e.g. Italian, Russian"
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomLanguageName(val);
                  setCurrentLanguage(val || "Other Language");
                }}
                className="bg-white border border-slate-205 rounded-2xl px-3 py-1.5 text-[11px] font-bold placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500 w-full sm:w-44 shadow-3xs"
              />
            )}
          </div>

        </div>
      </header>

      {/* VIEWPORT CANVAS STAGE */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8">
        
        {activeTab === "chat" && (
          <AgentChat 
            doctors={doctors}
            documents={documents}
            currentLanguage={currentLanguage}
            isRecordingMode={false}
            onBookingRedirect={handleBookingRedirect}
            onTriageRedirect={handleTriageRedirect}
            appointments={appointments}
            onAppointmentsUpdated={(newApts) => {
              setAppointments(newApts);
              if (analytics) {
                setAnalytics({
                  ...analytics,
                  activeAppointments: newApts.filter(a => a.status === "Approved" || a.status === "Pending").length
                });
              }
            }}
          />
        )}

        {activeTab === "triage" && (
          <TriageTool 
            currentLanguage={currentLanguage}
            onBookingRedirect={(dept) => handleBookingRedirect("", dept)}
            passedSymptoms={passedSymptomText}
          />
        )}

        {activeTab === "recommendation" && (
          <DoctorRecommendation 
            doctors={doctors}
            currentLanguage={currentLanguage}
            onBookDoctor={(docId) => handleBookingRedirect(docId)}
          />
        )}

        {activeTab === "reports" && (
          <ReportAnalyzer 
            currentLanguage={currentLanguage}
            onBookingRedirect={(symptoms) => {
              setPassedSymptomText(symptoms);
              setActiveTab("triage");
            }}
          />
        )}

        {activeTab === "booking" && (
          <AppointmentBooking 
            doctors={doctors}
            appointments={appointments}
            currentLanguage={currentLanguage}
            onAppointmentCreated={(newApts) => {
              setAppointments(newApts);
              if (analytics) {
                setAnalytics({
                  ...analytics,
                  activeAppointments: newApts.filter(a => a.status === "Approved" || a.status === "Pending").length
                });
              }
            }}
            preferredDoctorId={preferredDocId}
            preferredDepartment={preferredDept}
          />
        )}

        {activeTab === "admin" && analytics && (
          <HospitalDashboard 
            doctors={doctors}
            documents={documents}
            appointments={appointments}
            analytics={analytics}
            onDoctorsUpdated={(newDocs) => setDoctors(newDocs)}
            onDocumentsUpdated={(newDocs) => setDocuments(newDocs)}
            onAppointmentsUpdated={(newApts) => {
              setAppointments(newApts);
              setAnalytics({
                ...analytics,
                activeAppointments: newApts.filter(a => a.status === "Approved" || a.status === "Pending").length
              });
            }}
          />
        )}

      </main>

      {/* FOOTER METRICS */}
      <footer className="bg-white border-t border-slate-150 py-4 text-center text-[10px] text-slate-400 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center px-6 gap-2">
          <span>© 2026 Apollo Smart Hospital Care Services. Developed securely in compliance with clinical privacy standards.</span>
          <span className="font-medium text-slate-500">Fast OPD Tokens · Advanced Multi-Agent Routing · RAG Guidelines Indexing</span>
        </div>
      </footer>

    </div>
  );
}
