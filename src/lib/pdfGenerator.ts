import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { GeneratedDocument } from './supabase';

const VERIFY_BASE = import.meta.env.VITE_HRM_PORTAL_URL || 'https://hrm.hmorix.in';

function drawHMorixShield(pdf: jsPDF, cx: number, cy: number, r: number) {
  // Hexagonal outer shield
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  pdf.setDrawColor(200, 255, 0);
  pdf.setLineWidth(0.7);
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % 6];
    pdf.line(x1, y1, x2, y2);
  }
  // Inner H monogram
  pdf.setLineWidth(0.9);
  const hw = r * 0.34;
  const hh = r * 0.42;
  pdf.line(cx - hw, cy - hh, cx - hw, cy + hh);
  pdf.line(cx + hw, cy - hh, cx + hw, cy + hh);
  pdf.line(cx - hw, cy, cx + hw, cy);
}

function drawCornerBrackets(pdf: jsPDF, x: number, y: number, w: number, h: number, len = 8) {
  pdf.setDrawColor(200, 255, 0);
  pdf.setLineWidth(1.1);
  // Top-left
  pdf.line(x, y + len, x, y);
  pdf.line(x, y, x + len, y);
  // Top-right
  pdf.line(x + w - len, y, x + w, y);
  pdf.line(x + w, y, x + w, y + len);
  // Bottom-left
  pdf.line(x, y + h - len, x, y + h);
  pdf.line(x, y + h, x + len, y + h);
  // Bottom-right
  pdf.line(x + w - len, y + h, x + w, y + h);
  pdf.line(x + w, y + h - len, x + w, y + h);
}

function drawOfficialSeal(pdf: jsPDF, cx: number, cy: number, r: number, year: string) {
  pdf.setDrawColor(200, 255, 0);
  pdf.setLineWidth(0.6);
  pdf.circle(cx, cy, r);
  pdf.setLineWidth(0.25);
  pdf.circle(cx, cy, r - 2.2);

  pdf.setTextColor(200, 255, 0);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.5);
  pdf.text('HMORIX', cx, cy - 3.5, { align: 'center' });
  pdf.setFontSize(5.5);
  pdf.text('VERIFIED', cx, cy + 0.8, { align: 'center' });
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(5.5);
  pdf.text(year, cx, cy + 5, { align: 'center' });
}

