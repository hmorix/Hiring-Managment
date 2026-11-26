import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Award, Download, Search, ShieldCheck, XCircle } from 'lucide-react';
import { supabase, type GeneratedDocument } from '../lib/supabase';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';

export function VerifyCertificatePage() {
  const { code: paramCode } = useParams();
  const [code, setCode] = useState(paramCode || '');
  const [doc, setDoc] = useState<GeneratedDocument | null>(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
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
        className="flex flex-col sm:flex-row gap-3 mb-10"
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
        <div className="hm-card p-8 text-center border-red-500/30">
          <XCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-cream">No Matching Record Found</h2>
          <p className="text-sm text-cream/65 mt-1">
            Certificate code <code className="text-red-300">{code}</code> is not registered in HMorix records.
          </p>
        </div>
      )}

      {doc && (
        <div className="hm-card p-6 sm:p-8 border-lime/40 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream/10 pb-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-lime/15 border border-lime/40 text-lime">
                <Award className="w-7 h-7" />
              </div>
              <div>
                <span className="font-mono text-xs text-lime uppercase">VERIFIED OFFICIAL RECORD</span>
                <h2 className="font-display text-2xl font-bold text-cream">{doc.recipient_name}</h2>
              </div>
            </div>
            <button onClick={() => downloadOfficialDocumentPdf(doc)} className="hm-btn-primary">
              <Download className="w-4 h-4" /> Download Verified PDF
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-lg bg-obsidian-3">
              <div className="font-mono text-[11px] text-cream/50">CERTIFICATE / DOC ID</div>
              <div className="font-mono text-lime font-semibold mt-0.5">{doc.certificate_code}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-obsidian-3">
              <div className="font-mono text-[11px] text-cream/50">DOCUMENT TYPE</div>
              <div className="font-medium text-cream capitalize mt-0.5">{doc.doc_type.replace('_', ' ')}</div>
            </div>
            <div className="p-3.5 rounded-lg bg-obsidian-3">
              <div className="font-mono text-[11px] text-cream/50">ROLE &amp; DEPARTMENT</div>
              <div className="font-medium text-cream mt-0.5">{doc.role_title} ({doc.department})</div>
            </div>
            <div className="p-3.5 rounded-lg bg-obsidian-3">
              <div className="font-mono text-[11px] text-cream/50">TENURE &amp; GRADE</div>
              <div className="font-medium text-cream mt-0.5">
                {doc.start_date || '—'} → {doc.end_date || 'Present'} • {doc.performance_grade}
              </div>
            </div>
          </div>

          {doc.project_summary && (
            <div className="p-4 rounded-xl bg-obsidian-3 border border-cream/10 text-sm text-cream/80">
              <span className="font-mono text-xs text-lime block mb-1">PROJECT &amp; PERFORMANCE SUMMARY</span>
              {doc.project_summary}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
