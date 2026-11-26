import { useEffect, useState } from 'react';
import { Award, Download, Upload } from 'lucide-react';
import { supabase, uploadToBucket } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { downloadOfficialDocumentPdf } from '../lib/pdfGenerator';

interface UserDoc { id: string; doc_category: string; title: string; file_url: string; verification_status: string; created_at: string; }
interface GenDoc { id: string; doc_type: string; certificate_code: string; issued_at: string; performance_grade: string; role_title: string; }

export function DocumentsPage() {
  const { profile } = useAuth();
  const [userDocs, setUserDocs] = useState<UserDoc[]>([]);
  const [genDocs, setGenDocs] = useState<GenDoc[]>([]);
  const [category, setCategory] = useState('qualification');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!profile) return;
    supabase.from('user_documents').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
      .then(({ data }) => setUserDocs((data as UserDoc[]) || []));
    supabase.from('generated_documents').select('*').eq('user_id', profile.id).order('issued_at', { ascending: false })
      .then(({ data }) => setGenDocs((data as GenDoc[]) || []));
  }, [profile]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !file) return;
    setUploading(true);
    const { path, publicUrl } = await uploadToBucket('hmorix-documents', `users/${profile.id}`, file);
    await supabase.from('user_documents').insert({
      user_id: profile.id,
      doc_category: category,
      title: title || file.name,
      file_path: path,
      file_url: publicUrl,
      uploaded_by: profile.id
    });
    setUploading(false);
    setFile(null);
    setTitle('');
    // Refresh
    supabase.from('user_documents').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
      .then(({ data }) => setUserDocs((data as UserDoc[]) || []));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="font-mono text-xs text-lime uppercase tracking-widest mb-1">HMorix Document Vault</p>
        <h1 className="font-display text-3xl font-bold text-cream">My Documents & Certificates</h1>
      </div>

      {/* Upload Form */}
      <div className="hm-card p-6">
        <h2 className="font-display font-semibold text-cream mb-4 flex items-center gap-2"><Upload className="w-5 h-5 text-lime" /> Upload Document</h2>
        <form onSubmit={handleUpload} className="flex flex-col sm:flex-row gap-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="hm-input sm:w-48">
            <option value="qualification">Qualification</option>
            <option value="id_proof">ID Proof</option>
            <option value="resume">Resume</option>
            <option value="nda">NDA</option>
            <option value="other">Other</option>
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="hm-input flex-1" placeholder="Document Title (optional)" />
          <label className="hm-btn-secondary cursor-pointer !justify-start gap-2">
            <Upload className="w-4 h-4 text-lime" />
            {file ? file.name.slice(0, 20) + '...' : 'Choose File'}
            <input type="file" className="hidden" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <button type="submit" disabled={!file || uploading} className="hm-btn-primary whitespace-nowrap">
            {uploading ? 'Uploading...' : 'Upload to Vault'}
          </button>
        </form>
      </div>

      {/* My Uploaded Documents */}
      {userDocs.length > 0 && (
        <div>
          <h2 className="font-display font-semibold text-cream mb-3">Uploaded Documents</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userDocs.map((doc) => (
              <div key={doc.id} className="hm-card p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-lime capitalize mb-0.5">{doc.doc_category.replace('_', ' ')}</div>
                  <div className="font-medium text-sm text-cream">{doc.title}</div>
                  <div className="text-xs text-cream/55 mt-0.5">{new Date(doc.created_at).toLocaleDateString()}</div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    doc.verification_status === 'verified' ? 'bg-lime/15 text-lime border-lime/40' :
                    doc.verification_status === 'rejected' ? 'bg-red-500/15 text-red-300 border-red-500/40' :
                    'bg-yellow-500/15 text-yellow-300 border-yellow-500/40'
                  }`}>{doc.verification_status}</span>
                  <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs text-lime hover:underline flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" /> View
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Official Generated Docs */}
      {genDocs.length > 0 && (
        <div>
          <h2 className="font-display font-semibold text-cream mb-3 flex items-center gap-2">
            <Award className="w-5 h-5 text-lime" /> Official HMorix Documents
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {genDocs.map((doc) => (
              <div key={doc.id} className="hm-card hm-card-hover p-5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-lime capitalize mb-0.5">{doc.doc_type.replace(/_/g, ' ')}</div>
                  <div className="font-mono text-sm font-semibold text-cream">{doc.certificate_code}</div>
                  <div className="text-xs text-cream/55 mt-0.5">Issued: {new Date(doc.issued_at).toLocaleDateString()}</div>
                </div>
                <button
                  onClick={async () => {
                    const { data } = await supabase.from('generated_documents').select('*').eq('id', doc.id).single();
                    if (data) downloadOfficialDocumentPdf(data as Parameters<typeof downloadOfficialDocumentPdf>[0]);
                  }}
                  className="hm-btn-primary text-xs !py-1.5 !px-3"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
