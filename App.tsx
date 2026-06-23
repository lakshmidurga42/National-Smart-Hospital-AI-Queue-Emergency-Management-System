/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertCircle, 
  Clock, 
  Users, 
  Hospital, 
  Stethoscope, 
  MapPin, 
  ShieldAlert, 
  TrendingUp, 
  LayoutDashboard,
  User,
  Search,
  ChevronRight,
  PhoneCall,
  Navigation,
  Package,
  FileText,
  BarChart3,
  Menu,
  X,
  Plus
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';
import { analyzeSymptoms, TriageResult } from './services/geminiService';
import { cn } from './lib/utils';

// --- Types ---
interface HospitalData {
  id: number;
  name: string;
  location: string;
  total_beds: number;
  available_beds: number;
  total_icu: number;
  available_icu: number;
  latitude: number;
  longitude: number;
}

interface QueueItem {
  id: number;
  patient_name: string;
  symptoms: string;
  severity_score: number;
  status: string;
  department: string;
  joined_at: string;
}

// --- Components ---

const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-black/5 shadow-sm hover:shadow-md transition-all">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{title}</p>
        <h3 className="text-3xl font-bold mt-2 text-slate-900">{value}</h3>
        {trend && (
          <p className={cn("text-xs mt-2 font-medium flex items-center gap-1", trend > 0 ? "text-emerald-600" : "text-rose-600")}>
            <TrendingUp className={cn("w-3 h-3", trend < 0 && "rotate-180")} />
            {Math.abs(trend)}% from last hour
          </p>
        )}
      </div>
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const TriageModal = ({ isOpen, onClose, onComplete }: any) => {
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const data = await analyzeSymptoms(symptoms);
      setResult(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-slate-900">AI Symptom Triage</h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>

          {!result ? (
            <div className="space-y-6">
              <p className="text-slate-600">Describe your symptoms in detail. Our AI will assess the severity and recommend the next steps.</p>
              <textarea 
                className="w-full h-40 p-4 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                placeholder="e.g., I have severe chest pain that radiates to my left arm, and I'm feeling short of breath..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
              />
              <button 
                onClick={handleAnalyze}
                disabled={loading || !symptoms}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Activity className="w-5 h-5 animate-spin" />
                    Analyzing Symptoms...
                  </>
                ) : (
                  <>
                    <Stethoscope className="w-5 h-5" />
                    Start AI Triage
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className={cn(
                "p-6 rounded-2xl border-2",
                result.urgencyLevel === 'Critical' ? "bg-rose-50 border-rose-200" :
                result.urgencyLevel === 'High' ? "bg-orange-50 border-orange-200" :
                "bg-emerald-50 border-emerald-200"
              )}>
                <div className="flex items-center gap-3 mb-4">
                  <ShieldAlert className={cn(
                    "w-8 h-8",
                    result.urgencyLevel === 'Critical' ? "text-rose-600" :
                    result.urgencyLevel === 'High' ? "text-orange-600" :
                    "text-emerald-600"
                  )} />
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Urgency: {result.urgencyLevel}</h3>
                    <p className="text-sm font-medium text-slate-600">Severity Score: {result.severityScore}/10</p>
                  </div>
                </div>
                <p className="text-slate-800 font-medium mb-2">Recommended Department: {result.department}</p>
                <p className="text-slate-700">{result.preliminaryAdvice}</p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl">
                <h4 className="font-bold text-slate-900 mb-2">Recommended Action</h4>
                <p className="text-slate-700">{result.recommendedAction}</p>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={() => onComplete(result)}
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Join Queue Now
                </button>
                <button 
                  onClick={() => setResult(null)}
                  className="px-8 py-4 bg-slate-100 text-slate-700 rounded-2xl font-semibold hover:bg-slate-200 transition-colors"
                >
                  Edit Symptoms
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [view, setView] = useState<'citizen' | 'admin' | 'analytics'>('citizen');
  const [hospitals, setHospitals] = useState<HospitalData[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<HospitalData | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isTriageOpen, setIsTriageOpen] = useState(false);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchHospitals();
    fetchStats();
    const socket = io();
    socket.on('queue_update', (data) => {
      if (selectedHospital && data.hospital_id === selectedHospital.id) {
        setQueue(prev => [...prev, data.newPatient].sort((a, b) => b.severity_score - a.severity_score));
      }
      fetchStats();
    });
    socket.on('emergency_alert', (data) => {
      if (selectedHospital && data.hospital_id === selectedHospital.id) {
        setQueue(prev => [...prev, data.emergencyPatient].sort((a, b) => b.severity_score - a.severity_score));
      }
      fetchStats();
    });
    return () => { socket.disconnect(); };
  }, [selectedHospital]);

  const fetchHospitals = async () => {
    const res = await fetch('/api/hospitals');
    const data = await res.json();
    setHospitals(data);
    if (data.length > 0) setSelectedHospital(data[0]);
  };

  const fetchStats = async () => {
    const res = await fetch('/api/stats');
    const data = await res.json();
    setStats(data);
  };

  const fetchQueue = async (id: number) => {
    const res = await fetch(`/api/queue/${id}`);
    const data = await res.json();
    setQueue(data);
  };

  useEffect(() => {
    if (selectedHospital) fetchQueue(selectedHospital.id);
  }, [selectedHospital]);

  const handleJoinQueue = async (triage: TriageResult) => {
    if (!selectedHospital) return;
    const res = await fetch('/api/queue/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hospital_id: selectedHospital.id,
        patient_name: "John Doe (Demo)",
        symptoms: "Demo symptoms",
        severity_score: triage.severityScore,
        department: triage.department
      })
    });
    if (res.ok) {
      setIsTriageOpen(false);
      alert("Successfully joined the queue. Your position is being tracked.");
    }
  };

  const handleEmergency = async () => {
    if (!selectedHospital) return;
    const res = await fetch('/api/emergency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hospital_id: selectedHospital.id,
        patient_name: "Emergency Patient",
        symptoms: "Critical Emergency"
      })
    });
    if (res.ok) {
      alert("Emergency Alert Sent! Medical team is notified and resources are being allocated.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">
      {/* Sidebar / Navigation */}
      <nav className="fixed top-0 left-0 h-full w-20 md:w-64 bg-white border-r border-slate-200 z-40 hidden sm:flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
            <Activity className="text-white w-6 h-6" />
          </div>
          <span className="font-bold text-xl hidden md:block tracking-tight">SmartHealth</span>
        </div>

        <div className="flex-1 px-4 py-6 space-y-2">
          <button 
            onClick={() => setView('citizen')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              view === 'citizen' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <User className="w-5 h-5" />
            <span className="font-semibold hidden md:block">Citizen Portal</span>
          </button>
          <button 
            onClick={() => setView('admin')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              view === 'admin' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="font-semibold hidden md:block">Hospital Admin</span>
          </button>
          <button 
            onClick={() => setView('analytics')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
              view === 'analytics' ? "bg-indigo-50 text-indigo-600" : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <BarChart3 className="w-5 h-5" />
            <span className="font-semibold hidden md:block">Gov Analytics</span>
          </button>
        </div>

        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-900 rounded-2xl p-4 text-white hidden md:block">
            <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mb-2">Emergency Hotline</p>
            <p className="text-lg font-bold">102 / 108</p>
            <button className="mt-3 w-full py-2 bg-rose-600 hover:bg-rose-700 rounded-lg text-sm font-bold transition-colors">
              Call Ambulance
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="sm:ml-20 md:ml-64 p-4 md:p-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              {view === 'citizen' ? "Citizen Health Portal" : 
               view === 'admin' ? "Hospital Command Center" : 
               "National Health Analytics"}
            </h1>
            <p className="text-slate-500 font-medium">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden lg:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search hospitals, doctors..." 
                className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl w-64 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200">
              <button className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
                <ShieldAlert className="w-5 h-5 text-slate-600" />
              </button>
              <div className="w-px h-6 bg-slate-200" />
              <div className="flex items-center gap-2 px-2">
                <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs">JD</div>
                <span className="text-sm font-bold hidden xl:block">John Doe</span>
              </div>
            </div>
          </div>
        </header>

        {/* View Content */}
        <AnimatePresence mode="wait">
          {view === 'citizen' && (
            <motion.div 
              key="citizen"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Quick Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div 
                  onClick={() => setIsTriageOpen(true)}
                  className="bg-indigo-600 p-8 rounded-3xl text-white cursor-pointer hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 group"
                >
                  <Stethoscope className="w-12 h-12 mb-6 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">AI Symptom Checker</h3>
                  <p className="text-indigo-100 mb-6">Analyze symptoms and get instant triage recommendations.</p>
                  <div className="flex items-center gap-2 font-bold text-sm">
                    Start Assessment <ChevronRight className="w-4 h-4" />
                  </div>
                </div>

                <div 
                  onClick={handleEmergency}
                  className="bg-rose-600 p-8 rounded-3xl text-white cursor-pointer hover:bg-rose-700 transition-all shadow-lg shadow-rose-200 group"
                >
                  <ShieldAlert className="w-12 h-12 mb-6 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">Emergency SOS</h3>
                  <p className="text-rose-100 mb-6">Immediate life-risk alert. Notifies nearest hospital and ambulance.</p>
                  <div className="flex items-center gap-2 font-bold text-sm">
                    Trigger SOS <ChevronRight className="w-4 h-4" />
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-slate-200 group">
                  <Clock className="w-12 h-12 mb-6 text-indigo-600 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">Live Queue Status</h3>
                  <p className="text-slate-500 mb-6">Track your position and estimated wait time in real-time.</p>
                  <div className="flex items-center gap-2 font-bold text-sm text-indigo-600">
                    View My Queue <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Hospital Selection & Info */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-bold">Nearby Smart Hospitals</h3>
                      <button className="text-indigo-600 font-bold text-sm hover:underline">View Map</button>
                    </div>
                    <div className="space-y-4">
                      {hospitals.map(h => (
                        <div 
                          key={h.id}
                          onClick={() => setSelectedHospital(h)}
                          className={cn(
                            "p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between",
                            selectedHospital?.id === h.id ? "border-indigo-600 bg-indigo-50/50" : "border-slate-100 hover:border-slate-200"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white rounded-xl border border-slate-200 flex items-center justify-center">
                              <Hospital className="w-6 h-6 text-indigo-600" />
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900">{h.name}</h4>
                              <p className="text-sm text-slate-500 flex items-center gap-1">
                                <MapPin className="w-3 h-3" /> {h.location}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center gap-4">
                              <div className="text-center">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Beds</p>
                                <p className="font-bold text-emerald-600">{h.available_beds}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">ICU</p>
                                <p className="font-bold text-rose-600">{h.available_icu}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-slate-900 rounded-3xl p-8 text-white">
                    <h3 className="text-xl font-bold mb-6">Your Health ID</h3>
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
                        <User className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="font-bold text-lg">John Doe</p>
                        <p className="text-slate-400 text-sm">ABHA: 12-3456-7890</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center py-3 border-b border-white/10">
                        <span className="text-slate-400 text-sm">Blood Group</span>
                        <span className="font-bold">O+ Positive</span>
                      </div>
                      <div className="flex justify-between items-center py-3 border-b border-white/10">
                        <span className="text-slate-400 text-sm">Last Visit</span>
                        <span className="font-bold">12 Oct 2025</span>
                      </div>
                      <div className="flex justify-between items-center py-3">
                        <span className="text-slate-400 text-sm">Allergies</span>
                        <span className="font-bold text-rose-400">Penicillin</span>
                      </div>
                    </div>
                    <button className="w-full mt-8 py-4 bg-white/10 hover:bg-white/20 rounded-2xl font-bold transition-all">
                      View Digital Records
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'admin' && (
            <motion.div 
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  title="Total Patients" 
                  value={stats?.total_patients?.count || 0} 
                  icon={Users} 
                  color="bg-indigo-600" 
                  trend={12} 
                />
                <StatCard 
                  title="Emergency Alerts" 
                  value={stats?.emergency_cases?.count || 0} 
                  icon={AlertCircle} 
                  color="bg-rose-600" 
                  trend={-5} 
                />
                <StatCard 
                  title="Bed Occupancy" 
                  value={`${Math.round(stats?.bed_occupancy?.rate || 0)}%`} 
                  icon={Hospital} 
                  color="bg-emerald-600" 
                  trend={2} 
                />
                <StatCard 
                  title="Avg. Wait Time" 
                  value="24m" 
                  icon={Clock} 
                  color="bg-amber-600" 
                  trend={-15} 
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Queue Management */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="text-xl font-bold">Live Patient Queue</h3>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 bg-rose-100 text-rose-600 rounded-full text-xs font-bold">3 Critical</span>
                      <span className="px-3 py-1 bg-amber-100 text-amber-600 rounded-full text-xs font-bold">8 High</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                          <th className="px-6 py-4">Patient</th>
                          <th className="px-6 py-4">Severity</th>
                          <th className="px-6 py-4">Department</th>
                          <th className="px-6 py-4">Wait Time</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {queue.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4">
                              <p className="font-bold text-slate-900">{p.patient_name}</p>
                              <p className="text-xs text-slate-500 truncate max-w-[150px]">{p.symptoms}</p>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden w-16">
                                  <div 
                                    className={cn(
                                      "h-full",
                                      p.severity_score >= 8 ? "bg-rose-500" :
                                      p.severity_score >= 5 ? "bg-amber-500" :
                                      "bg-emerald-500"
                                    )}
                                    style={{ width: `${p.severity_score * 10}%` }}
                                  />
                                </div>
                                <span className="text-xs font-bold">{p.severity_score}/10</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                                {p.department}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className="text-sm font-medium text-slate-600">
                                {Math.floor((new Date().getTime() - new Date(p.joined_at).getTime()) / 60000)}m
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={cn(
                                "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                                p.status === 'emergency' ? "bg-rose-100 text-rose-600" : "bg-indigo-100 text-indigo-600"
                              )}>
                                {p.status}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <button className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-all">
                                <ChevronRight className="w-4 h-4 text-slate-400" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Resource Monitoring */}
                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200">
                    <h3 className="text-xl font-bold mb-6">Resource Allocation</h3>
                    <div className="space-y-6">
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-bold text-slate-600">ICU Beds</span>
                          <span className="text-sm font-bold text-rose-600">12 / 150</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-rose-500 h-full w-[92%]" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-bold text-slate-600">Ventilators</span>
                          <span className="text-sm font-bold text-amber-600">45 / 200</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full w-[77.5%]" />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm font-bold text-slate-600">General Beds</span>
                          <span className="text-sm font-bold text-emerald-600">840 / 2500</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full w-[66%]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-indigo-900 p-6 rounded-3xl text-white">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Activity className="w-5 h-5" /> AI Insights
                    </h3>
                    <p className="text-indigo-200 text-sm mb-6">
                      "Peak hour predicted in 45 minutes. Recommend shifting 2 junior doctors from General OPD to Emergency triage."
                    </p>
                    <button className="w-full py-3 bg-white text-indigo-900 rounded-xl font-bold text-sm hover:bg-indigo-50 transition-colors">
                      Apply Optimization
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'analytics' && (
            <motion.div 
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-3xl border border-slate-200">
                  <h3 className="text-xl font-bold mb-8">National Patient Flow Trends</h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={[
                        { name: 'Mon', count: 4000 },
                        { name: 'Tue', count: 3000 },
                        { name: 'Wed', count: 2000 },
                        { name: 'Thu', count: 2780 },
                        { name: 'Fri', count: 1890 },
                        { name: 'Sat', count: 2390 },
                        { name: 'Sun', count: 3490 },
                      ]}>
                        <defs>
                          <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-slate-200">
                  <h3 className="text-xl font-bold mb-8">Disease Outbreak Detection</h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { name: 'Flu', cases: 120, risk: 'High' },
                        { name: 'Dengue', cases: 45, risk: 'Medium' },
                        { name: 'Covid', cases: 15, risk: 'Low' },
                        { name: 'Malaria', cases: 80, risk: 'High' },
                        { name: 'Typhoid', cases: 30, risk: 'Low' },
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="cases" radius={[4, 4, 0, 0]}>
                          { [120, 45, 15, 80, 30].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry > 70 ? '#f43f5e' : entry > 40 ? '#f59e0b' : '#10b981'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900 p-8 rounded-3xl text-white">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div>
                    <h3 className="text-2xl font-bold mb-2">AI Outbreak Alert</h3>
                    <p className="text-slate-400">Anomalous increase in respiratory symptoms detected in North Delhi region.</p>
                  </div>
                  <div className="flex gap-4">
                    <button className="px-6 py-3 bg-rose-600 hover:bg-rose-700 rounded-xl font-bold transition-colors">
                      Issue Public Alert
                    </button>
                    <button className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-colors">
                      View Detailed Map
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Triage Modal */}
      <TriageModal 
        isOpen={isTriageOpen} 
        onClose={() => setIsTriageOpen(false)} 
        onComplete={handleJoinQueue}
      />

      {/* Mobile Nav */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 p-2 flex sm:hidden justify-around z-50">
        <button onClick={() => setView('citizen')} className={cn("p-3 rounded-xl", view === 'citizen' ? "text-indigo-600 bg-indigo-50" : "text-slate-400")}>
          <User className="w-6 h-6" />
        </button>
        <button onClick={() => setView('admin')} className={cn("p-3 rounded-xl", view === 'admin' ? "text-indigo-600 bg-indigo-50" : "text-slate-400")}>
          <LayoutDashboard className="w-6 h-6" />
        </button>
        <button onClick={() => setView('analytics')} className={cn("p-3 rounded-xl", view === 'analytics' ? "text-indigo-600 bg-indigo-50" : "text-slate-400")}>
          <BarChart3 className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
