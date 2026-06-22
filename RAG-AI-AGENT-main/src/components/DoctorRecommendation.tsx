import React, { useState } from "react";
import { Stethoscope as Sco, User, Star as Str, BadgeCheck as Bc, ChevronRight as Cr, Sparkles as Sp, Filter as Fl } from "lucide-react";
import { Doctor, Department } from "../types";

interface DoctorRecommendationProps {
  doctors: Doctor[];
  currentLanguage: string;
  onBookDoctor: (doctorId: string) => void;
}

export default function DoctorRecommendation({
  doctors,
  currentLanguage,
  onBookDoctor
}: DoctorRecommendationProps) {
  const [age, setAge] = useState<number | "">("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other" | "">("");
  const [symptomText, setSymptomText] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [recs, setRecs] = useState<Doctor[]>([]);
  const [matchedDept, setMatchedDept] = useState<string>("");
  const [isSearching, setIsSearching] = useState(false);

  const departments = ["All", ...Object.values(Department)];

  const handleRecommend = () => {
    if (!symptomText.trim()) return;
    setIsSearching(true);

    setTimeout(() => {
      const text = symptomText.toLowerCase();
      let departmentMatch = Department.GENERAL_MEDICINE;

      if (text.includes("heart") || text.includes("chest") || text.includes("cardio") || text.includes("palpitation")) {
        departmentMatch = Department.CARDIOLOGY;
      } else if (text.includes("skin") || text.includes("acne") || text.includes("spots") || text.includes("rash") || text.includes("itch")) {
        departmentMatch = Department.DERMATOLOGY;
      } else if (text.includes("child") || text.includes("kid") || text.includes("baby") || text.includes("pediatric") || text.includes("vaccin")) {
        departmentMatch = Department.PEDIATRIC;
      } else if (text.includes("joint") || text.includes("knee") || text.includes("bone") || text.includes("fracture") || text.includes("ortho")) {
        departmentMatch = Department.ORTHOPEDICS;
      } else if (text.includes("brain") || text.includes("migraine") || text.includes("nerve") || text.includes("seizure") || text.includes("headache")) {
        departmentMatch = Department.NEUROLOGY;
      }

      setMatchedDept(departmentMatch);
      const matchedDoctors = doctors.filter(doc => doc.department === departmentMatch);
      setRecs(matchedDoctors);
      setIsSearching(false);
    }, 800);
  };

  // Filtered doctors list for manual browsing
  const displayedDoctors = selectedDept === "All" 
    ? doctors 
    : doctors.filter(d => d.department === selectedDept);

  return (
    <div className="space-y-8 max-w-5xl mx-auto" id="doctor-recs-component">
      
      {/* RECOMMENDATION ENGINES */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-100">
            <Sco className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-slate-800 text-lg md:text-xl">Match Specialist Doctor</h2>
            <p className="text-xs text-slate-500">Provide vitals details to identify appropriate clinical practitioners</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5 mb-6">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Patient Age</label>
            <input 
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="e.g. 28"
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Patient Gender</label>
            <select 
              value={gender}
              onChange={(e) => setGender(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-3.5 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-800"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-500 block">Match Triggering</label>
            <button 
              onClick={handleRecommend}
              disabled={isSearching || !symptomText.trim()}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
            >
              <Sp className="h-4 w-4 animate-pulse" /> Find Best Match
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-600 block">Describe Symptoms or Affection Context</label>
          <textarea 
            value={symptomText}
            onChange={(e) => setSymptomText(e.target.value)}
            placeholder="e.g., Red itchy acne rashes on back for three days OR sudden pounding chest thuds"
            className="w-full h-24 bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
          />
        </div>
      </div>

      {/* AI SUGGESTION RESULTS PANEL */}
      {recs.length > 0 && (
        <div className="bg-slate-50 border border-slate-200/70 rounded-3xl p-6 space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sp className="h-5 w-5 text-indigo-600" />
              <span className="font-heading font-bold text-slate-800 text-sm md:text-base">
                AI Match: Recommended Department: <span className="text-indigo-600">{matchedDept}</span>
              </span>
            </div>
            <button 
              onClick={() => { setRecs([]); setSymptomText(""); }}
              className="text-xs text-slate-400 hover:text-slate-600 font-semibold"
            >
              Clear Results
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recs.map((doc) => (
              <div 
                key={doc.id} 
                className="bg-white border border-slate-100 p-5 rounded-2xl flex flex-col justify-between hover:shadow-xs transition-shadow"
              >
                <div className="flex items-start gap-4 mb-4">
                  <img 
                    src={doc.avatarUrl} 
                    alt={doc.name} 
                    className="h-14 w-14 rounded-xl object-cover border border-slate-100 shadow-2xs"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h4 className="font-heading font-semibold text-slate-800 text-sm">{doc.name}</h4>
                    <span className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-full block w-fit mt-1">
                      {doc.department}
                    </span>
                    <span className="text-xs text-slate-400 mt-1 block font-mono">{doc.experienceYears}y exp · ₹{doc.price} session fee</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed mb-4 italic">
                  "{doc.bio}"
                </p>

                <div className="flex flex-wrap gap-1 mb-4">
                  {doc.specialties.map((spec, idx) => (
                    <span key={idx} className="text-[9px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded-lg border border-teal-100 font-semibold">
                      {spec}
                    </span>
                  ))}
                </div>

                <button 
                  onClick={() => onBookDoctor(doc.id)}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  Schedule Appointment <Cr className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMPREHENSIVE BROWSE CLINICIANS */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-heading font-bold text-slate-800 text-sm md:text-base">Explore Clinician Roster</h3>
            <span className="text-xs text-slate-400">View complete staff specialties, language dialects, and slots</span>
          </div>

          {/* Department Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            <Fl className="h-4 w-4 text-slate-400 shrink-0 mr-1" />
            {departments.map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`text-[10px] uppercase font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0 border ${
                  selectedDept === dept 
                    ? "bg-slate-900 border-slate-950 text-white" 
                    : "bg-white border-slate-100 hover:bg-slate-50 text-slate-600"
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayedDoctors.map((doc) => (
            <div 
              key={doc.id} 
              className="bg-white border border-slate-100 hover:border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between hover:shadow-xs transition-all animate-fade-in"
            >
              <div>
                <div className="flex items-start justify-between mb-3.5">
                  <div className="flex gap-3">
                    <img 
                      src={doc.avatarUrl} 
                      alt={doc.name} 
                      className="h-11 w-11 rounded-lg object-cover border border-slate-100"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="font-heading font-bold text-slate-800 text-xs md:text-sm">{doc.name}</h4>
                      <p className="text-[10px] text-teal-600 font-semibold">{doc.department}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-500 font-semibold text-xs bg-amber-50 border border-amber-100 py-0.5 px-2 rounded-lg">
                    <Str className="h-3 w-3 fill-amber-500" />
                    {doc.rating}
                  </div>
                </div>

                <p className="text-xs text-slate-550 leading-relaxed line-clamp-3 mb-4">
                  {doc.bio}
                </p>

                <div className="border-t border-slate-100/60 pt-3.5 mb-4 space-y-2">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Availability:</span>
                    <span className="font-medium text-slate-700 text-right max-w-[70%] truncate" title={doc.availability[0]}>{doc.availability[0]}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Languages:</span>
                    <span className="font-semibold text-slate-600">{doc.languages.join(", ")}</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Session Fee:</span>
                    <span className="font-bold text-slate-800">₹{doc.price}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mt-auto">
                <button 
                  onClick={() => onBookDoctor(doc.id)}
                  className="w-full bg-slate-900 text-white font-semibold py-2.5 rounded-xl text-xs hover:bg-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  Choose Doctor Slot <Cr className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
