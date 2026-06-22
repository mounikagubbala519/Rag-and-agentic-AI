import React, { useState } from "react";
import { 
  Building2, PlusCircle, BookOpen, Clock, CheckCircle2, XCircle, 
  Trash2, TrendingUp, Users, Activity, Sliders, CheckSquare, ShieldAlert
} from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Legend, Sector, Cell, PieChart, Pie 
} from "recharts";
import { Doctor, Appointment, HospitalDocument, HospitalAnalytics, Department } from "../types";

interface HospitalDashboardProps {
  doctors: Doctor[];
  documents: HospitalDocument[];
  appointments: Appointment[];
  analytics: HospitalAnalytics;
  onDoctorsUpdated: (newDocs: Doctor[]) => void;
  onDocumentsUpdated: (newDocs: HospitalDocument[]) => void;
  onAppointmentsUpdated: (newApts: Appointment[]) => void;
}

export default function HospitalDashboard({
  doctors,
  documents,
  appointments,
  analytics,
  onDoctorsUpdated,
  onDocumentsUpdated,
  onAppointmentsUpdated
}: HospitalDashboardProps) {
  
  // Doctor form state
  const [docName, setDocName] = useState("");
  const [docDept, setDocDept] = useState<Department>(Department.GENERAL_MEDICINE);
  const [docExp, setDocExp] = useState<number | "">("");
  const [docPrice, setDocPrice] = useState<number | "">("");
  const [docBio, setDocBio] = useState("");
  const [docLanguages, setDocLanguages] = useState("English, Hindi");
  const [docAvailability, setDocAvailability] = useState("Monday to Friday 10:00 AM - 1:00 PM");

  // Document RAG form state
  const [docTitle, setDocTitle] = useState("");
  const [docCategory, setDocCategory] = useState<"Policy" | "FAQ" | "Information">("FAQ");
  const [docContent, setDocContent] = useState("");

  const [savingDoctor, setSavingDoctor] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [activeTab, setActiveTab] = useState<"metrics" | "appointments" | "doctors" | "rag">("metrics");

  // Recharts color palettes
  const COLORS = ["#0d9488", "#4f46e5", "#f59e0b", "#10b981", "#ef4444"];

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName || !docExp || !docPrice) return;

    setSavingDoctor(true);
    try {
      const response = await fetch("/api/save-doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: docName,
          department: docDept,
          experienceYears: Number(docExp),
          price: Number(docPrice),
          bio: docBio || "Affiliated medical expert clinician.",
          languages: docLanguages.split(",").map(s => s.trim()),
          availability: [docAvailability]
        })
      });

      if (response.ok) {
        const data = await response.json();
        onDoctorsUpdated(data.doctors);
        
        // Reset doctor fields
        setDocName("");
        setDocExp("");
        setDocPrice("");
        setDocBio("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingDoctor(false);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle || !docContent) return;

    setSavingDoc(true);
    try {
      const response = await fetch("/api/save-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: docTitle,
          category: docCategory,
          content: docContent
        })
      });

      if (response.ok) {
        const data = await response.json();
        onDocumentsUpdated(data.documents);
        
        // Reset
        setDocTitle("");
        setDocContent("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: "Approved" | "Completed" | "Cancelled") => {
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-status",
          id: id,
          status: status
        })
      });

      if (response.ok) {
        const data = await response.json();
        onAppointmentsUpdated(data.appointments);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Pie chart data formatting
  const pieData = Object.keys(analytics.agentDistribution).map((key) => ({
    name: key,
    value: analytics.agentDistribution[key as keyof typeof analytics.agentDistribution]
  }));

  return (
    <div className="space-y-6 max-w-6xl mx-auto" id="admin-dashboard-layout">
      
      {/* HEADER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 border border-slate-100 rounded-3xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-slate-800 text-lg md:text-xl">Apollo Admin Management</h2>
            <p className="text-xs text-slate-500">View smart summaries, RAG catalogs and approve tokens</p>
          </div>
        </div>

        {/* INNER NAVIGATION */}
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200">
          {[
            { id: "metrics", label: "Analytics Overview", icon: TrendingUp },
            { id: "appointments", label: "Patient Tokens", icon: CheckSquare },
            { id: "doctors", label: "+ Manage Staff", icon: PlusCircle },
            { id: "rag", label: "+ Feed RAG Data", icon: BookOpen }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 text-[10.5px] font-bold px-3 py-2 transition-all cursor-pointer rounded-xl ${
                  active 
                    ? "bg-white text-teal-700 shadow-xs scale-102" 
                    : "text-slate-650 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* METRICS VIEW */}
      {activeTab === "metrics" && (
        <div className="space-y-6 animate-fade-in">
          
          {/* STATS TILES */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center justify-between shadow-2xs">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Clinical Sessions Handled</span>
                <span className="font-heading font-bold text-slate-800 text-2xl">{analytics.totalConsultations}</span>
                <span className="text-[10px] text-emerald-600 font-semibold block">↑ 14% this calendar cycle</span>
              </div>
              <div className="p-3 bg-teal-50 border border-teal-100 text-teal-600 rounded-xl">
                <Users className="h-5 w-5 animate-pulse" />
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center justify-between shadow-2xs">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Active Approved Tokens</span>
                <span className="font-heading font-bold text-slate-800 text-2xl">{analytics.activeAppointments}</span>
                <span className="text-[10px] text-slate-400 block">Pending walk-ins under clearance</span>
              </div>
              <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl">
                <CheckSquare className="h-5 w-5" />
              </div>
            </div>

            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center justify-between shadow-2xs">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Critical Risk Alerts</span>
                <span className="font-heading font-bold text-red-650 text-2xl">{analytics.criticalCasesCount}</span>
                <span className="text-[10px] text-red-500 font-medium block">Emergency paramedic team on stand-by</span>
              </div>
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl">
                <Activity className="h-5 w-5 animate-bounce" />
              </div>
            </div>

          </div>

          {/* RECHARTS CHANNELS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* AI Agent distribution pie */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
              <div>
                <h3 className="font-heading font-bold text-slate-800 text-sm">Supervisor AI Load Distribution</h3>
                <span className="text-[10px] text-slate-400">Total sessions routed to distinct dedicated sub-agents</span>
              </div>

              <div className="h-64 flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: "10px", borderRadius: "10px" }} />
                  </PieChart>
                </ResponsiveContainer>
                
                {/* Visual legend details on side */}
                <div className="absolute right-0 top-1/2 -translate-y-1/2 space-y-1 text-right pr-4">
                  {pieData.map((p, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 justify-end text-[9px] font-bold">
                      <span className="text-slate-500">{p.name}: {p.value}</span>
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Inpatient checkups lines */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
              <div>
                <h3 className="font-heading font-bold text-slate-800 text-sm">Monthly Clinical Intake Summary</h3>
                <span className="text-[10px] text-slate-400">Consolidated analysis of clinic walk-ins versus emergency cases</span>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthlyAppointmentsData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" style={{ fontSize: "9px" }} />
                    <YAxis style={{ fontSize: "9px" }} />
                    <Tooltip contentStyle={{ fontSize: "10px", borderRadius: "10px" }} />
                    <Legend wrapperStyle={{ fontSize: "10px" }} />
                    <Line type="monotone" dataKey="value" name="General Token" stroke="#0d9488" strokeWidth={2.5} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="urgent" name="Severe Cases" stroke="#ef4444" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* Department occupancies bar chart */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
            <div>
              <h3 className="font-heading font-bold text-slate-800 text-sm">Specialty Department Clinical Volume</h3>
              <span className="text-[10px] text-slate-400">Comparing active diagnostic patient allocations</span>
            </div>

            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.departmentLoads}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" style={{ fontSize: "9px" }} />
                  <YAxis style={{ fontSize: "9px" }} />
                  <Tooltip contentStyle={{ fontSize: "10px" }} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {analytics.departmentLoads.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}

      {/* APPOINTMENTS VIEW */}
      {activeTab === "appointments" && (
        <div className="bg-white border border-slate-100 rounded-3xl p-6 space-y-5 animate-fade-in">
          <div>
            <h3 className="font-heading font-bold text-slate-800 text-sm md:text-base">Clear Patient Tokens</h3>
            <span className="text-xs text-slate-400 font-medium">Verify credentials, medical notes, star rating matches and approve gatepass</span>
          </div>

          <div className="border border-slate-150 rounded-2xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-150">
                  <th className="p-3">Patient Account</th>
                  <th className="p-3">Matched Doctor</th>
                  <th className="p-3">Clinical Department</th>
                  <th className="p-3">Time Slot</th>
                  <th className="p-3">Urgency Rating</th>
                  <th className="p-3">Gatepass status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map(apt => (
                  <tr key={apt.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-semibold text-slate-800">{apt.patientName} ({apt.patientAge}y · {apt.patientGender})</td>
                    <td className="p-3 text-slate-650">{apt.doctorName}</td>
                    <td className="p-3 font-medium text-slate-700">{apt.department}</td>
                    <td className="p-3 text-slate-400 font-semibold">{apt.date} · {apt.timeSlot}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-lg border font-bold text-[8px] uppercase ${
                        apt.triageUrgency === "CRITICAL_EMERGENCY" 
                          ? "bg-red-50 text-red-800 border-red-200" 
                          : apt.triageUrgency === "SPECIALIST_CONSULT" 
                          ? "bg-indigo-50 text-indigo-800 border-indigo-200" 
                          : "bg-teal-50 text-teal-800 border-teal-200"
                      }`}>
                        {apt.triageUrgency ? apt.triageUrgency.replace(/_/g, " ") : "BASIC"}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`px-1.5 py-0.5 rounded-md font-bold text-[9px] ${
                        apt.status === "Approved" 
                          ? "bg-emerald-100 text-emerald-800" 
                          : apt.status === "Completed" 
                          ? "bg-blue-100 text-blue-800" 
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-1 whitespace-nowrap">
                      {apt.status === "Pending" && (
                        <button 
                          onClick={() => handleUpdateStatus(apt.id, "Approved")}
                          className="bg-emerald-600 text-white rounded-lg px-2 py-1 hover:bg-emerald-700 font-bold text-[9px]"
                        >
                          Approve Token
                        </button>
                      )}
                      {apt.status === "Approved" && (
                        <button 
                          onClick={() => handleUpdateStatus(apt.id, "Completed")}
                          className="bg-purple-600 text-white rounded-lg px-2 py-1 hover:bg-purple-700 font-bold text-[9px]"
                        >
                          Mark Done
                        </button>
                      )}
                      {apt.status !== "Cancelled" && (
                        <button 
                          onClick={() => handleUpdateStatus(apt.id, "Cancelled")}
                          className="border border-red-200 hover:bg-red-50 text-red-700 rounded-lg p-1 text-[9px]"
                          title="Reject Reservation"
                        >
                          Reject
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD DOCTORS FORM */}
      {activeTab === "doctors" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Add Staff form */}
          <div className="lg:col-span-1 bg-white border border-slate-100 rounded-3xl p-6 space-y-4 h-fit">
            <h3 className="font-heading font-semibold text-slate-800 text-sm">Add New Specialist Staff</h3>
            
            <form onSubmit={handleAddDoctor} className="space-y-3 text-xs">
              
              <div className="space-y-1">
                <span className="font-bold text-slate-400">Doctor Name</span>
                <input 
                  type="text" 
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="e.g. Dr. Anand Gowda"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                  required
                />
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Department Specialty</span>
                <select 
                  value={docDept}
                  onChange={(e) => setDocDept(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                >
                  {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="font-bold text-slate-400">Exp (Years)</span>
                  <input 
                    type="number" 
                    value={docExp}
                    onChange={(e) => setDocExp(Number(e.target.value))}
                    placeholder="e.g. 10"
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <span className="font-bold text-slate-400">Fee (INR)</span>
                  <input 
                    type="number" 
                    value={docPrice}
                    onChange={(e) => setDocPrice(Number(e.target.value))}
                    placeholder="e.g. 500"
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Session Hours</span>
                <input 
                  type="text" 
                  value={docAvailability}
                  onChange={(e) => setDocAvailability(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                />
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Dialects Spoken</span>
                <input 
                  type="text" 
                  value={docLanguages}
                  onChange={(e) => setDocLanguages(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                />
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Professional Bio</span>
                <textarea 
                  value={docBio}
                  onChange={(e) => setDocBio(e.target.value)}
                  placeholder="Focus areas, past surgery accolades..."
                  className="w-full h-16 bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                />
              </div>

              <button
                type="submit"
                disabled={savingDoctor}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-2.5 rounded-xl font-bold transition-all cursor-pointer"
              >
                {savingDoctor ? "Enrolling Practitioner..." : "Enlist Doctor on System"}
              </button>

            </form>
          </div>

          {/* List Staff */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
            <h3 className="font-heading font-semibold text-slate-800 text-sm">Active Enrolled Pathologists</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map(doc => (
                <div key={doc.id} className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100 p-4 rounded-2xl flex gap-3 text-xs">
                  <img 
                    src={doc.avatarUrl} 
                    alt={doc.name} 
                    className="h-10 w-10 rounded-lg object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <span className="font-bold text-slate-800 block text-xs">{doc.name}</span>
                    <span className="text-[10px] text-teal-700 bg-teal-50 border border-teal-100 px-1.5 py-0.2 rounded-md font-semibold">{doc.department}</span>
                    <span className="text-slate-400 block mt-1 leading-normal italic">"{doc.bio}"</span>
                    <span className="text-[10px] text-slate-450 block mt-1.5 font-mono">Dialect: {doc.languages.join(", ")} · Fee: ₹{doc.price}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TRAINING KNOWLEDGE INGESTION RAG FORM */}
      {activeTab === "rag" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          
          {/* Feed RAG Form */}
          <div className="lg:col-span-1 bg-white border border-slate-100 rounded-3xl p-6 space-y-4 h-fit">
            <h3 className="font-heading font-semibold text-slate-800 text-sm">Add Training Manual Text</h3>
            
            <form onSubmit={handleAddDocument} className="space-y-3 text-xs">
              
              <div className="space-y-1">
                <span className="font-bold text-slate-400">Document Title</span>
                <input 
                  type="text" 
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="e.g. Critical Trauma Ambulance protocol"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                  required
                />
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Category Tag</span>
                <select 
                  value={docCategory}
                  onChange={(e: any) => setDocCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-2.5"
                >
                  <option value="FAQ">FAQ</option>
                  <option value="Policy">Policy</option>
                  <option value="Information">Information</option>
                </select>
              </div>

              <div className="space-y-1">
                <span className="font-bold text-slate-400">Clinical Guidelines Content</span>
                <textarea 
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  placeholder="Provide parameters, visitor numbers restrictions, fasting hours limits..."
                  className="w-full h-32 bg-slate-50 border border-slate-100 rounded-xl p-2.5 text-xs focus:ring-1 focus:ring-teal-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={savingDoc}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-2.5 rounded-xl font-bold transition-all cursor-pointer"
              >
                {savingDoc ? "Ingesting data..." : "Add to RAG Search index"}
              </button>

            </form>
          </div>

          {/* List documents ingested */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 space-y-4">
            <h3 className="font-heading font-semibold text-slate-800 text-sm">Ingested RAG Knowledge Indices</h3>
            
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {documents.map(doc => (
                <div key={doc.id} className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-1.5 text-xs transition-colors">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 text-xs">{doc.title}</span>
                    <span className="text-[9px] bg-slate-150 text-slate-650 px-2 py-0.5 rounded-full font-bold">{doc.category}</span>
                  </div>
                  <p className="text-slate-550 leading-relaxed font-sans">{doc.content}</p>
                  <div className="text-[10px] text-slate-400 border-t border-slate-100/60 pt-2 text-right">
                    Last update timestamp: {doc.updatedAt}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
