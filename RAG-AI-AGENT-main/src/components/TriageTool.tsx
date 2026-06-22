import React, { useState } from "react";
import { 
  AlertTriangle, Stethoscope, HeartPulse, ShieldAlert, CheckCircle, 
  ChevronRight, Phone, Clock, FileWarning, ArrowRight 
} from "lucide-react";
import { TriageUrgency, TriageResult, Department } from "../types";

interface TriageToolProps {
  currentLanguage: string;
  onBookingRedirect: (department?: string) => void;
  passedSymptoms?: string;
}

export default function TriageTool({
  currentLanguage,
  onBookingRedirect,
  passedSymptoms = ""
}: TriageToolProps) {
  const [symptomInput, setSymptomInput] = useState(passedSymptoms);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);

  const getSymptomPresets = () => {
    if (currentLanguage === "te") {
      return [
        { label: "తీవ్రమైన ఛాతీ నొప్పి మరియు చెమటలు", text: "నాకు ఛాతీ గట్టిగా పట్టినట్లు ఉండి, ఎడమ చేతికి వ్యాపిస్తోంది. విపరీతంగా చెమటలు పడుతున్నాయి." },
        { label: "తీవ్ర జ్వరం మరియు జలుబు", text: "పిల్లాడికి మూడు రోజుల నుండి 102 డిగ్రీల జ్వరం ఉంది. దగ్గు మరియు బలహీనత ఉన్నాయి." },
        { label: "చర్మంపై ఎర్రటి దద్దుర్లు మరియు దురద", text: "నా ముఖం, చేతులపై ఎరుపు రంగు దద్దుర్లు వచ్చాయి, విపరీతమైన దురద ఉంది." }
      ];
    } else if (currentLanguage === "hi") {
      return [
        { label: "छाती में जकड़न और सांस फूलना", text: "मेरी छाती में भारी दबाव महसूस हो रहा है और सांस लेने में कठिनाई हो रही है।" },
        { label: "जोड़ों में असहनीय दर्द", text: "दाहिने घुटने में गंभीर सूजन है, जिसके कारण चलने में अत्यधिक दर्द महसूस होता है।" },
        { label: "अचानक सिरदर्द और चक्कर", text: "अचानक से बहुत तेज़ सिरदर्द और चक्कर आया है, साथ ही आंखों के सामने अंधेरा छा गया।" }
      ];
    } else {
      return [
        { label: "🚨 Squeezing Chest Pain + Sweat", text: "Squeezing severe central chest pain radiating down the left arm, accompanied by intense cold sweats." },
        { label: "🌡️ Child with Persistent Fever", text: "6-year-old child with persistent high fever of 103F for 3 days, lethargic with continuous hacking cough." },
        { label: "🌾 Chronic Skin Flare-up", text: "Severe itching dry patches with red scales spreading across my arms and abdomen, flaring up since yesterday." }
      ];
    }
  };

  const handleEvaluate = async () => {
    if (!symptomInput.trim()) return;
    setIsEvaluating(true);

    try {
      // Direct call to Gemini Routing system to get advanced triage reasoning
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `Perform a strict clinical triage assessment for these symptoms: "${symptomInput}". Evaluate priority, department, safety instructions. Output must be processed.`,
          language: currentLanguage
        })
      });

      if (response.ok) {
        const body = await response.json();
        if (body.triage) {
          setResult(body.triage);
        } else {
          // Rule backoff
          simulateTriage(symptomInput);
        }
      } else {
        simulateTriage(symptomInput);
      }
    } catch (err) {
      simulateTriage(symptomInput);
    } finally {
      setIsEvaluating(false);
    }
  };

  // Resilient rule-based triage simulator
  const simulateTriage = (input: string) => {
    const text = input.toLowerCase();
    let urgency: TriageUrgency = "OPD_COULD_WAIT";
    let dept: any = "General Medicine";
    let explain = "";
    let homeCare: string[] = [];
    let redFlags: string[] = [];

    if (text.includes("chest") || text.includes("heart") || text.includes("breath") || text.includes("paralysis") || text.includes(" unconscious") || text.includes("bleeding")) {
      urgency = "CRITICAL_EMERGENCY";
      dept = "EMERGENCY_DEPT";
      explain = currentLanguage === "te"
        ? "మీ లక్షణాలు అత్యంత తీవ్రమైన గుండె సంబంధిత లేదా శ్వాస వ్యవస్థ అత్యవసర పరిస్థితిని సూచిస్తున్నాయి. గంట ఆలస్యం కూడా ప్రాణాపాయం కలిగిస్తుంది."
        : currentLanguage === "hi"
        ? "आपके लक्षण गंभीर हृदय विफलता या श्वसन अवरोध का संकेत हैं। इसमें तत्काल चिकित्सकीय हस्तक्षेप परम आवश्यक है।"
        : "Symptom logs express acute cardiovascular/respiratory threats. Immediate critical physical monitoring is mandated to avert vital system failures.";
      
      homeCare = [
        currentLanguage === "te" ? "రోగిని విశ్రాంతిగా పడుకోబెట్టండి." : "मरीज को तुरंत आरामदायक लेटने की स्थिति प्रदान करें।",
        currentLanguage === "te" ? "బిగుతుగా ఉన్న దుస్తులను సడలించండి." : "तंग कपड़ों को ढीला करें और खिड़कियाँ खुली रखें।",
        "Do not offer active self-medication foods."
      ];

      redFlags = ["Radiating pain down left jaw/arm", "Bluish discoloration on lips", "Loss of speech clarity"];
    } else if (text.includes("fever") || text.includes("cough") || text.includes("child") || text.includes("baby")) {
      urgency = "SPECIALIST_CONSULT";
      dept = Department.PEDIATRIC;
      explain = "Persistent temperature parameters and seasonal infection symptoms indicate an active pediatric clinical evaluation is required.";
      homeCare = ["Maintain dynamic fluid intake (ORS, coconut water).", "Sponge body with lukewarm water if temperature crosses 101F."];
      redFlags = ["Child refusing all liquids", "Severe respiratory grunting sounds", "Lethargy sleepiness"];
    } else if (text.includes("skin") || text.includes("itch") || text.includes("rash") || text.includes("spots")) {
      urgency = "OPD_COULD_WAIT";
      dept = Department.DERMATOLOGY;
      explain = "Dermatological symptom flare-ups corresponding to dermatitis or acute allergen outbreaks. Requires regular OPD dermatology consult.";
      homeCare = ["Avoid hot water showers or harsh chemical soaps.", "Apply cold compresses to soothe localized pruritus pruritus."];
      redFlags = ["Rash accompanied by high fever", "Blisters spreading to oral cavity", "Rapid swelling on face/lips"];
    } else {
      urgency = "ROUTINE_PREVENTION";
      dept = Department.GENERAL_MEDICINE;
      explain = "Mild/general discomfort indicators fitting routine clinical review and monitoring.";
      homeCare = ["Hydrate and take sufficient physical rest.", "Monitor blood pressure and blood parameters regularly."];
      redFlags = ["Symptoms worsening steadily", "Development of sudden sharp pain in body lobes"];
    }

    setResult({
      urgency: urgency,
      primaryDepartment: dept,
      explanation: explain,
      homeCareAdvice: homeCare,
      warningSymptoms: redFlags
    });
  };

  const getUrgencyBadge = (urgency: TriageUrgency) => {
    switch (urgency) {
      case "CRITICAL_EMERGENCY":
        return {
          label: "Critical Emergency - Level 1 🚨",
          bg: "bg-red-50 border-red-200 text-red-700",
          desc: "Escalate to Trauma ER immediately"
        };
      case "SPECIALIST_CONSULT":
        return {
          label: "Specialist Consultation Standard 🩺",
          bg: "bg-indigo-50 border-indigo-200 text-indigo-700",
          desc: "Recommended consult path in 24 hours"
        };
      case "OPD_COULD_WAIT":
        return {
          label: "OPD Walk-in OPD Review 🏥",
          bg: "bg-amber-50 border-amber-200 text-amber-700",
          desc: "Schedule regular outpatient consult"
        };
      default:
        return {
          label: "Routine Preventive Wellness 🌱",
          bg: "bg-teal-50 border-teal-200 text-teal-700",
          desc: "Standard prevention consultation helpful"
        };
    }
  };

  const badgeProps = result ? getUrgencyBadge(result.urgency) : null;

  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs max-w-4xl mx-auto" id="triage-tool-component">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-100">
          <HeartPulse className="h-6 w-6" />
        </div>
        <div>
          <h2 className="font-heading font-bold text-slate-800 text-lg md:text-xl">AI Triage Symptom Evaluator</h2>
          <p className="text-xs text-slate-500">Fast diagnostic risk screening to determine clinical priority pathways</p>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed mb-6">
        Before you meet your clinical consultant, clarify symptom urgency. Type symptoms fully. The system analyzes severity indicators, red flags, and directs you to OPD, Specialists, or the emergency trauma room.
      </p>

      {/* SYMPTOM PRESETS */}
      <div className="space-y-2 mb-6">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">Symptom Sample Scenarios:</span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {getSymptomPresets().map((preset, idx) => (
            <button
              key={idx}
              onClick={() => setSymptomInput(preset.text)}
              className="text-left text-xs bg-slate-50 hover:bg-teal-50 hover:text-teal-900 border border-slate-100 rounded-2xl p-3.5 transition-all font-medium cursor-pointer"
            >
              <span className="text-teal-700 block font-bold mb-1">{preset.label}</span>
              <span className="text-slate-500 line-clamp-2 leading-snug">{preset.text}</span>
            </button>
          ))}
        </div>
      </div>

      {/* INPUT */}
      <div className="space-y-3 mb-6">
        <textarea
          value={symptomInput}
          onChange={(e) => setSymptomInput(e.target.value)}
          placeholder="Describe physical sensations, fever level, pain intensity, duration..."
          className="w-full h-32 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-sans focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
        />

        <button
          onClick={handleEvaluate}
          disabled={isEvaluating || !symptomInput.trim()}
          className="w-full bg-teal-600 hover:bg-teal-700 text-white font-heading font-semibold py-3.5 rounded-2xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
        >
          {isEvaluating ? (
            <>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
              </span>
              Analyzing Critical Pathogens Indicators...
            </>
          ) : (
            <>
              Evaluate Triage Priority <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* TRIAGE RESULT SHOWCASE */}
      {result && badgeProps && (
        <div className="border border-slate-100 bg-slate-50/50 rounded-2xl p-5 md:p-6 space-y-5 animate-fade-in">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">AI Assessment Tag</span>
              <div className={`px-3 py-1.5 rounded-xl border font-bold text-xs ${badgeProps.bg} w-fit`}>
                {badgeProps.label}
              </div>
            </div>

            <div className="text-left md:text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Recommended Gateway</span>
              <span className="text-sm font-bold text-slate-800">{result.primaryDepartment}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Pathology Reasoning</h4>
            <p className="text-sm text-slate-600 leading-relaxed bg-white p-4 rounded-xl border border-slate-100">
              {result.explanation}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-4.5">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase mb-3">
                <CheckCircle className="h-4 w-4" />
                Symptom Care Directives
              </div>
              <ul className="space-y-2">
                {result.homeCareAdvice.map((care, idx) => (
                  <li key={idx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    {care}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-red-50/40 border border-red-100 rounded-2xl p-4.5">
              <div className="flex items-center gap-2 text-red-800 font-bold text-xs uppercase mb-3">
                <ShieldAlert className="h-4 w-4 animate-bounce" />
                Critical Warning Markers
              </div>
              <ul className="space-y-2">
                {result.warningSymptoms.map((flag, idx) => (
                  <li key={idx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                    {flag}
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {result.urgency === "CRITICAL_EMERGENCY" ? (
            <div className="bg-red-600 rounded-2xl p-4 text-white flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold block">Hospital Trauma Fleet Active</span>
                <span className="text-xs text-red-100">Cardiac life-support ambulances deployed globally on trauma lines.</span>
              </div>
              <a 
                href="tel:1800-444-9111"
                className="bg-white text-red-700 hover:bg-slate-100 font-heading font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Phone className="h-4 w-4" /> Call 1800-444-9111
              </a>
            </div>
          ) : (
            <div className="bg-teal-600 rounded-2xl p-4 text-white flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-sm font-bold block">Secure Immediate Specialist Slot</span>
                <span className="text-xs text-teal-100">Outpatient fast registration counters will confirm your Token within seconds.</span>
              </div>
              <button
                onClick={() => onBookingRedirect(result.primaryDepartment)}
                className="bg-white text-teal-800 hover:bg-slate-100 font-heading font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                Navigate to Booking <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
