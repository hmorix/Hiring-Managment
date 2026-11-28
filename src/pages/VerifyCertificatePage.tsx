import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Award, CheckCircle2, Copy, Download, ExternalLink, Search, ShieldCheck, XCircle } from 'lucide-react';
import { supabase, type GeneratedDocument } from '../lib/supabase';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';
import { HMorixLogo } from '../components/HMorixLogo';

export function VerifyCertificatePage() {
  const { code: paramCode } = useParams();
  const [code, setCode] = useState(paramCode || '');
  const [doc, setDoc] = useState<GeneratedDocument | null>(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const verifyCode = async (target: string) => {
    if (!target.trim()) return;
    setLoading(true);
    setChecked(true);
    const { data } = await supabase
      .from('generated_documents')
      .select('*')
      .ilike('certificate_code', target.trim())
      .maybeSingle();
    setDoc((data as GeneratedDocument) || null);
    setLoading(false);
  };

  useEffect(() => {
    if (paramCode) verifyCode(paramCode);
  }, [paramCode]);

  const copyVerifyLink = () => {
    if (!doc) return;
    navigator.clipboard.writeText(`https://hrm.hmorix.in/verify/${doc.certificate_code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lime/10 border border-lime/30 text-lime font-mono text-xs mb-4">
          <ShieldCheck className="w-4 h-4" /> CRYPTOGRAPHIC CERTIFICATE REGISTRY
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-cream">Verify HMorix Document</h1>
        <p className="text-cream/65 mt-2">
          Verify any HMorix Internship Certificate, Offer Letter, or Experience Letter using its unique code (e.g. <code className="text-lime">HMX-CERT-2026-1042</code>).
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          verifyCode(code);
        }}
        className="flex flex-col sm:flex-row gap-3 mb-10 max-w-2xl mx-auto"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-cream/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="HMX-CERT-2026-XXXX"
            className="hm-input pl-10 font-mono"
          />
        </div>
        <button type="submit" disabled={loading} className="hm-btn-primary">
          {loading ? 'Verifying...' : 'Verify Authenticity'}
        </button>
      </form>

      {checked && !loading && !doc && (
        <div className="hm-card p-8 text-center border-red-500/30 max-w-2xl mx-auto">
          <XCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-cream">No Matching Record Found</h2>
          <p className="text-sm text-cream/65 mt-1">
            Certificate code <code className="text-red-300">{code}</code> is not registered in HMorix records.
          </p>
        </div>
      )}

      {doc && (
        <div
          className="relative rounded-2xl p-6 sm:p-10 space-y-8 overflow-hidden"
          style={{
            background: 'linear-gradient(145deg, #111111 0%, #161616 60%, rgba(200,255,0,0.04) 100%)',
            border: '1px solid rgba(200,255,0,0.35)',
            boxShadow: '0 24px 70px rgba(0,0,0,0.6)'
          }}
        >
          {/* Corner Brackets */}
          <span className="absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-lime/80 pointer-events-none" />
          <span className="absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-lime/80 pointer-events-none" />
          <span className="absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-lime/80 pointer-events-none" />
          <span className="absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-lime/80 pointer-events-none" />

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream/10 pb-6">
            <HMorixLogo size={32} subtitle="OFFICIAL VERIFIED REGISTRY" />
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lime/15 border border-lime/40 text-lime font-mono text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" /> AUTHENTIC &amp; VERIFIED
            </div>
          </div>

          {/* Recipient Spotlight */}
          <div className="text-center py-2 space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-lime">
              {doc.doc_type.replace(/_/g, ' ')}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-cream tracking-tight">
              {doc.recipient_name}
            </h2>
            <p className="text-sm text-cream/65 max-w-xl mx-auto">
              Issued by HMorix Technologies on{' '}
              <span className="text-cream font-medium">
                {new Date(doc.issued_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div className="p-4 rounded-xl bg-obsidian-2 border border-cream/10">
              <div className="font-mono text-[10px] text-cream/45 uppercase">Certificate ID</div>
              <div className="font-mono text-lime font-semibold mt-1 text-xs">{doc.certificate_code}</div>
            </div>
            <div className="p-4 rounded-xl bg-obsidian-2 border border-cream/10">
              <div className="font-mono text-[10px] text-cream/45 uppercase">Role &amp; Track</div>
              <div className="font-medium text-cream mt-1 text-xs">{doc.role_title}</div>
            </div>
            <div className="p-4 rounded-xl bg-obsidian-2 border border-cream/10">
              <div className="font-mono text-[10px] text-cream/45 uppercase">Department</div>
              <div className="font-medium text-cream mt-1 text-xs">{doc.department}</div>
            </div>
            <div className="p-4 rounded-xl bg-obsidian-2 border border-cream/10">
              <div className="font-mono text-[10px] text-cream/45 uppercase">Tenure &amp; Grade</div>
              <div className="font-medium text-cream mt-1 text-xs">
                {doc.start_date || '—'} → {doc.end_date || 'Present'} • {doc.performance_grade}
              </div>
            </div>
          </div>

          {doc.project_summary && (
            <div className="p-4 rounded-xl bg-obsidian-2 border-l-4 border-l-lime border border-cream/10 text-sm text-cream/85">
              <span className="font-mono text-[11px] text-lime uppercase block mb-1">Key Contributions &amp; Deliverables</span>
              {doc.project_summary}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-cream/10">
            <div className="flex items-center gap-2 text-xs font-mono text-cream/55">
              <Award className="w-4 h-4 text-lime" /> Signed by Harsh Sharma, Founder &amp; CEO
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={(() => {
                  const issued = new Date(doc.issued_at || Date.now());
                  const params = new URLSearchParams({
                    startTask: 'CERTIFICATION_NAME',
                    name: `${doc.role_title} (${doc.doc_type.replace(/_/g, ' ')})`,
                    organizationName: 'HMorix Technologies',
                    issueYear: String(issued.getFullYear()),
                    issueMonth: String(issued.getMonth() + 1),
                    certUrl: `https://hrm.hmorix.in/verify/${doc.certificate_code}`,
                    certId: doc.certificate_code
                  });
                  return `https://www.linkedin.com/profile/add?${params.toString()}`;
                })()}
                target="_blank"
                rel="noreferrer"
                className="hm-btn-secondary text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5 text-lime" /> Add to LinkedIn
              </a>
              <button onClick={copyVerifyLink} className="hm-btn-secondary text-xs">
                <Copy className="w-3.5 h-3.5 text-lime" /> {copied ? 'Link Copied!' : 'Copy Verify Link'}
              </button>
              <button onClick={() => downloadOfficialDocumentPdf(doc)} className="hm-btn-primary text-xs">
                <Download className="w-3.5 h-3.5" /> Download Executive PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
