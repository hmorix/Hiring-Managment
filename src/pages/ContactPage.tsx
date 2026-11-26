import { useState } from 'react';
import { CheckCircle2, Clock, Globe, Mail, MapPin, Send } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inquiryType, setInquiryType] = useState('internship');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('contact_inquiries').insert({
      name,
      email,
      phone,
      inquiry_type: inquiryType,
      subject,
      message
    });
    setLoading(false);
    if (!error) setSent(true);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-5 gap-10">
      <div className="lg:col-span-2 space-y-6">
        <div>
          <p className="font-mono text-xs text-lime uppercase tracking-widest mb-2">Get in Touch</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-cream">Contact HMorix HR</h1>
          <p className="text-cream/65 mt-3 text-sm leading-relaxed">
            Questions about internships, campus partnerships, certificate verification, or enterprise hiring? Reach out to our Hathras headquarters.
          </p>
        </div>

        <div className="space-y-4">
          <div className="hm-card p-4 flex items-start gap-3.5">
            <MapPin className="w-5 h-5 text-lime shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-semibold text-sm text-cream">Headquarters</div>
              <div className="text-xs text-cream/65 mt-0.5">Hathras, Uttar Pradesh 204101, India</div>
            </div>
          </div>
          <div className="hm-card p-4 flex items-start gap-3.5">
            <Mail className="w-5 h-5 text-lime shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-semibold text-sm text-cream">Official Email</div>
              <a href="mailto:support@hmorix.in" className="text-xs text-lime hover:underline mt-0.5 block">support@hmorix.in</a>
            </div>
          </div>
          <div className="hm-card p-4 flex items-start gap-3.5">
            <Clock className="w-5 h-5 text-lime shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-semibold text-sm text-cream">Office Hours</div>
              <div className="text-xs text-cream/65 mt-0.5">Monday – Saturday • 09:00 AM – 08:00 PM IST</div>
            </div>
          </div>
          <div className="hm-card p-4 flex items-start gap-3.5">
            <Globe className="w-5 h-5 text-lime shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-semibold text-sm text-cream">Official Domains</div>
              <div className="text-xs font-mono text-cream/65 mt-0.5">hmorix.in • hrm.hmorix.in • team.hmorix.in</div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-3 hm-card p-6 sm:p-8">
        {sent ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-lime mx-auto" />
            <h2 className="font-display text-2xl font-bold text-cream">Inquiry Submitted</h2>
            <p className="text-sm text-cream/65">Our HR &amp; Talent Operations team will reply to {email} shortly.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-xl font-bold text-cream mb-2">Send a Message</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="hm-input" />
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Email *</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="hm-input" />
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Phone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className="hm-input" />
              </div>
              <div>
                <label className="block text-xs font-mono text-cream/60 mb-1">Inquiry Type</label>
                <select value={inquiryType} onChange={(e) => setInquiryType(e.target.value)} className="hm-input">
                  <option value="internship">Internship Program</option>
                  <option value="hiring">Job / Hiring</option>
                  <option value="enterprise">Campus / Enterprise Partnership</option>
                  <option value="support">Certificate / HR Support</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono text-cream/60 mb-1">Subject *</label>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="hm-input" />
            </div>
            <div>
              <label className="block text-xs font-mono text-cream/60 mb-1">Message *</label>
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="hm-input" />
            </div>
            <button type="submit" disabled={loading} className="hm-btn-primary">
              <Send className="w-4 h-4" /> {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
