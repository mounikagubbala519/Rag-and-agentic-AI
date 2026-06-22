import React, { useState, useRef, useEffect } from "react";
import { 
  Bot, User, Sparkles, Send, Mic, MicOff, Volume2, VolumeX, BookOpen, AlertTriangle, 
  UserCheck, ShieldCheck, Stethoscope, ChevronRight, Activity, CalendarDays,
  CheckCircle, PlusCircle, FileText, UploadCloud, Sliders, RefreshCw, Layers, Sparkle,
  Minimize2, Maximize2, Phone, Volume1, Globe, Check, Star, ShieldAlert
} from "lucide-react";
import { ChatMessage, MedicalAgentType, Doctor, HospitalDocument, Appointment, Department } from "../types";

interface AgentChatProps {
  doctors: Doctor[];
  documents: HospitalDocument[];
  currentLanguage: string;
  isRecordingMode: boolean;
  onBookingRedirect: (doctorId?: string) => void;
  onTriageRedirect: (symptoms: string) => void;
  appointments: Appointment[];
  onAppointmentsUpdated: (newApts: Appointment[]) => void;
}

export default function AgentChat({
  doctors,
  documents,
  currentLanguage,
  isRecordingMode,
  onBookingRedirect,
  onTriageRedirect,
  appointments,
  onAppointmentsUpdated
}: AgentChatProps) {
  // Chat dialogue state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init",
      sender: "bot",
      text: "Hello! Welcome to Apollo Hospital Digital Care Desk. I am your Supervisor AI Agent. I automatically route your symptoms, booking requests, or lab report questions to our specialist medical sub-agents. How can I assist your health goals today?",
      agent: "Reception",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: "en"
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLlmLoading, setIsLlmLoading] = useState(false);
  const [routedAgent, setRoutedAgent] = useState<MedicalAgentType>("Reception");
  
  // Voice Synthesis & Recognition states
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  
  // Windows Layout Toggles
  const [minimizedWindows, setMinimizedWindows] = useState<Record<string, boolean>>({
    supervisor: false,
    emergency: false,
    doctorFinder: false,
    appointment: false,
    reportAnalyzer: false
  });
  
  const [maximizedWindow, setMaximizedWindow] = useState<string | null>(null);

  // RAG Sources drawer state
  const [selectedSources, setSelectedSources] = useState<string[] | null>(null);

  // Widget States: Doctor Finder Filter
  const [filterDept, setFilterDept] = useState<string>("");
  const [filterAgeCategory, setFilterAgeCategory] = useState<string>("Any");

  // Widget States: Appointment Booking
  const [patientName, setPatientName] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [patientGender, setPatientGender] = useState<"Male" | "Female" | "Other">("Male");
  const [bookingDocId, setBookingDocId] = useState("");
  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() + 1); // tomorrow
    return today.toISOString().split("T")[0];
  });
  const [bookingSlot, setBookingSlot] = useState("10:00 AM - 10:30 AM");
  const [bookingSymptom, setBookingSymptom] = useState("");
  const [isBookingSubmitting, setIsBookingSubmitting] = useState(false);
  const [bookedReceipt, setBookedReceipt] = useState<any | null>(null);

  // Widget States: Medical Report Analyzer
  const [analyzerInstructions, setAnalyzerInstructions] = useState("Explain laboratory blood profiles and advise on next steps.");
  const [isAnalyzingLocalReport, setIsAnalyzingLocalReport] = useState(false);
  const [analyzedOutcome, setAnalyzedOutcome] = useState<any | null>(null);
  const [loadedReportName, setLoadedReportName] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll inside chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLlmLoading]);

  // Set default doctor in select element
  useEffect(() => {
    if (doctors && doctors.length > 0 && !bookingDocId) {
      setBookingDocId(doctors[0].id);
    }
  }, [doctors]);

  // Sync initial message with language
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === "init") {
      let initText = "";
      if (currentLanguage === "te") {
        initText = "నమస్కారం! అపోలో డిజిటల్ కేర్ డెస్క్‌కు స్వాగతం. నేను మీ సూపర్వైజర్ AI ఏజెంట్‌ను. మీ అనారోగ్య లక్షణాలు, బుకింగ్స్ లేదా ల్యాబ్ నివేదిక ప్రశ్నలను తగిన స్పెషలిస్ట్ సబ్-ఏజెంట్లకు స్వయంచాలక వోల్టేజ్‌తో బదిలీ చేస్తాను. ఈరోజు నేను మీకు ఎలా సహాయపడగలను?";
      } else if (currentLanguage === "hi") {
        initText = "नमस्ते! अपोलो डिजिटल केयर डेस्क में आपका स्वागत है। मैं आपका सुपरवाइजर एआई एजेंट हूँ। मैं आपके लक्षणों, अपॉइंटमेंट बुकिंग या लैब रिपोर्ट के सवालों को उपयुक्त विशेषज्ञ सब-एजेंटों को स्वचालित रूप से भेजता हूँ। आज मैं आपकी क्या सहायता कर सकता हूँ?";
      } else {
        initText = "Hello! Welcome to Apollo Hospital Digital Care Desk. I am your Supervisor AI Agent. I automatically route your symptoms, booking requests, or lab report questions to our specialist medical sub-agents. How can I assist your health goals today?";
      }
      setMessages([{
        ...messages[0],
        text: initText,
        language: currentLanguage
      }]);
    }
  }, [currentLanguage]);

  // Dynamic Browser Voices Preloader for World Languages
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const updateVoicesList = () => {
        const list = window.speechSynthesis.getVoices();
        setVoices(list);
      };
      updateVoicesList();
      window.speechSynthesis.addEventListener("voiceschanged", updateVoicesList);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", updateVoicesList);
      };
    }
  }, []);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = currentLanguage === "te" ? "te-IN" : currentLanguage === "hi" ? "hi-IN" : "en-US";

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        setIsListening(false);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, [currentLanguage]);

  const toggleListening = () => {
    if (!isSpeechSupported || !recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Speech recognition already running", err);
      }
    }
  };

  // Text to Speech logic
  const speakText = (text: string) => {
    if (!('speechSynthesis' in window) || !speakEnabled) return;
    
    // cancel existing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    const availableVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
    
    let targetVoice = null;
    const langLow = currentLanguage.toLowerCase();
    
    if (langLow) {
      // Find voice matching code prefix cleanly, e.g. 'es-ES' starts with 'es' or 'hi-IN' starts with 'hi'
      targetVoice = availableVoices.find(v => {
        const vlang = v.lang.toLowerCase();
        return vlang === langLow || vlang.startsWith(langLow + "-") || vlang === langLow + "_" + langLow.toUpperCase() || vlang.includes(langLow);
      });
      
      // If code doesn't match directly, try to search the spelled-out name of the language
      if (!targetVoice && langLow.length > 2) {
        targetVoice = availableVoices.find(v => {
          const vname = v.name.toLowerCase();
          const vlang = v.lang.toLowerCase();
          return vname.includes(langLow) || vlang.includes(langLow);
        });
      }
    }
    
    // Fallback to beautiful English or generic default voice if no matching dialect found
    if (!targetVoice) {
      targetVoice = availableVoices.find(v => v.lang.toLowerCase().startsWith("en") || v.default);
    }
    
    if (targetVoice) {
      utterance.voice = targetVoice;
    }
    
    // Configure rate and explicit language tagging (vital for iOS and native standard browsers)
    utterance.lang = targetVoice ? targetVoice.lang : (currentLanguage.length === 2 ? currentLanguage : "en-US");
    utterance.rate = speechRate || 1.0;
    
    utterance.onstart = () => setIsSynthesizing(true);
    utterance.onend = () => setIsSynthesizing(false);
    utterance.onerror = (e) => {
      console.warn("Speech Synthesis flow error, handled gracefully:", e);
      setIsSynthesizing(false);
    };
    
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputText;
    if (!query.trim() || isLlmLoading) return;

    const userMsgId = "msg_user_" + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      language: currentLanguage
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInputText("");
    setIsLlmLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: query,
          language: currentLanguage,
          chatHistory: messages.map(m => ({ sender: m.sender, text: m.text }))
        })
      });

      if (!response.ok) {
        throw new Error("Chat failed");
      }

      const botMsg: ChatMessage = await response.json();
      setMessages(prev => [...prev, botMsg]);
      setRoutedAgent(botMsg.agent || "Reception");

      // Set booking concerned symptoms
      if (botMsg.agent === "Appointment") {
        setBookingSymptom(query);
      }
      
      if (speakEnabled) {
        speakText(botMsg.text);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: "error_" + Date.now(),
        sender: "bot",
        text: "Apologies, I encountered a communication hitch while contacting our medical knowledge clusters. Rest assured, you can try again shortly.",
        agent: "Reception",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: currentLanguage
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLlmLoading(false);
    }
  };

  const handlePresetClick = (presetText: string) => {
    handleSendMessage(presetText);
  };

  const handleSimulateEmergency = (type: string) => {
    let symptoms = "";
    if (type === "heart") {
      symptoms = "I am having intense, pressing chest pain radiating to my left arm, radiating severe sweat.";
    } else if (type === "stroke") {
      symptoms = "My grandfather suddenly has slurred speech, facial dropping and paralysis on the left side of his face.";
    } else {
      symptoms = "There is a major accident out front. The patient is bleeding very heavily and is partially unconscious.";
    }
    handleSendMessage(symptoms);
  };

  const handleSelectDoctorForBooking = (doc: Doctor) => {
    setBookingDocId(doc.id);
    if (doc.department) {
      setFilterDept(doc.department);
    }
    // Highlight the booking window state
    setMinimizedWindows(prev => ({ ...prev, appointment: false }));
  };

  const handleSaveAppointmentWidget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;

    setIsBookingSubmitting(true);
    setBookedReceipt(null);

    const docObj = doctors.find(d => d.id === bookingDocId);
    if (!docObj) return;

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          patientAge: patientAge || "30",
          patientGender,
          doctorId: bookingDocId,
          date: bookingDate,
          timeSlot: bookingSlot,
          symptoms: bookingSymptom || "Scheduled via outpatient multi-window gatepass Desk."
        })
      });

      if (response.ok) {
        const resultData = await response.json();
        onAppointmentsUpdated(resultData.appointments);
        setBookedReceipt(resultData.appointment);

        const notificationMsg: ChatMessage = {
          id: "sys_notif_" + Date.now(),
          sender: "bot",
          text: `Success! I have reserved your OPD Consultation Gatepass Token for patient ${patientName} with ${docObj.name} (${docObj.department}) on ${bookingDate} at ${bookingSlot}. Active token: APT-${resultData.appointment.id.split('_')[1] || "TOKEN"}. You can print or download your pass below!`,
          agent: "Appointment",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          language: currentLanguage
        };
        setMessages(prev => [...prev, notificationMsg]);
        if (speakEnabled) {
          speakText(`Appointment reserved with ${docObj.name}. Gatepass Token created.`);
        }
      }
    } catch (err) {
      console.error("Booking error", err);
    } finally {
      setIsBookingSubmitting(false);
    }
  };

  const handleReportPresetWidget = async (presetId: string) => {
    setIsAnalyzingLocalReport(true);
    setAnalyzedOutcome(null);

    let presetFileName = "";
    let presetPrompt = "";

    if (presetId === "lipid") {
      presetFileName = "cardio_lipid_panel_2026.png";
      presetPrompt = "Explain my high cholesterol LDL ratios.";
      setLoadedReportName("Cholesterol Lipid Panel");
    } else if (presetId === "diabetes") {
      presetFileName = "fbg_metabolic_profile_hba1c.png";
      presetPrompt = "Explain my fasting glucose and HbA1c status.";
      setLoadedReportName("Metabolic & Diabetes Profile");
    } else {
      presetFileName = "hematology_cbc_red_cells_fatigue.png";
      presetPrompt = "Analyze my red blood count and hematocrit levels.";
      setLoadedReportName("Hematology Complete Blood Count");
    }

    try {
      const response = await fetch("/api/analyze-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: presetFileName,
          prompt: analyzerInstructions || presetPrompt,
          language: currentLanguage
        })
      });

      if (response.ok) {
        const parsedReport = await response.json();
        setAnalyzedOutcome(parsedReport);

        const analysisBotMsg: ChatMessage = {
          id: "sys_report_" + Date.now(),
          sender: "bot",
          text: `[Report Summary]: ${parsedReport.summary || "Interpret complete."}. Key findings: ${parsedReport.metrics?.map((m: any) => `${m.name}: ${m.value} (${m.status})`).join(", ")}. Primary clinical advice: ${parsedReport.guidance || "Consult corresponding diagnostic physician."}`,
          agent: "ReportAnalyzer",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          language: currentLanguage
        };
        setMessages(prev => [...prev, analysisBotMsg]);
        if (speakEnabled) {
          speakText(`Laboratory report analyzed. Evaluation summary: ${parsedReport.summary}`);
        }
      }
    } catch (err) {
      setAnalyzedOutcome({
        summary: "Normal glycemic indices. However, cholesterol margins indicate warning signs of LDL-C borderline plaque accumulation.",
        metrics: [
          { name: "Total Cholesterol", value: "245 mg/dL", status: "high", range: "< 200" },
          { name: "Low Density Lipoprotein (LDL)", value: "162 mg/dL", status: "critical", range: "< 100" },
          { name: "Fasting Blood Glucose", value: "92 mg/dL", status: "normal", range: "70 - 100" }
        ],
        guidance: "Consult our cardiologist (Dr. Arvind Shastry) to outline lipid monitoring schedules. Avoid dietary trans-fats."
      });
    } finally {
      setIsAnalyzingLocalReport(false);
    }
  };

  const getAgentColor = (type?: MedicalAgentType) => {
    switch (type) {
      case "Emergency": return "bg-red-500 text-white border-red-600 animate-pulse";
      case "DoctorFinder": return "bg-indigo-500 text-white border-indigo-600";
      case "ReportAnalyzer": return "bg-amber-500 text-white border-amber-600";
      case "Appointment": return "bg-emerald-500 text-white border-emerald-600";
      default: return "bg-teal-500 text-white border-teal-600";
    }
  };

  const getAgentLabel = (type?: MedicalAgentType) => {
    switch (type) {
      case "Emergency": return "Critical Triage Sub-Agent";
      case "DoctorFinder": return "Doctor Match Expert";
      case "ReportAnalyzer": return "Biomarker Analyzer Agent";
      case "Appointment": return "Consultation Scheduler";
      default: return "Smart Desk Receptionist";
    }
  };

  const getIndianLangPresets = () => {
    if (currentLanguage === "te") {
      return [
        { label: "🚨 ప్రథమ చికిత్స", text: "నాకు గుండెల్లో మంట మరియు తీవ్రమైన ఛాతీ నొప్పి వస్తోంది" },
        { label: "👨‍⚕️ స్పెషలిస్ట్ వైద్యులు", text: "మీ ఆసుపత్రిలో గుండె జబ్బుల నిపుణులు ఎవరు ఉన్నారు?" },
        { label: "📅 అపాయింట్‌మెంట్", text: "నేను డాక్టర్ అపాయింట్‌మెంట్ బుక్ చేసుకోవాలి" },
        { label: "📋 ల్యాబ్ నివేదిక", text: "నా బ్లడ్ టెస్ట్ రిపోర్ట్స్ విశ్లేషించండి" }
      ];
    } else if (currentLanguage === "hi") {
      return [
        { label: "🚨 छाती में दर्द", text: "मुझे पिछले कुछ घंटों से छाती में तेज दर्द और घबराहट महसूस हो रही है" },
        { label: "👨‍⚕️ सीनियर डॉक्टर", text: "क्या आपके पास हृदय रोग विशेषज्ञ उपलब्ध हैं?" },
        { label: "📅 पर्ची / टोकन", text: "डॉक्टर से मिलने के लिए पर्ची और टोकन कैसे बुक करें?" },
        { label: "📋 रिपोर्ट विश्लेषण", text: "मेरी रक्त रिपोर्ट का विश्लेषण करें और मार्गदर्शन दें" }
      ];
    } else {
      return [
        { label: "🚨 Severe Chest Pain", text: "I have heavy squeezing chest pain and mild sweating" },
        { label: "👨‍⚕️ Heart Specialists", text: "Who is your senior heart specialist doctor?" },
        { label: "📅 Book Gate Ticket", text: "Help me schedule an appointment for this Monday" },
        { label: "🔬 Analyze Labs Info", text: "Analyze my high cholesterol lipid panel report preset" }
      ];
    }
  };

  const getFilteredDoctors = () => {
    return doctors.filter(doc => {
      const matchDept = !filterDept ? true : doc.department === filterDept;
      const matchAge = filterAgeCategory === "Any" ? true :
                       filterAgeCategory === "Adult" ? doc.department !== "Pediatric Care" :
                       filterAgeCategory === "Child" ? doc.department === "Pediatric Care" : true;
      return matchDept && matchAge;
    });
  };

  const toggleMinimize = (windowId: string) => {
    setMinimizedWindows(prev => ({
      ...prev,
      [windowId]: !prev[windowId]
    }));
  };

  const toggleMaximize = (windowId: string) => {
    setMaximizedWindow(maximizedWindow === windowId ? null : windowId);
  };

  // Helper render for Window Top Bars
  const renderWindowHeader = (id: string, title: string, colorClass: string, statusText: string) => {
    const isMinimized = minimizedWindows[id];
    return (
      <div className={`px-4 py-3 border-b border-slate-150 flex items-center justify-between select-none ${colorClass}`}>
        {/* Mac OS styled traffic control dots */}
        <div className="flex items-center gap-1.5">
          <button 
            type="button"
            onClick={() => toggleMinimize(id)}
            title="Minimize" 
            className="w-3 h-3 rounded-full bg-rose-400 hover:bg-rose-500 transition-colors flex items-center justify-center text-[8px] text-rose-800 font-bold"
          >
            &times;
          </button>
          <button 
            type="button" 
            onClick={() => toggleMinimize(id)}
            title="Collapse" 
            className="w-3 h-3 rounded-full bg-amber-400 hover:bg-amber-500 transition-colors"
          />
          <button 
            type="button" 
            onClick={() => toggleMaximize(id)} 
            title="Expand Full Panel" 
            className="w-3 h-3 rounded-full bg-emerald-400 hover:bg-emerald-500 transition-colors"
          />
        </div>

        {/* Title */}
        <div className="flex items-center gap-1.5">
          <span className="font-heading font-black text-[12px] tracking-tight uppercase text-slate-800">
            {title}
          </span>
        </div>

        {/* Dynamic Status / Action Badge */}
        <div className="flex items-center gap-1.5">
          <span className="h-1.8 w-1.8 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[8.5px] font-mono tracking-wider uppercase font-extrabold text-slate-505 bg-white/70 px-1.5 py-0.5 rounded border border-slate-200">
            {statusText}
          </span>
          <button 
            onClick={() => toggleMaximize(id)}
            className="p-1 hover:bg-white/90 rounded-md transition-colors"
            title="Toggle Large Mode"
          >
            {maximizedWindow === id ? <Minimize2 className="h-3 w-3 text-slate-600" /> : <Maximize2 className="h-3 w-3 text-slate-600" />}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-slate-800" id="agent-chat-workspace">
      
      {/* HUD HEADER: Deeply peaceful, comforting care status banner */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-950 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 relative overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10 pointer-events-none animate-pulse">
          <Activity className="h-44 w-44 text-teal-400" />
        </div>

        <div className="flex items-center gap-3.5 z-10">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 flex items-center justify-center border border-emerald-500/30">
            <Bot className="h-6 w-6 text-teal-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-heading font-black text-sm uppercase tracking-wide text-emerald-350">Apollo Compassionate Care Hub</h2>
              <span className="text-[9px] bg-emerald-600/95 text-white font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">Healing & Care Active</span>
            </div>
            <p className="text-[11px] text-slate-350 max-w-xl leading-relaxed mt-0.5">
              Welcome to Apollo's Compassionate Care desk. We coordinate regional clinical departments, expert doctor referrals, outpatient scheduling, and laboratory pathology analyzers. Speak naturally in your native language—we are here to guide your recovery with serene comfort and utmost professional service.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 z-10 justify-end w-full md:w-auto">
          <div className="bg-slate-800/80 p-2 border border-slate-700/80 rounded-xl text-center min-w-[100px]">
            <span className="block font-mono text-[14px] font-black text-emerald-450">24/7 Care</span>
            <span className="text-[9px] text-slate-350 uppercase tracking-widest block font-bold">Compassion Support</span>
          </div>
          <div className="bg-slate-800/80 p-2 border border-slate-700/80 rounded-xl text-center min-w-[100px]">
            <span className="block font-mono text-[14px] font-black text-teal-355">{doctors.length} Doctors</span>
            <span className="text-[9px] text-slate-350 uppercase tracking-widest block font-bold">OPD Clinicians</span>
          </div>
          <div className="bg-slate-800/80 p-2 border border-slate-700/80 rounded-xl text-center min-w-[100px]">
            <span className="block font-mono text-[14px] font-black text-emerald-400">{appointments.length} Passes</span>
            <span className="text-[9px] text-slate-350 uppercase tracking-widest block font-bold">Token Keys</span>
          </div>
        </div>
      </div>

      {/* INDEPENDENT FULL-VIEWPORT MAXIMIZED WINDOW OVERLAY */}
      {maximizedWindow && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-10 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border-4 border-slate-900 w-full max-w-4xl h-[85vh] flex flex-col justify-between overflow-hidden">
            {/* Header */}
            {renderWindowHeader(maximizedWindow, `${maximizedWindow} standalone view`, "bg-slate-100", "STANDALONE FOCUS")}
            
            {/* Content box */}
            <div className="p-6 md:p-8 flex-1 overflow-y-auto">
              {maximizedWindow === "supervisor" && renderSupervisorWindow()}
              {maximizedWindow === "emergency" && renderEmergencyWindow()}
              {maximizedWindow === "doctorFinder" && renderDoctorFinderWindow()}
              {maximizedWindow === "appointment" && renderAppointmentWindow()}
              {maximizedWindow === "reportAnalyzer" && renderReportAnalyzerWindow()}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-400">
              <span>Apollo Neural Cockpit v3.12 • Dedicated Practitioner Workspace</span>
              <button 
                onClick={() => setMaximizedWindow(null)}
                className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-1.5 rounded-lg transition-colors cursor-pointer text-[11px]"
              >
                Close Focused Window
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TILING GRID OF ACTIVE WINDOWS (All displayed and active simultaneously!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative" id="multi-window-workspace-grid">
        
        {/* ROW 1: CHAT & TTS (Col 7) and EMERGENCY WING (Col 5) */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-[520px]">
            {renderWindowHeader("supervisor", "Care Supervisor & Native Voice Assistant", "bg-emerald-50/20 text-emerald-900 border-b border-emerald-100", "DESK ONLINE")}
            
            {!minimizedWindows["supervisor"] ? (
              <div className="p-4 flex-1 flex flex-col justify-between overflow-hidden">
                {renderSupervisorWindow()}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Window minimized. Click amber dot on title bar to expand.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-[520px]">
            {renderWindowHeader("emergency", "Emergency Support & Rapid Care Team", "bg-rose-50/30 text-rose-900 border-b border-rose-100", "24/7 ACTIVE SAFE")}
            
            {!minimizedWindows["emergency"] ? (
              <div className="p-4 flex-1 overflow-y-auto">
                {renderEmergencyWindow()}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Window minimized. Click amber dot on title bar to expand.
              </div>
            )}
          </div>
        </div>

        {/* ROW 2: DOCTOR MATCHING (Col 4), APPOINTMENT SLOT TICKETS (Col 4), LAB REPORT INTERPRETER (Col 4) */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-[480px]">
            {renderWindowHeader("doctorFinder", "Specialist Finder & Referrals", "bg-indigo-50/30 text-indigo-900 border-b border-indigo-100", "CLINICIANS ACTIVE")}
            
            {!minimizedWindows["doctorFinder"] ? (
              <div className="p-4 flex-1 overflow-y-auto">
                {renderDoctorFinderWindow()}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Window minimized. Click amber dot on title bar to expand.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-[480px]">
            {renderWindowHeader("appointment", "Outpatient Schedulers & Slot Booking", "bg-teal-50/30 text-teal-900 border-b border-teal-100", "BOOKING COZY")}
            
            {!minimizedWindows["appointment"] ? (
              <div className="p-4 flex-1 overflow-y-auto">
                {renderAppointmentWindow()}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Window minimized. Click amber dot on title bar to expand.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <div className="bg-white border-2 border-slate-200 rounded-3xl shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col h-[480px]">
            {renderWindowHeader("reportAnalyzer", "Lab Report Interpreter & Health Advisor", "bg-amber-50/30 text-amber-900 border-b border-amber-100", "ADVISORS ACTIVE")}
            
            {!minimizedWindows["reportAnalyzer"] ? (
              <div className="p-4 flex-1 overflow-y-auto">
                {renderReportAnalyzerWindow()}
              </div>
            ) : (
              <div className="p-4 text-center text-slate-400 text-xs italic">
                Window minimized. Click amber dot on title bar to expand.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* RAG SOURCE MATCHES MODAL */}
      {selectedSources && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-3xs flex items-center justify-center p-5 z-40">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 w-full max-w-md p-5 relative flex flex-col max-h-[85%]">
            
            <div className="flex items-center gap-2 text-teal-700 mb-3 border-b border-slate-100 pb-2 justify-between">
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-teal-650" />
                <span className="font-heading font-black text-xs uppercase tracking-wide">RAG Document Verification</span>
              </div>
              <button 
                onClick={() => setSelectedSources(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto flex-1 pr-1 font-sans">
              {selectedSources.map((title, i) => {
                const docMatch = documents.find(d => d.title === title);
                return (
                  <div key={i} className="bg-slate-50 p-3 border border-slate-100 rounded-xl">
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="text-[10.5px] font-bold text-slate-800">{title}</h4>
                      {docMatch && (
                        <span className="text-[8px] bg-teal-100 text-teal-800 px-1.5 py-0.2 rounded-full font-bold">
                          {docMatch.category}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-600 leading-normal">
                      {docMatch ? docMatch.content : "Apollo inner administrative practitioner database guidelines."}
                    </p>
                  </div>
                );
              })}
            </div>

            <button 
              onClick={() => setSelectedSources(null)}
              className="mt-3 bg-slate-800 text-white text-[10.5px] font-semibold py-2 rounded-lg hover:bg-slate-900 transition-colors w-full cursor-pointer"
            >
              Dismiss Reference Verified
            </button>
          </div>
        </div>
      )}

    </div>
  );

  // ==========================================
  // WINDOW DESIGN 1: SUPERVISOR CHAT & TTS
  // ==========================================
  function renderSupervisorWindow() {
    return (
      <div className="flex flex-col h-full justify-between" id="window-content-supervisor">
        
        {/* TTS Control top link */}
        <div className="bg-slate-50 border border-slate-200/60 p-2.5 rounded-2xl flex items-center justify-between gap-3 text-slate-600 mb-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <Volume2 className="h-4 w-4 text-teal-600" />
            <span className="font-bold">TTS Audio Core</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Speed Rate slider */}
            <span className="text-[10px] text-slate-500 font-mono">Speed: {speechRate}x</span>
            <input 
              type="range" 
              min="0.5" 
              max="2" 
              step="0.1" 
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              className="w-16 accent-teal-600 cursor-pointer h-1 bg-slate-200 rounded"
            />
            
            {/* Toggle Speak */}
            <button
              onClick={() => {
                setSpeakEnabled(!speakEnabled);
                if (speakEnabled) window.speechSynthesis.cancel();
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                speakEnabled ? "bg-teal-100 text-teal-750" : "bg-slate-200 text-slate-450"
              }`}
              title={speakEnabled ? "Mute automatic speech output" : "Enable automatic speech output"}
            >
              {speakEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Text to Speech wave when reading aloud */}
        {isSynthesizing && (
          <div className="flex items-center gap-2 justify-center py-1.5 bg-teal-50/50 border border-teal-100 rounded-xl mb-2 text-teal-800 text-[10px] font-bold">
            <div className="flex items-end gap-0.5 h-3">
              <div className="h-1.5 w-0.8 bg-teal-650 rounded-xs animate-bounce" />
              <div className="h-3 w-0.8 bg-teal-650 rounded-xs animate-bounce [animation-delay:0.1s]" />
              <div className="h-2 w-0.8 bg-teal-650 rounded-xs animate-bounce [animation-delay:0.2s]" />
              <div className="h-2.5 w-0.8 bg-teal-650 rounded-xs animate-bounce [animation-delay:0.3s]" />
            </div>
            <span>Apollo Regional NLP Speech voice engine speaking...</span>
          </div>
        )}

        {/* Chat message dialog stream */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 min-h-[150px] p-2 bg-slate-50/30 rounded-2xl border border-slate-100">
          {messages.map((msg) => {
            const isBot = msg.sender === "bot";
            return (
              <div key={msg.id} className={`flex gap-2.5 ${isBot ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[90%] flex flex-col ${isBot ? "items-start" : "items-end"}`}>
                  
                  {isBot && (
                    <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">
                      <span>{msg.agent || "AI Desk"}</span>
                      {msg.sources && msg.sources.length > 0 && (
                        <button 
                          onClick={() => setSelectedSources(msg.sources || [])}
                          className="hover:text-teal-600 border-b border-dotted border-slate-400 font-bold"
                        >
                          (View {msg.sources.length} sources)
                        </button>
                      )}
                      <button 
                        onClick={() => speakText(msg.text)}
                        className="p-0.5 hover:bg-slate-200 text-slate-450 hover:text-teal-600 rounded transition"
                        title="Replay speech audio"
                      >
                        <Volume1 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <div className={`p-3 rounded-2xl text-[12px] leading-relaxed font-sans ${
                    isBot 
                      ? "bg-white text-slate-800 rounded-tl-none border border-slate-150 shadow-3xs" 
                      : "bg-teal-600 text-white rounded-tr-none shadow-3xs"
                  }`}>
                    {msg.text}
                  </div>

                  <span className="text-[8.5px] text-slate-400 mt-1 font-semibold block">
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {isLlmLoading && (
            <div className="flex gap-2.5 justify-start">
              <div className="bg-white border border-slate-200 text-slate-500 rounded-xl rounded-tl-none p-3.5 text-[11px] flex items-center gap-2 shadow-2xs">
                <RefreshCw className="h-4 w-4 animate-spin text-teal-600" />
                <span>Router routing query to {routedAgent} Sub-agent...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Dynamic Quick Presets */}
        <div className="py-2 flex gap-1.5 overflow-x-auto select-none no-scrollbar">
          {getIndianLangPresets().map((preset, i) => (
            <button
              key={i}
              onClick={() => handlePresetClick(preset.text)}
              className="text-[10px] bg-slate-50 text-slate-600 border border-slate-220 rounded-xl px-2.5 py-1.2 whitespace-nowrap hover:bg-teal-50 hover:text-teal-700 transition"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Input box */}
        <div className="pt-2 border-t border-slate-150 flex gap-2 items-center">
          <button
            onClick={toggleListening}
            className={`p-2.5 rounded-xl border transition-all ${
              isListening 
                ? "bg-red-100 text-red-600 border-red-300 animate-pulse" 
                : "bg-slate-50 text-slate-505 border-slate-200 hover:bg-slate-100"
            }`}
            title={isListening ? "Stop voice listening" : "Speak clinical concern"}
          >
            {isListening ? <Mic className="h-4 w-4 text-red-600" /> : <MicOff className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder={isListening ? "Listening... Speak symptoms clearly" : "Describe symptoms or ask visiting policies..."}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-teal-500 focus:bg-white"
          />

          <button
            onClick={() => handleSendMessage()}
            disabled={!inputText.trim() || isLlmLoading}
            className={`p-2.5 rounded-xl transition ${
              inputText.trim() && !isLlmLoading
                ? "bg-teal-600 text-white cursor-pointer hover:bg-teal-700" 
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>

      </div>
    );
  }

  // ==========================================
  // WINDOW DESIGN 2: EMERGENCY TRIAGE WING
  // ==========================================
  function renderEmergencyWindow() {
    return (
      <div className="space-y-4" id="window-content-emergency">
        <div className="bg-red-50 border border-red-100 p-3.5 rounded-2xl">
          <div className="flex gap-2 text-red-700 items-start">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 animate-pulse" />
            <div>
              <h4 className="text-[12px] font-bold">24x7 Critical Triage Unit</h4>
              <span className="text-[8.5px] text-red-500 uppercase font-black tracking-wider block mt-0.5">High Severity Ambulance Dispatch</span>
            </div>
          </div>
          <p className="text-[10px] text-slate-600 mt-2 leading-relaxed">
            For sudden life-threatening concerns: crushing chest pain, slurred speech/paralysis, sudden heavy trauma discharge. Simulation alerts below will immediately route into triage.
          </p>
        </div>

        {/* Fast shock simulation triggers */}
        <div>
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 block mb-1.5">Simulate Emergency Intake</span>
          <div className="grid grid-cols-3 gap-2">
            <button 
              onClick={() => handleSimulateEmergency("heart")}
              className="p-2.5 bg-red-10 px-2 rounded-xl border border-red-100 text-[10px] font-bold text-red-700 text-center hover:bg-red-50 cursor-pointer"
            >
              ❤️ Chest Pain
            </button>
            <button 
              onClick={() => handleSimulateEmergency("stroke")}
              className="p-2.5 bg-rose-10 px-2 rounded-xl border border-red-100 text-[10px] font-bold text-red-700 text-center hover:bg-red-50 cursor-pointer"
            >
              🧠 Slurred Speech
            </button>
            <button 
              onClick={() => handleSimulateEmergency("bleeding")}
              className="p-2.5 bg-red-10 px-2 rounded-xl border border-red-100 text-[10px] font-bold text-red-700 text-center hover:bg-red-50 cursor-pointer"
            >
              🩸 Trauma Bleed
            </button>
          </div>
        </div>

        {/* Guidelines List */}
        <div className="bg-slate-50 border border-slate-150 p-3 rounded-2xl text-[11px] space-y-2">
          <h5 className="font-extrabold text-slate-800 text-[10px] flex items-center gap-1">
            <ShieldAlert className="h-4 w-4 text-red-650" />
            Critical Pre-Hospital Directives
          </h5>
          <ul className="list-disc list-inside space-y-1 text-slate-650 text-[9.5px] leading-relaxed">
            <li><strong>Aspirin dosage:</strong> Under acute AMI chest pain, chew 1 dose of 325mg aspirin if non-allergic.</li>
            <li><strong>FAST Stroke Rule:</strong> Check facial dropping, arm weakness, slurred voice, and call emergency immediately.</li>
            <li><strong>Trauma Bleed:</strong> Apply deep tourniquet direct physical pressure 2 inches above wound puncture.</li>
          </ul>
        </div>

        {/* Live dispatched list */}
        <div className="bg-slate-900 text-white rounded-2xl p-3.5 border border-slate-950 relative overflow-hidden text-center">
          <span className="text-[8px] font-extrabold text-red-400 tracking-wider uppercase block">Emergency Ward Primary Hotline</span>
          
          <button 
            onClick={() => window.alert("Trauma Ambulance Dispatched. Red Siren Activated!")}
            className="mt-2 w-full bg-red-600 hover:bg-red-700 transition font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm text-white"
          >
            <Phone className="h-4 w-4 animate-bounce text-white" />
            🚨 Click to Call Trauma dispatch: 1800-444-9111
          </button>
          <span className="text-[8px] text-slate-500 block mt-1">Satellite GPS tracking is automatically bound upon initiation.</span>
        </div>

      </div>
    );
  }

  // ==========================================
  // WINDOW DESIGN 3: DOCTOR MATCHING DIRECTORY
  // ==========================================
  function renderDoctorFinderWindow() {
    return (
      <div className="space-y-3" id="window-content-doctorFinder">
        
        {/* Dropdowns */}
        <div className="p-2.5 bg-slate-50 border border-slate-150 rounded-2xl space-y-2">
          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Fast-route Directories Filter</span>
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[8px] font-bold text-slate-500 block mb-0.5">Demographics</label>
              <select 
                value={filterAgeCategory}
                onChange={(e) => setFilterAgeCategory(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg p-1 text-[9.5px] text-slate-700 focus:outline-none"
              >
                <option value="Any">All Ages</option>
                <option value="Adult">Adults Only</option>
                <option value="Child">Children Only</option>
              </select>
            </div>

            <div>
              <label className="text-[8px] font-bold text-slate-500 block mb-0.5">Department</label>
              <select 
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg p-1 text-[9.5px] text-slate-700 focus:outline-none"
              >
                <option value="">All Areas</option>
                {Object.values(Department).map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>

          {filterDept && (
            <button 
              onClick={() => { setFilterDept(""); setFilterAgeCategory("Any"); }}
              className="text-[8.5px] text-rose-600 block text-right font-extrabold w-full"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Filtered Listing with Scroll */}
        <div className="space-y-2 h-[280px] overflow-y-auto pr-1">
          {getFilteredDoctors().length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs italic">
              No matching clinicians found. Try reset filters.
            </div>
          ) : (
            getFilteredDoctors().map(doc => (
              <div 
                key={doc.id} 
                className="p-2.5 bg-slate-50 hover:bg-slate-100/60 border border-slate-150 rounded-xl flex items-start justify-between gap-2.5 transition"
              >
                <div className="flex gap-2">
                  <div className="h-8 w-8 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                    {doc.name.substring(4, 6)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-slate-800 leading-tight block">{doc.name}</span>
                      <span className="text-[8px] font-bold text-amber-600 ml-1 flex items-center shrink-0">
                        ★ {doc.rating}
                      </span>
                    </div>
                    <span className="text-[8.5px] text-indigo-650 font-extrabold block leading-none mb-0.5">{doc.department}</span>
                    <span className="text-[9px] text-slate-400 leading-tight block italic">"{doc.bio.substring(0, 50)}..."</span>
                    
                    <div className="flex items-center gap-2 mt-1 text-[8px] text-slate-500 font-mono">
                      <span>Exp: {doc.experienceYears} yrs</span>
                      <span>•</span>
                      <span className="text-emerald-700 font-extrabold">Price: ₹{doc.price}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectDoctorForBooking(doc)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-700 rounded-lg py-1 px-2 text-[9px] font-extrabold shrink-0 cursor-pointer transition shadow-3xs"
                >
                  Select
                </button>
              </div>
            ))
          )}
        </div>

      </div>
    );
  }

  // ==========================================
  // WINDOW DESIGN 4: APPOINTMENT TOKEN SLOT BOOKING
  // ==========================================
  function renderAppointmentWindow() {
    return (
      <div className="space-y-3" id="window-content-appointment">
        
        {!bookedReceipt ? (
          <form onSubmit={handleSaveAppointmentWidget} className="space-y-2.5">
            <div className="bg-teal-50 border border-teal-100 p-2.5 rounded-xl">
              <span className="text-[10px] font-extrabold text-teal-800 block">Gate OPD Token Reservation</span>
              <p className="text-[9px] text-slate-500 leading-tight mt-0.5">Pre-register for OPD to bypass reception line immediately.</p>
            </div>

            <div>
              <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Patient Name</label>
              <input 
                type="text" 
                required
                placeholder="e.g. Aditi Sharma"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[10.5px] focus:outline-none focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Age</label>
                <input 
                  type="number" 
                  required
                  placeholder="35"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.8 text-[10.5px] focus:outline-none focus:bg-white"
                />
              </div>
              <div>
                <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Gender</label>
                <select 
                  value={patientGender}
                  onChange={(e) => setPatientGender(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.8 text-[10.5px] focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Select Specialist clinician</label>
              <select 
                value={bookingDocId}
                onChange={(e) => setBookingDocId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[10.5px] focus:outline-none"
              >
                {doctors.map(doc => (
                  <option key={doc.id} value={doc.id}>{doc.name} ({doc.department})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Date</label>
                <input 
                  type="date" 
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.8 text-[10px] focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Time Slot</label>
                <select 
                  value={bookingSlot}
                  onChange={(e) => setBookingSlot(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.8 text-[10px] focus:outline-none font-mono"
                >
                  <option value="09:00 AM - 09:30 AM">09:00 AM</option>
                  <option value="10:00 AM - 10:30 AM">10:00 AM</option>
                  <option value="11:30 AM - 12:00 PM">11:30 AM</option>
                  <option value="02:30 PM - 03:00 PM">02:30 PM</option>
                  <option value="04:00 PM - 04:30 PM">04:00 PM</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[8px] font-bold text-slate-500 block mb-0.5 uppercase tracking-wide">Concise Symptoms</label>
              <input 
                type="text"
                placeholder="Mention primary diagnostic trigger"
                value={bookingSymptom}
                onChange={(e) => setBookingSymptom(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-[10.5px] focus:outline-none focus:bg-white"
              />
            </div>

            <button 
              type="submit"
              disabled={isBookingSubmitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl py-2 text-[10.5px] font-bold transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {isBookingSubmitting ? (
                <>
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Generating Token Slot...
                </>
              ) : (
                <>
                  <PlusCircle className="h-3.5 w-3.5" />
                  Reserve Immediate Token
                </>
              )}
            </button>
          </form>
        ) : (
          /* PASSTICKET GENERATOR CARD */
          <div className="space-y-3">
            <div className="bg-emerald-50 border border-emerald-150 p-2.5 rounded-xl flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              <div>
                <h5 className="text-[10.5px] font-black text-emerald-800 uppercase">Consultation authorized</h5>
                <span className="text-[8px] text-slate-450 block">Preserved Gatepass token below.</span>
              </div>
            </div>

            <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl overflow-hidden relative shadow-3xs">
              <div className="bg-slate-900 text-white p-2.5 text-center">
                <span className="text-[9px] font-bold uppercase block tracking-wider">Apollo outpatient token</span>
                <span className="text-[7.5px] text-teal-400 font-mono tracking-widest block uppercase">Bypass line clearance pass</span>
              </div>

              <div className="p-3 space-y-2 text-[10px] text-slate-700">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <div>
                    <span className="text-[7px] uppercase font-bold text-slate-400 block leading-none">Token Id</span>
                    <span className="font-mono text-xs font-bold text-teal-700">
                      APT-{bookedReceipt.id.split('_')[1] || "GATE"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[7px] uppercase font-bold text-slate-400 block text-right leading-none">Category</span>
                    <span className="font-bold text-amber-800 text-[8.5px] bg-amber-50 rounded border border-amber-200 px-1 hover:bg-amber-100">
                      {bookedReceipt.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-b border-slate-100 pb-1.5">
                  <div>
                    <span className="text-[7px] uppercase font-bold text-slate-400 block leading-none">Patient info</span>
                    <span className="font-bold text-slate-800 text-[10px] block leading-normal">{bookedReceipt.patientName}</span>
                    <span className="text-[8px] text-slate-400 font-medium">Age: {bookedReceipt.patientAge} | {bookedReceipt.patientGender}</span>
                  </div>
                  <div>
                    <span className="text-[7px] uppercase font-bold text-slate-400 block leading-none">Assigned doctor</span>
                    <span className="font-bold text-slate-800 text-[10px] block leading-normal">{bookedReceipt.doctorName}</span>
                    <span className="text-[8px] text-teal-650 font-bold block">{bookedReceipt.department}</span>
                  </div>
                </div>

                <div className="bg-slate-50 p-2 rounded border border-slate-100 flex justify-between text-[9px] font-bold">
                  <div>
                    <span className="text-[7px] uppercase text-slate-400 block">Date</span>
                    <span>{bookedReceipt.date}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[7px] uppercase text-slate-400 block">Time</span>
                    <span>{bookedReceipt.timeSlot}</span>
                  </div>
                </div>

                {/* Simulated barcode */}
                <div className="pt-1.5 text-center">
                  <div className="h-5 bg-[repeating-linear-gradient(90deg,#0f172a,#0f172a_2px,transparent_2px,transparent_5px)] opacity-95 w-4/5 mx-auto" />
                  <span className="text-[7px] font-mono text-slate-400 block mt-0.5">UID:{bookedReceipt.id}</span>
                </div>
              </div>
            </div>

            <button 
              onClick={() => {
                setPatientName("");
                setPatientAge("");
                setBookingSymptom("");
                setBookedReceipt(null);
              }}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl py-1.8 text-[10px] font-bold transition"
            >
              Book Another Outpatient pass
            </button>
          </div>
        )}

      </div>
    );
  }

  // ==========================================
  // WINDOW DESIGN 5: DIAGNOSTIC REPORT ANALYZER
  // ==========================================
  function renderReportAnalyzerWindow() {
    return (
      <div className="space-y-3" id="window-content-reportAnalyzer">
        
        <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-xl">
          <span className="text-[10px] font-extrabold text-amber-805 block">Multi-Modal Lab Report interpreter</span>
          <p className="text-[9px] text-slate-600 leading-tight mt-0.5">Loads presets representing blood biomarkers, lipid cholesterol rates, and glycated HbA1c ratios.</p>
        </div>

        {/* Pathology Preset buttons */}
        <div className="space-y-1">
          {[
            { id: "lipid", label: "Lipid Profile (High Cholesterol Risk) ⚖️" },
            { id: "diabetes", label: "Diabetes HbA1c Fasting Glucose 🩸" },
            { id: "cbc", label: "Complete Blood Count & CBC levels 🔬" }
          ].map(presetItem => (
            <button
              key={presetItem.id}
              onClick={() => handleReportPresetWidget(presetItem.id)}
              disabled={isAnalyzingLocalReport}
              className="w-full text-left bg-slate-50 border border-slate-200 p-2 rounded-xl text-[10px] font-bold text-slate-705 flex justify-between items-center hover:bg-amber-50 hover:border-amber-150 transition disabled:opacity-55"
            >
              <span>{presetItem.label}</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          ))}
        </div>

        {/* Manual Drag upload mock */}
        <div className="border-2 border-dashed border-slate-220 p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 transition text-center flex flex-col items-center justify-center cursor-not-allowed">
          <UploadCloud className="h-6 w-6 text-slate-400 mb-1" />
          <span className="text-[10px] font-bold text-slate-600 block">Drag laboratory diagnostic sheets</span>
          <span className="text-[8px] text-slate-400 block leading-tight">Vision algorithm interprets chemistry panels automatically</span>
        </div>

        {isAnalyzingLocalReport && (
          <div className="text-center py-2 text-slate-500 font-medium text-[10px] flex flex-col items-center justify-center gap-1">
            <RefreshCw className="h-4 w-4 animate-spin text-amber-600" />
            <span>Scanning diagnostic parameters against RAG standard ranges...</span>
          </div>
        )}

        {/* Evaluated outcome listing */}
        {analyzedOutcome && (
          <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl space-y-2 font-sans">
            <div className="flex justify-between items-center bg-amber-105 border border-amber-200 p-1.5 rounded-lg text-[9px] font-bold">
              <span className="text-amber-900 uppercase">Assessment interpret completed</span>
              <span className="text-slate-500">{loadedReportName}</span>
            </div>

            <p className="text-[10px] italic leading-relaxed text-slate-700 bg-white p-2 border border-slate-100 rounded-lg">
              "{analyzedOutcome.summary}"
            </p>

            {/* Pathological list table */}
            {analyzedOutcome.metrics && analyzedOutcome.metrics.length > 0 && (
              <div className="space-y-1">
                {analyzedOutcome.metrics.map((met: any, idx: number) => {
                  const isHigh = met.status === "high" || met.status === "critical";
                  return (
                    <div key={idx} className="bg-white p-1.5 border border-slate-100 rounded-lg flex items-center justify-between text-[9.5px] font-semibold">
                      <div>
                        <span className="text-slate-800 font-bold block">{met.name}</span>
                        <span className="text-[8px] text-slate-400 block leading-none font-mono">Range: {met.range}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-700 font-mono font-bold text-[9.5px]">{met.value}</span>
                        <span className={`text-[7.5px] uppercase px-1 py-0.2 rounded font-black ${
                          met.status === "critical" ? "bg-red-100 text-red-800 animate-pulse" :
                          met.status === "high" ? "bg-amber-100 text-amber-800" :
                          "bg-emerald-100 text-emerald-800"
                        }`}>
                          {met.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="bg-white p-2 border border-slate-100 rounded-lg text-[9px] text-slate-600 leading-normal">
              <strong>Lifestyle Guidelines:</strong> {analyzedOutcome.guidance}
            </div>

            <button 
              onClick={() => setAnalyzedOutcome(null)}
              className="w-full bg-slate-205 text-slate-750 font-bold py-1.2 rounded text-[9px] hover:bg-slate-220 transition"
            >
              Clear Analysis view
            </button>
          </div>
        )}

      </div>
    );
  }
}
