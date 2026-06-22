import React, { useState, useEffect } from "react";
import { 
  CalendarDays, UserCheck, Stethoscope, Clock, ShieldCheck, 
  Trash2, XCircle, CheckCircle, FileText, Printer, Sparkles 
} from "lucide-react";
import { Doctor, Appointment, Department } from "../types";

interface AppointmentBookingProps {
  doctors: Doctor[];
  appointments: Appointment[];
  currentLanguage: string;
  onAppointmentCreated: (newApts: Appointment[]) => void;
  preferredDoctorId?: string;
  preferredDepartment?: string;
}

export default function AppointmentBooking({
  doctors,
  appointments,
  currentLanguage,
  onAppointmentCreated,
  preferredDoctorId = "",
  preferredDepartment = ""
}: AppointmentBookingProps) {
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState<number | "">("");
  const [patientGender, setPatientGender] = useState<"Male" | "Female" | "Other">("Male");
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [selectedDocId, setSelectedDocId] = useState(preferredDoctorId);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [symptomSummary, setSymptomSummary] = useState("");
  
  const [bookingLoading, setBookingLoading] = useState(false);
  const [showInvoiceId, setShowInvoiceId] = useState<string | null>(null);

  // Sync incoming preferred overrides
  useEffect(() => {
    if (preferredDoctorId) {
      const doc = doctors.find(d => d.id === preferredDoctorId);
      if (doc) {
        setSelectedDept(doc.department);
        setSelectedDocId(preferredDoctorId);
      }
    } else if (preferredDepartment) {
      setSelectedDept(preferredDepartment);
      const docsInDept = doctors.filter(d => d.department === preferredDepartment);
      if (docsInDept.length > 0) {
        setSelectedDocId(docsInDept[0].id);
      }
    }
  }, [preferredDoctorId, preferredDepartment]);

  const filteredDoctors = selectedDept === "All" 
    ? doctors 
    : doctors.filter(d => d.department === selectedDept);

  const activeDoc = doctors.find(d => d.id === selectedDocId);

  // Standard hospital scheduling hourly slots
  const standardSlots = [
    "09:00 AM - 09:30 AM",
    "09:30 AM - 10:00 AM",
    "10:00 AM - 10:30 AM",
    "10:30 AM - 11:00 AM",
    "11:00 AM - 11:30 AM",
    "11:30 AM - 12:00 PM",
    "02:00 PM - 02:30 PM",
    "02:30 PM - 03:00 PM",
    "03:00 PM - 03:30 PM",
    "03:30 PM - 04:00 PM"
  ];

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName || !selectedDocId || !appointmentDate || !selectedTimeSlot) return;

    setBookingLoading(true);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          patientAge,
          patientGender,
          doctorId: selectedDocId,
          date: appointmentDate,
          timeSlot: selectedTimeSlot,
          symptoms: symptomSummary
        })
      });

      if (response.ok) {
        const data = await response.json();
        onAppointmentCreated(data.appointments);
        // Show summary invoice card for printed booking token
        setShowInvoiceId(data.appointment.id);
        
        // Reset patient inputs
        setPatientName("");
        setPatientAge("");
        setSymptomSummary("");
        setSelectedTimeSlot("");
      }
    } catch (err) {
      console.error("Booking error fallback:", err);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleCancelBooking = async (id: string) => {
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-status",
          id: id,
          status: "Cancelled"
        })
      });
      if (response.ok) {
        const data = await response.json();
        onAppointmentCreated(data.appointments);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeBookingToken = appointments.find(a => a.id === showInvoiceId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 max-w-6xl mx-auto" id="booking-agent-component">
      
      {/* LEFT FORM: Choose slot */}
      <div className="lg:col-span-3 bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-100">
            <CalendarDays className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-slate-800 text-lg md:text-xl">Request In-person Token</h2>
            <p className="text-xs text-slate-500">Fast OPD registration slot and matching specialist assignment</p>
          </div>
        </div>

        <form onSubmit={handleBookSlot} className="space-y-4">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 block">Patient Name</label>
              <input 
                type="text" 
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="FullName"
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 block">Age</label>
                <input 
                  type="number" 
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="Yrs"
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-500 block">Gender</label>
                <select 
                  value={patientGender}
                  onChange={(e: any) => setPatientGender(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 block">Select Department</label>
              <select
                value={selectedDept}
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  const firstDoc = doctors.find(d => e.target.value === "All" || d.department === e.target.value);
                  if (firstDoc) setSelectedDocId(firstDoc.id);
                }}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-3.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850"
              >
                <option value="All">All Departments</option>
                {Object.values(Department).map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 block">Select Practitioner</label>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-3.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850"
                required
              >
                <option value="">Choose Clinical Doctor</option>
                {filteredDoctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
              </select>
            </div>
          </div>

          {activeDoc && (
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-3 text-xs">
              <img 
                src={activeDoc.avatarUrl} 
                alt={activeDoc.name} 
                className="h-10 w-10 rounded-lg object-cover"
                referrerPolicy="no-referrer"
              />
              <div>
                <span className="font-semibold text-slate-800 block">{activeDoc.name}</span>
                <span className="text-slate-400 block mb-1">{activeDoc.bio.substring(0, 70)}...</span>
                <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-full">
                  Fee: ₹{activeDoc.price}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 block">Consultation Date</label>
              <input 
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3.5 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-500 block">Preferred Hourly Slot</label>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto border border-slate-100 rounded-xl p-2 bg-slate-50">
                {standardSlots.map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTimeSlot(slot)}
                    className={`text-[9.5px] font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer transition-all ${
                      selectedTimeSlot === slot 
                        ? "bg-teal-600 text-white border-teal-700 font-bold scale-95 shadow-2xs"
                        : "bg-white hover:bg-slate-100 border-slate-200/60 text-slate-650"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 block">Active Symptoms/Past medical notes</label>
            <textarea 
              value={symptomSummary}
              onChange={(e) => setSymptomSummary(e.target.value)}
              placeholder="e.g. routine checking, severe headaches"
              className="w-full h-16 bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-850 placeholder-slate-400"
            />
          </div>

          <button
            type="submit"
            disabled={bookingLoading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-heading font-semibold py-3.5 rounded-2xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400"
          >
            {bookingLoading ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin" />
                Validating Slot Availability...
              </>
            ) : (
              "Confirm Appointment Token"
            )}
          </button>

        </form>
      </div>

      {/* RIGHT PREVIEW: Invoice Printout / My Active Bookings list */}
      <div className="lg:col-span-2 space-y-6 flex flex-col justify-start">
        
        {/* Token Printout Card */}
        {activeBookingToken ? (
          <div className="bg-white border-2 border-slate-200 shadow-sm rounded-3xl p-5 md:p-6 space-y-4 animate-fade-in relative overflow-hidden border-teal-500 bg-radial from-teal-50/10 to-white">
            <div className="absolute top-0 right-0 p-1.5 bg-teal-500 text-white rounded-bl-xl font-bold uppercase text-[8px] tracking-wide">
              Token Confirmed
            </div>

            <div className="border-b border-dashed border-slate-200 pb-3 text-center">
              <h3 className="font-heading font-bold text-slate-800 text-sm">Apollo Smart Token Summary</h3>
              <p className="text-[10px] text-slate-400 font-mono">ID: {activeBookingToken.id}</p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Patient:</span>
                <span className="font-bold text-slate-800">{activeBookingToken.patientName} ({activeBookingToken.patientAge}y · {activeBookingToken.patientGender})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Practitioner:</span>
                <span className="font-bold text-slate-800">{activeBookingToken.doctorName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Department:</span>
                <span className="font-semibold text-teal-750">{activeBookingToken.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Schedule:</span>
                <span className="font-semibold text-slate-800">{activeBookingToken.date} · {activeBookingToken.timeSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Symptom Base:</span>
                <span className="font-normal text-slate-600 italic limit-clamp max-w-[65%] text-right">{activeBookingToken.symptoms}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold">
                <span className="text-slate-700">TPA Insurance Status:</span>
                <span className="text-emerald-600 uppercase text-xs">Pending TPA counters</span>
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" /> Print Patient Slip
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-150 rounded-3xl p-6 text-center text-slate-400 select-none flex flex-col justify-center items-center py-10">
            <Clock className="h-9 w-9 text-slate-300 mb-2" />
            <span className="text-xs font-semibold text-slate-600 block">Recent Token Preview</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Submit forms on the left to review your printable clinical gatepass token here.</span>
          </div>
        )}

        {/* LIST OF REGISTERED TOKENS */}
        <div className="bg-white border border-slate-100 rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="font-heading font-semibold text-slate-800 text-xs md:text-sm">Active Session Bookings</span>
            <span className="text-[10px] bg-slate-150 text-slate-600 font-bold px-2 py-0.5 rounded-full">{appointments.length} Total</span>
          </div>

          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {appointments.map((apt) => (
              <div 
                key={apt.id} 
                className="bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-xl p-3 flex justify-between items-center text-xs transition-colors"
              >
                <div className="space-y-0.5 truncate max-w-[70%]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-800">{apt.patientName}</span>
                    <span className="text-[10px] text-slate-400">({apt.date})</span>
                  </div>
                  <span className="text-slate-500 block truncate leading-tight">with {apt.doctorName} · {apt.timeSlot}</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`text-[8.5px] font-bold uppercase px-1.5 py-0.2 rounded-md ${
                      apt.status === "Approved" 
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                        : apt.status === "Cancelled" 
                        ? "bg-red-50 text-red-800 border border-red-100" 
                        : "bg-amber-50 text-amber-800 border border-amber-100"
                    }`}>
                      {apt.status}
                    </span>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button 
                    onClick={() => setShowInvoiceId(apt.id)}
                    className="p-1 px-2 border border-slate-200 hover:border-slate-350 rounded-lg text-slate-600 hover:bg-white text-[10px] font-semibold"
                    title="View slip invoice"
                  >
                    View
                  </button>
                  {apt.status !== "Cancelled" && (
                    <button 
                      onClick={() => handleCancelBooking(apt.id)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded-lg"
                      title="Cancel Booking"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
