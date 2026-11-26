import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { GeneratedDocument } from './supabase';

const VERIFY_BASE = import.meta.env.VITE_HRM_PORTAL_URL || 'https://hrm.hmorix.in';

export async function downloadOfficialDocumentPdf(doc: GeneratedDocument) {
  const verifyUrl = `${VERIFY_BASE}/verify/${doc.certificate_code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 140,
    color: { dark: '#0D0D0D', light: '#FFFFFF' }
  });

  if (doc.doc_type === 'internship_certificate') {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const w = pdf.internal.pageSize.getWidth();
    const h = pdf.internal.pageSize.getHeight();

    // Obsidian dark border + subtle header band
    pdf.setFillColor(13, 13, 13);
    pdf.rect(0, 0, w, h, 'F');

    // Outer Lime Frame
    pdf.setDrawColor(200, 255, 0);
    pdf.setLineWidth(1.2);
    pdf.rect(10, 10, w - 20, h - 20);
    pdf.setDrawColor(60, 60, 60);
    pdf.setLineWidth(0.4);
    pdf.rect(14, 14, w - 28, h - 28);

    // Top Brand Header
    pdf.setTextColor(200, 255, 0);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text('HMORIX TECHNOLOGIES • ENTERPRISE AI & SOFTWARE', 24, 28);

    pdf.setTextColor(180, 178, 172);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(9);
    pdf.text(`CERT ID: ${doc.certificate_code}`, w - 24, 28, { align: 'right' });

    // Title
    pdf.setTextColor(234, 232, 227);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(30);
    pdf.text('CERTIFICATE OF INTERNSHIP', w / 2, 54, { align: 'center' });

    pdf.setDrawColor(200, 255, 0);
    pdf.setLineWidth(0.8);
    pdf.line(w / 2 - 45, 60, w / 2 + 45, 60);

    // Body
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12);
    pdf.setTextColor(190, 188, 182);
    pdf.text('THIS IS TO PROUDLY CERTIFY THAT', w / 2, 76, { align: 'center' });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(26);
    pdf.setTextColor(200, 255, 0);
    pdf.text(doc.recipient_name.toUpperCase(), w / 2, 92, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(12.5);
    pdf.setTextColor(234, 232, 227);
    const periodText = `${doc.start_date || 'Start Date'} to ${doc.end_date || 'Completion Date'}`;
    const bodyLines = pdf.splitTextToSize(
      `has successfully completed an intensive ${doc.role_title} internship in the ${doc.department} division at HMorix Technologies (hmorix.in) from ${periodText} with a performance rating of "${doc.performance_grade || 'Outstanding'}".`,
      w - 72
    );
    pdf.text(bodyLines, w / 2, 108, { align: 'center' });

    if (doc.project_summary) {
      pdf.setFontSize(10.5);
      pdf.setTextColor(175, 173, 168);
      const projLines = pdf.splitTextToSize(`Key Contributions: ${doc.project_summary}`, w - 80);
      pdf.text(projLines, w / 2, 130, { align: 'center' });
    }

    // Signatures & QR
    pdf.setDrawColor(90, 90, 90);
    pdf.line(28, 170, 92, 170);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(234, 232, 227);
    pdf.text('Harsh Sharma', 60, 176, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(160, 158, 152);
    pdf.text('Founder & Managing Director, HMorix', 60, 182, { align: 'center' });

    pdf.line(w / 2 - 32, 170, w / 2 + 32, 170);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(234, 232, 227);
    pdf.text('HMorix Talent & HR', w / 2, 176, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(160, 158, 152);
    pdf.text(`Issued: ${new Date(doc.issued_at).toLocaleDateString()}`, w / 2, 182, { align: 'center' });

    // QR box
    pdf.setFillColor(255, 255, 255);
    pdf.rect(w - 58, 146, 30, 30, 'F');
    pdf.addImage(qrDataUrl, 'PNG', w - 57, 147, 28, 28);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(200, 255, 0);
    pdf.text('SCAN TO VERIFY', w - 43, 182, { align: 'center' });

    pdf.save(`${doc.certificate_code}-${doc.recipient_name.replace(/\s+/g, '_')}.pdf`);
    return;
  }

  // Portrait A4 Official Letter (Offer Letter, Experience Letter, Relieving, NDA, Appointment)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();

  // Letterhead banner
  pdf.setFillColor(13, 13, 13);
  pdf.rect(0, 0, w, 38, 'F');
  pdf.setFillColor(200, 255, 0);
  pdf.rect(0, 37, w, 1.5, 'F');

  pdf.setTextColor(200, 255, 0);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.text('HMORIX', 18, 19);

  pdf.setTextColor(234, 232, 227);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text('Enterprise AI Software • Web Engineering • Digital Transformation', 18, 27);
  pdf.text('Hathras, Uttar Pradesh 204101, India  |  support@hmorix.in  |  hmorix.in', 18, 32);

  const labelMap: Record<string, string> = {
    offer_letter: 'OFFICIAL OFFER LETTER',
    appointment_letter: 'APPOINTMENT LETTER',
    experience_letter: 'EXPERIENCE CERTIFICATE',
    relieving_letter: 'RELIEVING & CLEARANCE LETTER',
    nda: 'CONFIDENTIALITY & NDA AGREEMENT'
  };

  pdf.setTextColor(20, 20, 20);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.text(labelMap[doc.doc_type] || 'OFFICIAL HR DOCUMENT', 18, 56);

  pdf.setFont('courier', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(90, 90, 90);
  pdf.text(`Reference ID: ${doc.certificate_code}`, 18, 63);
  pdf.text(`Date of Issue: ${new Date(doc.issued_at).toLocaleDateString()}`, w - 18, 63, { align: 'right' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(25, 25, 25);
  pdf.text(`To,`, 18, 78);
  pdf.setFont('helvetica', 'bold');
  pdf.text(doc.recipient_name, 18, 84);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`${doc.recipient_email}`, 18, 90);

  let y = 104;
  const paragraphs: string[] = [];

  if (doc.doc_type === 'offer_letter' || doc.doc_type === 'appointment_letter') {
    paragraphs.push(
      `We are pleased to offer you the position of ${doc.role_title} in the ${doc.department} department at HMorix Technologies.`
    );
    paragraphs.push(
      `Your engagement commences on ${doc.start_date || 'TBD'}${doc.end_date ? ` and concludes on ${doc.end_date}` : ''}. Your compensation / stipend package is ${doc.stipend_or_ctc || 'as mutually agreed'}.`
    );
    paragraphs.push(
      `During your tenure, you will adhere to HMorix confidentiality, intellectual property, and engineering quality standards, and maintain regular attendance through the HMorix Workspace portal.`
    );
  } else if (doc.doc_type === 'experience_letter' || doc.doc_type === 'relieving_letter') {
    paragraphs.push(
      `This is to certify that ${doc.recipient_name} worked with HMorix Technologies as ${doc.role_title} (${doc.department}) from ${doc.start_date || 'Join Date'} to ${doc.end_date || 'Exit Date'}.`
    );
    paragraphs.push(
      `During their tenure, they demonstrated strong technical ownership, professionalism, and earned an overall performance evaluation of "${doc.performance_grade || 'Excellent'}".`
    );
    if (doc.project_summary) {
      paragraphs.push(`Primary Deliverables & Contributions: ${doc.project_summary}`);
    }
    paragraphs.push(
      `All company assets, codebases, and offboarding clearances have been duly handed over. We wish them great success in their future endeavors.`
    );
  } else {
    paragraphs.push(
      `This Mutual Non-Disclosure & Intellectual Property Assignment Agreement is entered between HMorix Technologies and ${doc.recipient_name} (${doc.role_title}).`
    );
    paragraphs.push(
      `All proprietary source code, AI workflows, client records, and internal tools created during the engagement remain the exclusive property of HMorix Technologies.`
    );
  }

  for (const p of paragraphs) {
    const wrapped = pdf.splitTextToSize(p, w - 36);
    pdf.text(wrapped, 18, y);
    y += wrapped.length * 6 + 6;
  }

  // Signature + QR
  pdf.setFont('helvetica', 'bold');
  pdf.text('Authorized Signatory', 18, 228);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Harsh Sharma — Founder, HMorix Technologies', 18, 235);
  pdf.text('HR & Talent Operations (hrm.hmorix.in)', 18, 241);

  pdf.addImage(qrDataUrl, 'PNG', w - 46, 215, 28, 28);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(7.5);
  pdf.text('Verify authenticity online', w - 32, 247, { align: 'center' });

  pdf.save(`${doc.certificate_code}-${doc.recipient_name.replace(/\s+/g, '_')}.pdf`);
}
