import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, CheckCircle2, Loader2, Save, User } from 'lucide-react';
import { supabase, uploadToBucket } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function ProfileEditPage() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setPhone(profile.phone || '');
    setDesignation(profile.designation || '');
    setDepartment(profile.department || '');
    setBio(profile.bio || '');
    setSkillsText((profile.skills || []).join(', '));
    setAvatarUrl(profile.avatar_url || '');
  }, [profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploadingAvatar(true);
    setMessage(null);
    try {
      const { publicUrl } = await uploadToBucket('hmorix-avatars', `avatars/${profile.id}`, file);
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', profile.id);
      if (error) throw error;
      setAvatarUrl(publicUrl);
      await refreshProfile();
      setMessage({ type: 'ok', text: 'Avatar updated successfully.' });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to upload avatar' });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMessage(null);
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          designation: designation.trim(),
          department: department.trim(),
          bio: bio.trim(),
          skills,
          avatar_url: avatarUrl
        })
        .eq('id', profile.id);
      if (error) throw error;
      await refreshProfile();
      setMessage({ type: 'ok', text: 'Profile saved successfully.' });
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save profile' });
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center font-mono text-sm text-cream/60">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/portal" className="inline-flex items-center gap-1.5 font-mono text-xs text-lime hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Portal
          </Link>
          <h1 className="font-display text-3xl font-bold text-cream">Edit Profile &amp; Avatar</h1>
          <p className="text-cream/60 text-sm mt-1">Keep your HMorix directory info, skills, and photo up to date.</p>
        </div>
      </div>

      {/* Avatar & Read-Only Identity */}
      <div className="hm-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="relative shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={profile.full_name}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-lime/40"
            />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-lime/15 border border-lime/40 flex items-center justify-center">
              <User className="w-10 h-10 text-lime" />
            </div>
          )}
          <label className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-lime text-obsidian cursor-pointer hover:brightness-110 transition shadow-lg">
            {uploadingAvatar ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploadingAvatar} />
          </label>
        </div>

        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <div className="font-mono text-cream/45 uppercase">Employee Code</div>
            <div className="font-mono text-lime font-semibold mt-0.5">{profile.employee_code}</div>
          </div>
          <div>
            <div className="font-mono text-cream/45 uppercase">Role</div>
            <div className="font-mono text-cream capitalize mt-0.5">{profile.role.replace('_', ' ')}</div>
          </div>
          <div>
            <div className="font-mono text-cream/45 uppercase">Join Date</div>
            <div className="font-mono text-cream mt-0.5">{profile.join_date}</div>
          </div>
          <div className="col-span-2 sm:col-span-3">
            <div className="font-mono text-cream/45 uppercase">Official Email (Read-only)</div>
            <div className="font-mono text-cream/80 mt-0.5">{profile.email}</div>
          </div>
        </div>
      </div>

      {/* Editable Form */}
      <form onSubmit={handleSave} className="hm-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Full Name *</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="hm-input"
              placeholder="Harsh Sharma"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Phone Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="hm-input"
              placeholder="+91 98765 43210"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Designation</label>
            <input
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="hm-input"
              placeholder="Software Engineering Intern"
            />
          </div>
          <div>
            <label className="block text-xs font-mono text-cream/60 mb-1">Department</label>
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="hm-input"
              placeholder="Engineering"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-cream/60 mb-1">Skills (comma-separated)</label>
          <input
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="hm-input"
            placeholder="React, TypeScript, Supabase, Node.js, AI Agents"
          />
        </div>

        <div>
          <label className="block text-xs font-mono text-cream/60 mb-1">Bio / About</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="hm-input"
            placeholder="Tell your team what you're building at HMorix..."
          />
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
              message.type === 'ok'
                ? 'bg-lime/15 text-lime border border-lime/40'
                : 'bg-red-500/15 text-red-300 border border-red-500/40'
            }`}
          >
            {message.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Link to="/portal" className="hm-btn-secondary">Cancel</Link>
          <button type="submit" disabled={saving} className="hm-btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </div>
      </form>
    </div>
  );
}