export async function downloadOfficialDocumentPdf(doc: GeneratedDocument) {
  const verifyUrl = `${VERIFY_BASE}/verify/${doc.certificate_code}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    margin: 1,
    width: 180,
    color: { dark: '#0D0D0D', light: '#FFFFFF' }
  });

  const issueYear = new Date(doc.issued_at || Date.now()).getFullYear().toString();
  const issuedDate = new Date(doc.issued_at || Date.now()).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  if (doc.doc_type === 'internship_certificate') {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const w = pdf.internal.pageSize.getWidth();
    const h = pdf.internal.pageSize.getHeight();

    // Deep obsidian background
    pdf.setFillColor(13, 13, 13);
    pdf.rect(0, 0, w, h, 'F');

    // Subtle inner card surface
    pdf.setFillColor(18, 18, 18);
    pdf.rect(12, 12, w - 24, h - 24, 'F');

    // Architectural double border + corner brackets
    pdf.setDrawColor(42, 42, 42);
    pdf.setLineWidth(0.5);
    pdf.rect(10, 10, w - 20, h - 20);
    pdf.setDrawColor(65, 65, 65);
    pdf.setLineWidth(0.25);
    pdf.rect(14, 14, w - 28, h - 28);
    drawCornerBrackets(pdf, 10, 10, w - 20, h - 20, 10);

    // Top Header: Vector Shield + Brand + Certificate ID Pill
    drawHMorixShield(pdf, 26, 26, 6.5);
    pdf.setTextColor(234, 232, 227);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('HMORIX', 36, 25);
    pdf.setFillColor(200, 255, 0);
    pdf.roundedRect(57, 20.5, 9, 5.5, 1, 1, 'F');
    pdf.setTextColor(13, 13, 13);
    pdf.setFontSize(7.5);
    pdf.text('.IN', 61.5, 24.3, { align: 'center' });

    pdf.setTextColor(150, 148, 142);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(7.5);
    pdf.text('ENTERPRISE AI & SOFTWARE ENGINEERING', 36, 30.2);

    // Right Certificate ID Pill
    pdf.setFillColor(26, 26, 26);
    pdf.setDrawColor(200, 255, 0);
    pdf.setLineWidth(0.35);
    pdf.roundedRect(w - 86, 20, 64, 11, 2, 2, 'FD');
    pdf.setTextColor(200, 255, 0);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8);
    pdf.text(doc.certificate_code, w - 54, 26.8, { align: 'center' });

    // Eyebrow & Main Title
    pdf.setTextColor(200, 255, 0);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(8.5);
    pdf.text('OFFICIAL VERIFIED CREDENTIAL', w / 2, 46, { align: 'center' });

    pdf.setTextColor(234, 232, 227);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(28);
    pdf.text('CERTIFICATE OF INTERNSHIP', w / 2, 57, { align: 'center' });

    pdf.setDrawColor(200, 255, 0);
    pdf.setLineWidth(0.7);
    pdf.line(w / 2 - 36, 61.5, w / 2 + 36, 61.5);

    // Recipient Block
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.5);
    pdf.setTextColor(170, 168, 162);
    pdf.text('THIS IS PROUDLY PRESENTED TO', w / 2, 72, { align: 'center' });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(26);
    pdf.setTextColor(200, 255, 0);
    pdf.text(doc.recipient_name.toUpperCase(), w / 2, 85, { align: 'center' });

    // Narrative
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(225, 223, 218);
    const periodText = `${doc.start_date || 'Start Date'} to ${doc.end_date || 'Completion Date'}`;
    const bodyLines = pdf.splitTextToSize(
      `for successfully completing an intensive ${doc.role_title} internship in the ${doc.department} division at HMorix Technologies (hmorix.in) from ${periodText}, demonstrating exemplary technical ownership and engineering discipline.`,
      w - 76
    );
    pdf.text(bodyLines, w / 2, 96, { align: 'center' });

    // 3 Metadata Cards
    const cardY = 113;
    const cardW = 74;
    const gap = 8;
    const startX = (w - (cardW * 3 + gap * 2)) / 2;
    const cards = [
      { label: 'ROLE & TRACK', value: doc.role_title || 'Intern' },
      { label: 'DEPARTMENT', value: doc.department || 'Engineering' },
      { label: 'PERFORMANCE RATING', value: doc.performance_grade || 'Outstanding' }
    ];
    cards.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gap);
      pdf.setFillColor(24, 24, 24);
      pdf.setDrawColor(48, 48, 48);
      pdf.setLineWidth(0.35);
      pdf.roundedRect(cx, cardY, cardW, 16, 2, 2, 'FD');
      pdf.setTextColor(145, 143, 138);
      pdf.setFont('courier', 'normal');
      pdf.setFontSize(7);
      pdf.text(c.label, cx + cardW / 2, cardY + 5.5, { align: 'center' });
      pdf.setTextColor(234, 232, 227);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.text(pdf.splitTextToSize(c.value, cardW - 6)[0], cx + cardW / 2, cardY + 11.8, { align: 'center' });
    });

    // Key Contributions box
    if (doc.project_summary) {
      pdf.setFillColor(22, 22, 22);
      pdf.setDrawColor(45, 45, 45);
      pdf.roundedRect(startX, 134, cardW * 3 + gap * 2, 17, 2, 2, 'FD');
      pdf.setFillColor(200, 255, 0);
      pdf.rect(startX, 134, 1.8, 17, 'F');
      pdf.setTextColor(200, 255, 0);
      pdf.setFont('courier', 'bold');
      pdf.setFontSize(7.5);
      pdf.text('KEY CONTRIBUTIONS & DELIVERABLES', startX + 6, 140);
      pdf.setTextColor(210, 208, 202);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      const projLines = pdf.splitTextToSize(doc.project_summary, cardW * 3 + gap * 2 - 12);
      pdf.text(projLines.slice(0, 2), startX + 6, 145.5);
    }

    // Bottom Row: Signatory, Official Seal, QR Verification Card
    pdf.setDrawColor(75, 75, 75);
    pdf.setLineWidth(0.4);
    pdf.line(28, 173, 94, 173);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(234, 232, 227);
    pdf.text('Harsh Sharma', 61, 179, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(160, 158, 152);
    pdf.text('Founder & CEO, HMorix Technologies', 61, 184, { align: 'center' });

    // Center Seal + Issue Date
    drawOfficialSeal(pdf, w / 2, 166, 11.5, issueYear);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(175, 173, 168);
    pdf.text(`ISSUED: ${issuedDate}`, w / 2, 184, { align: 'center' });

    // Right QR Verification Box
    pdf.setFillColor(24, 24, 24);
    pdf.setDrawColor(55, 55, 55);
    pdf.roundedRect(w - 82, 153, 58, 34, 2, 2, 'FD');
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(w - 79, 156, 26, 26, 1.5, 1.5, 'F');
    pdf.addImage(qrDataUrl, 'PNG', w - 78, 157, 24, 24);

    pdf.setTextColor(200, 255, 0);
    pdf.setFont('courier', 'bold');
    pdf.setFontSize(7.5);
    pdf.text('SCAN TO VERIFY', w - 38.5, 164, { align: 'center' });
    pdf.setTextColor(195, 193, 188);
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(6.8);
    pdf.text('hrm.hmorix.in/verify', w - 38.5, 170, { align: 'center' });
    pdf.text(doc.certificate_code, w - 38.5, 175.5, { align: 'center' });

    pdf.save(`${doc.certificate_code}-${doc.recipient_name.replace(/\s+/g, '_')}.pdf`);
    return;
  }

  // Portrait A4 Official Letter (Offer Letter, Experience Letter, Relieving, NDA, Appointment)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();

  // Letterhead Banner
  pdf.setFillColor(13, 13, 13);
  pdf.rect(0, 0, w, 40, 'F');
  pdf.setFillColor(200, 255, 0);
  pdf.rect(0, 39, w, 1.5, 'F');

  drawHMorixShield(pdf, 24, 19, 6.2);
  pdf.setTextColor(234, 232, 227);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('HMORIX', 34, 19.5);
  pdf.setFillColor(200, 255, 0);
  pdf.roundedRect(62, 14, 9, 5.5, 1, 1, 'F');
  pdf.setTextColor(13, 13, 13);
  pdf.setFontSize(7.5);
  pdf.text('.IN', 66.5, 17.8, { align: 'center' });

  pdf.setTextColor(190, 188, 182);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.text('Enterprise AI Software  •  Web & Mobile Engineering  •  Digital Transformation', 34, 26.5);
  pdf.text('Hathras, Uttar Pradesh 204101, India  |  support@hmorix.in  |  https://hmorix.in', 34, 32);

  const labelMap: Record<string, string> = {
    offer_letter: 'OFFICIAL OFFER LETTER',
    appointment_letter: 'APPOINTMENT LETTER',
    experience_letter: 'EXPERIENCE CERTIFICATE',
    relieving_letter: 'RELIEVING & CLEARANCE LETTER',
    nda: 'CONFIDENTIALITY & NDA AGREEMENT'
  };

  // Document Title & Reference Strip
  pdf.setTextColor(18, 18, 18);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(16);
  pdf.text(labelMap[doc.doc_type] || 'OFFICIAL HR DOCUMENT', 18, 55);

  pdf.setFillColor(246, 246, 244);
  pdf.setDrawColor(220, 220, 216);
  pdf.roundedRect(18, 60, w - 36, 18, 2, 2, 'FD');

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 30, 30);
  pdf.text(`REF ID: ${doc.certificate_code}`, 23, 67);
  pdf.text(`DATE: ${issuedDate}`, w - 23, 67, { align: 'right' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(80, 80, 80);
  pdf.text(`Role: ${doc.role_title}  |  Department: ${doc.department}`, 23, 73.5);

  // Addressee
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  pdf.setTextColor(55, 55, 55);
  pdf.text('To,', 18, 90);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor(18, 18, 18);
  pdf.text(doc.recipient_name, 18, 96);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(90, 90, 90);
  pdf.text(doc.recipient_email, 18, 101.5);

  let y = 115;
  const paragraphs: string[] = [];

  if (doc.doc_type === 'offer_letter' || doc.doc_type === 'appointment_letter') {
    paragraphs.push(
      `We are pleased to extend this formal offer for the position of ${doc.role_title} in the ${doc.department} department at HMorix Technologies.`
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

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.8);
  pdf.setTextColor(32, 32, 32);
  for (const p of paragraphs) {
    const wrapped = pdf.splitTextToSize(p, w - 36);
    pdf.text(wrapped, 18, y);
    y += wrapped.length * 5.8 + 6;
  }

  // Footer Signature + QR Box
  pdf.setDrawColor(215, 215, 212);
  pdf.line(18, 222, w - 18, 222);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(18, 18, 18);
  pdf.text('Authorized Signatory', 18, 234);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.text('Harsh Sharma — Founder & CEO, HMorix Technologies', 18, 241);
  pdf.setTextColor(95, 95, 95);
  pdf.setFontSize(9);
  pdf.text('HR & Talent Operations  •  hrm.hmorix.in', 18, 247);

  pdf.setFillColor(246, 246, 244);
  pdf.setDrawColor(220, 220, 216);
  pdf.roundedRect(w - 50, 226, 32, 37, 2, 2, 'FD');
  pdf.addImage(qrDataUrl, 'PNG', w - 47.5, 228.5, 27, 27);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(6.5);
  pdf.setTextColor(40, 40, 40);
  pdf.text('VERIFY ONLINE', w - 34, 260, { align: 'center' });

  // Bottom obsidian bar
  pdf.setFillColor(13, 13, 13);
  pdf.rect(0, h - 10, w, 10, 'F');
  pdf.setTextColor(200, 255, 0);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(7.5);
  pdf.text(`HMorix Technologies Official Document  •  Verify at ${verifyUrl}`, w / 2, h - 3.8, { align: 'center' });

  pdf.save(`${doc.certificate_code}-${doc.recipient_name.replace(/\s+/g, '_')}.pdf`);
}

export interface PayslipInput {
  fullName: string;
  email: string;
  employeeCode: string;
  designation: string;
  department: string;
  stipendOrCtc: string;
  monthYear: string; // YYYY-MM
  daysPresent: number;
  halfDays: number;
  approvedLeaves: number;
  totalMinutes: number;
}

export async function downloadPayslipPdf(input: PayslipInput) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();

  // Letterhead
  pdf.setFillColor(13, 13, 13);
  pdf.rect(0, 0, w, 40, 'F');
  pdf.setFillColor(200, 255, 0);
  pdf.rect(0, 39, w, 1.5, 'F');

  drawHMorixShield(pdf, 24, 19, 6.2);
  pdf.setTextColor(234, 232, 227);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('HMORIX', 34, 19.5);
  pdf.setFillColor(200, 255, 0);
  pdf.roundedRect(62, 14, 9, 5.5, 1, 1, 'F');
  pdf.setTextColor(13, 13, 13);
  pdf.setFontSize(7.5);
  pdf.text('.IN', 66.5, 17.8, { align: 'center' });

  pdf.setTextColor(190, 188, 182);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.text('MONTHLY STIPEND & PAYROLL STATEMENT', 34, 26.5);
  pdf.text('Hathras, Uttar Pradesh 204101, India  |  support@hmorix.in', 34, 32);

  const [yr, mo] = input.monthYear.split('-');
  const monthLabel = new Date(Number(yr), Number(mo) - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });

  pdf.setTextColor(18, 18, 18);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  pdf.text(`PAYSLIP — ${monthLabel.toUpperCase()}`, 18, 55);

  pdf.setFont('courier', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(95, 95, 95);
  pdf.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, w - 18, 55, { align: 'right' });

  // Employee Details Box
  pdf.setFillColor(246, 246, 244);
  pdf.setDrawColor(220, 220, 216);
  pdf.roundedRect(18, 62, w - 36, 30, 2, 2, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(20, 20, 20);
  pdf.text(input.fullName, 24, 71);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(70, 70, 70);
  pdf.text(`Employee ID: ${input.employeeCode}`, 24, 78);
  pdf.text(`Email: ${input.email}`, 24, 84);

  pdf.text(`Designation: ${input.designation}`, w / 2 + 5, 71);
  pdf.text(`Department: ${input.department}`, w / 2 + 5, 78);
  pdf.text(`Package: ${input.stipendOrCtc || 'As Agreed'}`, w / 2 + 5, 84);

  // Attendance Summary
  const numericBase = parseFloat((input.stipendOrCtc || '0').replace(/[^0-9.]/g, '')) || 0;
  const effectiveDays = input.daysPresent + input.halfDays * 0.5 + input.approvedLeaves;
  const standardDays = 22;
  const ratio = numericBase > 0 ? Math.min(1, effectiveDays / standardDays) : 0;
  const netPayable = Math.round(numericBase * ratio);
  const hours = `${Math.floor(input.totalMinutes / 60)}h ${input.totalMinutes % 60}m`;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(18, 18, 18);
  pdf.text('Attendance & Earnings Breakdown', 18, 108);

  const rows = [
    ['Standard Working Days', `${standardDays} days`],
    ['Days Present (Full)', `${input.daysPresent} days`],
    ['Half Days', `${input.halfDays} days`],
    ['Approved Paid Leaves', `${input.approvedLeaves} days`],
    ['Effective Payable Days', `${effectiveDays} days`],
    ['Total Hours Logged', hours],
    ['Base Monthly Stipend / CTC', numericBase > 0 ? `INR ${numericBase.toLocaleString('en-IN')}` : input.stipendOrCtc || '—'],
  ];

  let y = 115;
  rows.forEach(([k, v], idx) => {
    if (idx % 2 === 0) {
      pdf.setFillColor(249, 249, 247);
      pdf.rect(18, y - 5, w - 36, 9, 'F');
    }
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(55, 55, 55);
    pdf.text(k, 23, y + 1);
    pdf.setFont('courier', 'bold');
    pdf.setTextColor(20, 20, 20);
    pdf.text(v, w - 23, y + 1, { align: 'right' });
    y += 9;
  });

  // Net Payable Highlight Box
  pdf.setFillColor(13, 13, 13);
  pdf.roundedRect(18, y + 6, w - 36, 20, 2, 2, 'F');
  pdf.setTextColor(200, 255, 0);
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(10);
  pdf.text('CALCULATED NET PAYABLE', 24, y + 18);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  pdf.text(
    numericBase > 0 ? `INR ${netPayable.toLocaleString('en-IN')}` : (input.stipendOrCtc || 'N/A'),
    w - 24,
    y + 18.5,
    { align: 'right' }
  );

  // Footer note
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(110, 110, 110);
  pdf.text(
    'This is a system-generated statement based on verified HMorix Attendance Logs (hrm.hmorix.in).',
    w / 2,
    h - 20,
    { align: 'center' }
  );

  pdf.setFillColor(13, 13, 13);
  pdf.rect(0, h - 10, w, 10, 'F');
  pdf.setTextColor(200, 255, 0);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(7.5);
  pdf.text(`HMorix Technologies Payroll Statement  •  ${input.employeeCode}  •  ${monthLabel}`, w / 2, h - 3.8, { align: 'center' });

  pdf.save(`Payslip-${input.employeeCode}-${input.monthYear}.pdf`);
}
