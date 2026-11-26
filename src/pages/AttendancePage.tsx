import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { supabase, type AttendanceLog } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function AttendancePage() {
  const { profile } = useAuth();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  // Leave request
  const [leaveType, setLeaveType] = useState('Casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    supabase
      .from('attendance_logs')
      .select('*')
      .eq('user_id', profile.id)
      .order('work_date', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        setLogs((data as AttendanceLog[]) || []);
        setLoading(false);
      });
  }, [profile]);

  const handleLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLeaveLoading(true);
    await supabase.from('leave_requests').insert({
      user_id: profile.id,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason
    });
    setLeaveLoading(false);
    setLeaveSubmitted(true);
  };

  const totalPresent = logs.filter((l) => l.status === 'present').length;
  const totalHours = logs.reduce((acc, l) => acc + (l.total_minutes || 0), 0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="font-mono text-xs text-lime uppercase tracking-widest mb-1">HMorix Attendance</p>
        <h1 className="font-display text-3xl font-bold text-cream">Attendance & Leave Management</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Days Present (last 30)', value: totalPresent, icon: CheckCircle2 },
          { label: 'Total Hours Logged', value: `${Math.floor(totalHours / 60)}h ${totalHours % 60}m`, icon: Clock },
          { label: 'Days Late', value: logs.filter(l => l.status === 'late').length, icon: Calendar },
          { label: 'Leaves Taken', value: logs.filter(l => l.status === 'on_leave').length, icon: XCircle },
        ].map((s) => (
          <div key={s.label} className="hm-card p-4 sm:p-5 flex items-start gap-3">
            <s.icon className="w-5 h-5 text-lime mt-0.5 shrink-0" />
            <div>
              <div className="text-xs font-mono text-cream/50">{s.label}</div>
              <div className="font-display text-xl font-bold text-cream mt-0.5">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        {/* Log Table */}
        <div className="md:col-span-3 hm-card overflow-hidden">
          <div className="px-5 py-4 border-b border-cream/10">
            <h2 className="font-display font-semibold text-cream">Recent Attendance Log</h2>
          </div>
          {loading ? (
            <p className="p-6 text-sm text-cream/60">Loading...</p>
          ) : logs.length === 0 ? (
            <p className="p-6 text-sm text-cream/60">No attendance records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-cream/10">
                    <th className="text-left p-3 font-mono text-xs text-cream/50">Date</th>
                    <th className="text-left p-3 font-mono text-xs text-cream/50">In</th>
                    <th className="text-left p-3 font-mono text-xs text-cream/50">Out</th>
                    <th className="text-left p-3 font-mono text-xs text-cream/50">Total</th>
                    <th className="text-left p-3 font-mono text-xs text-cream/50">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-cream/5 hover:bg-obsidian-3 transition">
                      <td className="p-3 font-mono text-xs text-cream/80">{log.work_date}</td>
                      <td className="p-3 font-mono text-xs text-cream/80">{new Date(log.punch_in).toLocaleTimeString()}</td>
                      <td className="p-3 font-mono text-xs text-cream/80">{log.punch_out ? new Date(log.punch_out).toLocaleTimeString() : '—'}</td>
                      <td className="p-3 font-mono text-xs text-cream/80">
                        {log.total_minutes ? `${Math.floor(log.total_minutes / 60)}h ${log.total_minutes % 60}m` : '—'}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono uppercase ${
                          log.status === 'present' ? 'bg-lime/15 text-lime' : 'bg-orange-500/15 text-orange-300'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Leave Request */}
        <div className="md:col-span-2 hm-card p-5">
          <h2 className="font-display font-semibold text-cream mb-4">Apply for Leave</h2>
          {leaveSubmitted ? (
            <div className="text-center py-6 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-lime mx-auto" />
              <p className="text-sm text-cream/70">Leave request submitted! Your team leader will review it.</p>
            </div>
          ) : (
            <form onSubmit={handleLeaveRequest} className="space-y-3">
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Leave Type</label>
                <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="hm-input">
                  <option>Casual</option>
                  <option>Sick</option>
                  <option>Academic/Exam</option>
                  <option>Unpaid</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-mono text-cream/60 mb-1">From</label>
                  <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="hm-input" />
                </div>
                <div>
                  <label className="block text-xs font-mono text-cream/60 mb-1">To</label>
                  <input required type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="hm-input" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Reason</label>
                <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="hm-input" />
              </div>
              <button type="submit" disabled={leaveLoading} className="hm-btn-primary w-full">
                {leaveLoading ? 'Submitting...' : 'Submit Leave Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
