import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Download, XCircle, ChevronDown } from 'lucide-react';
import { supabase, type AttendanceLog } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { downloadPayslipPdf } from '../lib/pdfGenerator';

interface LeaveRequest {
  id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  created_at: string;
}

export function AttendancePage() {
  const { profile } = useAuth();
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'attendance' | 'leave'>('attendance');
  const [payslipMonth, setPayslipMonth] = useState(new Date().toISOString().slice(0, 7));

  // Leave form
  const [leaveType, setLeaveType] = useState('Casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [leaveSubmitted, setLeaveSubmitted] = useState(false);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [leaveError, setLeaveError] = useState('');

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    supabase.from('attendance_logs').select('*').eq('user_id', profile.id)
      .order('work_date', { ascending: false }).limit(60)
      .then(({ data }) => { setLogs((data as AttendanceLog[]) || []); setLoading(false); });

    supabase.from('leave_requests').select('*').eq('user_id', profile.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setLeaves((data as LeaveRequest[]) || []));
  }, [profile]);

  const handleLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setLeaveLoading(true);
    setLeaveError('');
    const { error } = await supabase.from('leave_requests').insert({
      user_id: profile.id,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason
    });
    setLeaveLoading(false);
    if (error) {
      setLeaveError(error.message);
    } else {
      setLeaveSubmitted(true);
      setReason(''); setStartDate(''); setEndDate('');
      // Refresh leave list
      supabase.from('leave_requests').select('*').eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .then(({ data }) => setLeaves((data as LeaveRequest[]) || []));
    }
  };

  const totalPresent = logs.filter((l) => l.status === 'present' || l.status === 'half_day').length;
  const totalHours = logs.reduce((acc, l) => acc + (l.total_minutes || 0), 0);
  const totalLate = logs.filter((l) => l.status === 'late').length;
  const totalLeave = leaves.filter((l) => l.status === 'approved').length;

  const statusChip = (s: string) => {
    const map: Record<string, string> = {
      present: 'bg-lime/15 text-lime border-lime/30',
      half_day: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
      late: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
      on_leave: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
      absent: 'bg-red-500/15 text-red-300 border-red-500/30',
      pending: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
      approved: 'bg-lime/15 text-lime border-lime/30',
      rejected: 'bg-red-500/15 text-red-300 border-red-500/30',
    };
    return `px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${map[s] || 'bg-cream/10 text-cream/60 border-cream/15'}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: '#C8FF00' }}>HMorix Attendance</p>
        <h1 className="font-display text-3xl font-bold" style={{ color: '#EAE8E3' }}>Attendance & Leave Management</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Days Present', value: totalPresent, icon: CheckCircle2 },
          { label: 'Hours Logged', value: `${Math.floor(totalHours / 60)}h ${totalHours % 60}m`, icon: Clock },
          { label: 'Days Late', value: totalLate, icon: ChevronDown },
          { label: 'Approved Leaves', value: totalLeave, icon: XCircle },
        ].map((s) => (
          <div key={s.label} className="hm-card p-4 sm:p-5 flex items-start gap-3">
            <s.icon className="w-5 h-5 mt-0.5 shrink-0" style={{ color: '#C8FF00' }} />
            <div>
              <div className="text-xs font-mono" style={{ color: 'rgba(234,232,227,0.5)' }}>{s.label}</div>
              <div className="font-display text-xl font-bold mt-0.5" style={{ color: '#EAE8E3' }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly Stipend / Payslip PDF Generator */}
      {profile && (
        <div className="hm-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-lime/25">
          <div>
            <div className="font-mono text-xs text-lime uppercase">Monthly Stipend / Payroll Slip</div>
            <div className="text-sm text-cream/70 mt-0.5">
              Download your official PDF statement calculated from verified attendance logs &amp; package ({profile.stipend_or_ctc || 'As Agreed'}).
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <input
              type="month"
              value={payslipMonth}
              onChange={(e) => setPayslipMonth(e.target.value)}
              className="hm-input !w-auto text-xs font-mono"
            />
            <button
              onClick={() => {
                const monthLogs = logs.filter((l) => l.work_date?.startsWith(payslipMonth));
                const daysPresent = monthLogs.filter((l) => l.status === 'present' || l.status === 'late').length;
                const halfDays = monthLogs.filter((l) => l.status === 'half_day').length;
                const approvedLeaves = leaves.filter((lv) => lv.status === 'approved' && lv.start_date?.startsWith(payslipMonth)).length;
                const totalMinutes = monthLogs.reduce((acc, l) => acc + (l.total_minutes || 0), 0);
                downloadPayslipPdf({
                  fullName: profile.full_name,
                  email: profile.email,
                  employeeCode: profile.employee_code,
                  designation: profile.designation,
                  department: profile.department,
                  stipendOrCtc: profile.stipend_or_ctc,
                  monthYear: payslipMonth,
                  daysPresent,
                  halfDays,
                  approvedLeaves,
                  totalMinutes
                });
              }}
              className="hm-btn-primary text-xs whitespace-nowrap"
            >
              <Download className="w-4 h-4" /> Download Payslip PDF
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b" style={{ borderColor: 'rgba(234,232,227,0.1)' }}>
        {[
          { key: 'attendance', label: 'Attendance Log', icon: Clock },
          { key: 'leave', label: 'Leave Requests', icon: Calendar },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key as typeof activeTab)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition ${
              activeTab === key ? 'bg-lime text-obsidian font-semibold' : 'text-cream/70 hover:text-cream'
            }`}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* ATTENDANCE TAB */}
      {activeTab === 'attendance' && (
        <div className="hm-card overflow-hidden">
          <div className="px-5 py-4 border-b" style={{ borderColor: 'rgba(234,232,227,0.1)' }}>
            <h2 className="font-display font-semibold" style={{ color: '#EAE8E3' }}>Recent Attendance Log</h2>
          </div>
          {loading ? (
            <p className="p-6 text-sm" style={{ color: 'rgba(234,232,227,0.6)' }}>Loading...</p>
          ) : logs.length === 0 ? (
            <p className="p-6 text-sm" style={{ color: 'rgba(234,232,227,0.6)' }}>No attendance records yet. Use Punch In from your portal.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(234,232,227,0.1)' }}>
                    {['Date', 'Punch In', 'Punch Out', 'Total', 'Mode', 'Status'].map((h) => (
                      <th key={h} className="text-left p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.5)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="transition" style={{ borderBottom: '1px solid rgba(234,232,227,0.05)' }}
                      onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.background = '#1C1C1C'}
                      onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.background = 'transparent'}>
                      <td className="p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.8)' }}>{log.work_date}</td>
                      <td className="p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.8)' }}>{new Date(log.punch_in).toLocaleTimeString()}</td>
                      <td className="p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.8)' }}>
                        {log.punch_out ? new Date(log.punch_out).toLocaleTimeString() : '—'}
                      </td>
                      <td className="p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.8)' }}>
                        {log.total_minutes ? `${Math.floor(log.total_minutes / 60)}h ${log.total_minutes % 60}m` : '—'}
                      </td>
                      <td className="p-3 font-mono text-xs" style={{ color: 'rgba(234,232,227,0.6)' }}>{log.work_mode}</td>
                      <td className="p-3"><span className={statusChip(log.status)}>{log.status.replace('_', ' ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* LEAVE TAB */}
      {activeTab === 'leave' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {/* Apply Form */}
          <div className="md:col-span-2 hm-card p-5 h-fit">
            <h2 className="font-display font-semibold mb-4" style={{ color: '#EAE8E3' }}>Apply for Leave</h2>
            {leaveSubmitted ? (
              <div className="text-center py-6 space-y-2">
                <CheckCircle2 className="w-10 h-10 mx-auto" style={{ color: '#C8FF00' }} />
                <p className="text-sm" style={{ color: 'rgba(234,232,227,0.7)' }}>Leave request submitted! Your team leader/HR will review it.</p>
                <button onClick={() => setLeaveSubmitted(false)} className="hm-btn-secondary text-xs">Apply Another</button>
              </div>
            ) : (
              <form onSubmit={handleLeaveRequest} className="space-y-3">
                {leaveError && (
                  <div className="p-2 rounded text-xs font-mono" style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5' }}>{leaveError}</div>
                )}
                <div>
                  <label className="block text-xs font-mono mb-1" style={{ color: 'rgba(234,232,227,0.6)' }}>Leave Type</label>
                  <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} className="hm-input">
                    <option>Casual</option><option>Sick</option><option>Academic/Exam</option><option>Unpaid</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-mono mb-1" style={{ color: 'rgba(234,232,227,0.6)' }}>From</label>
                    <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="hm-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-mono mb-1" style={{ color: 'rgba(234,232,227,0.6)' }}>To</label>
                    <input required type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="hm-input" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1" style={{ color: 'rgba(234,232,227,0.6)' }}>Reason *</label>
                  <textarea required rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="hm-input" placeholder="Brief reason for leave..." />
                </div>
                <button type="submit" disabled={leaveLoading} className="hm-btn-primary w-full">
                  {leaveLoading ? 'Submitting...' : 'Submit Leave Request'}
                </button>
              </form>
            )}
          </div>

          {/* Leave History */}
          <div className="md:col-span-3 hm-card overflow-hidden h-fit">
            <div className="px-5 py-4 border-b" style={{ borderColor: 'rgba(234,232,227,0.1)' }}>
              <h2 className="font-display font-semibold" style={{ color: '#EAE8E3' }}>Leave History</h2>
            </div>
            {leaves.length === 0 ? (
              <p className="p-6 text-sm" style={{ color: 'rgba(234,232,227,0.6)' }}>No leave requests submitted yet.</p>
            ) : (
              <div className="divide-y" style={{ borderColor: 'rgba(234,232,227,0.07)' }}>
                {leaves.map((leave) => (
                  <div key={leave.id} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono px-2 py-0.5 rounded"
                          style={{ background: 'rgba(200,255,0,0.1)', color: '#C8FF00' }}>{leave.leave_type}</span>
                        <span className={statusChip(leave.status)}>{leave.status}</span>
                      </div>
                      <div className="text-sm font-medium" style={{ color: '#EAE8E3' }}>
                        {leave.start_date} → {leave.end_date}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'rgba(234,232,227,0.6)' }}>{leave.reason}</div>
                    </div>
                    <div className="text-xs font-mono shrink-0" style={{ color: 'rgba(234,232,227,0.4)' }}>
                      {new Date(leave.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
