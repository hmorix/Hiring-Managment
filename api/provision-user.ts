import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

function generatePassword(length = 12) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    return res.status(500).json({ error: 'Missing Supabase server credentials' });
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const { data: callerAuth, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !callerAuth.user) return res.status(401).json({ error: 'Invalid session' });

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', callerAuth.user.id)
      .single();

    if (!callerProfile || !['admin', 'hr'].includes(callerProfile.role)) {
      return res.status(403).json({ error: 'Only Admin or HR can provision accounts' });
    }

    const {
      applicationId,
      email,
      fullName,
      phone = '',
      role = 'intern',
      department = 'Engineering',
      designation = 'Software Engineering Intern',
      employmentType = 'intern',
      stipendOrCtc = '₹10,000 / month',
      joinDate,
      endDate,
      teamId = null,
      sendWelcomeEmail = true
    } = req.body || {};

    if (!email || !fullName) {
      return res.status(400).json({ error: 'Email and fullName are required' });
    }

    const tempPassword = generatePassword(12);
    const year = new Date().getFullYear();
    const employeeCode = `HMX-${year}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Create Auth user
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role,
        designation,
        employee_code: employeeCode
      }
    });

    if (createErr || !created.user) {
      return res.status(400).json({ error: createErr?.message || 'Failed to create Auth user' });
    }

    const newUserId = created.user.id;

    // Upsert full profile details
    await supabase.from('profiles').upsert({
      id: newUserId,
      email,
      full_name: fullName,
      phone,
      role,
      department,
      designation,
      employee_code: employeeCode,
      employment_type: employmentType,
      status: 'onboarding',
      join_date: joinDate || new Date().toISOString().slice(0, 10),
      end_date: endDate || null,
      stipend_or_ctc: stipendOrCtc,
      team_id: teamId || null
    });

    // Link application if provided
    if (applicationId) {
      await supabase
        .from('job_applications')
        .update({ stage: 'onboarded', converted_user_id: newUserId })
        .eq('id', applicationId);
    }

    // Auto-create Onboarding Checklist
    const defaultChecklist = [
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'Upload Profile Photo & Update Bio',
        description: 'Upload a professional headshot to HMorix Storage for your ID badge & certificate.'
      },
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'Submit Educational Qualification & College NOC',
        description: 'Upload degree marksheet / enrollment proof in the Qualification Vault.'
      },
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'Upload Government ID Proof (Aadhaar / PAN)',
        description: 'Required for HR compliance and stipend/payroll verification.'
      },
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'Acknowledge Offer Letter & NDA Policy',
        description: 'Review your generated Offer Letter and confidentiality agreement.'
      },
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'First Attendance Punch-In & Workspace Login',
        description: 'Log into team.hmorix.in and complete your first daily attendance check-in.'
      },
      {
        user_id: newUserId,
        phase: 'onboarding',
        title: 'Change Temporary Password & Secure Account',
        description: 'Visit /portal/edit-profile and replace your temporary password with a personal password.'
      }
    ];
    await supabase.from('onboarding_tasks').insert(defaultChecklist);

    // Auto-generate Offer Letter record
    const offerCode = `HMX-OFR-${year}-${Math.floor(1000 + Math.random() * 9000)}`;
    await supabase.from('generated_documents').insert({
      user_id: newUserId,
      doc_type: 'offer_letter',
      certificate_code: offerCode,
      recipient_name: fullName,
      recipient_email: email,
      role_title: designation,
      department,
      start_date: joinDate || new Date().toISOString().slice(0, 10),
      end_date: endDate || null,
      stipend_or_ctc: stipendOrCtc,
      issued_by: callerAuth.user.id,
      email_sent: false
    });

    // Send Welcome & Login Credentials email via SMTP
    let emailStatus: 'sent' | 'skipped' | 'failed' = 'skipped';
    let emailError = '';

    if (sendWelcomeEmail) {
      const { data: settings } = await supabase
        .from('system_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();

      const smtpHost = settings?.smtp_host || process.env.SMTP_HOST || 'smtp.gmail.com';
      const smtpPort = Number(settings?.smtp_port || process.env.SMTP_PORT || 587);
      const smtpSecure = settings?.smtp_secure ?? process.env.SMTP_SECURE === 'true';
      const smtpUser = settings?.smtp_user || process.env.SMTP_USER;
      const smtpPass = settings?.smtp_pass || process.env.SMTP_PASS;
      const fromName = settings?.smtp_from_name || process.env.SMTP_FROM_NAME || 'HMorix Talent & HR';
      const fromEmail = settings?.smtp_from_email || process.env.SMTP_FROM_EMAIL || smtpUser || 'support@hmorix.in';
      const hrmUrl = settings?.hrm_portal_url || process.env.VITE_HRM_PORTAL_URL || 'https://hrm.hmorix.in';
      const teamUrl = settings?.employee_portal_url || process.env.VITE_EMPLOYEE_PORTAL_URL || 'https://team.hmorix.in';

      if (smtpUser && smtpPass) {
        try {
          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpSecure,
            auth: { user: smtpUser, pass: smtpPass }
          });

          const html = `
            <div style="background:#0D0D0D;color:#EAE8E3;font-family:Inter,Arial,sans-serif;padding:32px;border-radius:12px;max-width:620px;margin:0 auto;border:1px solid #262626;">
              <div style="border-bottom:1px solid #262626;padding-bottom:16px;margin-bottom:24px;">
                <span style="color:#C8FF00;font-family:monospace;font-size:12px;letter-spacing:2px;">HMORIX TECHNOLOGIES • ONBOARDING</span>
                <h1 style="margin:8px 0 0;font-size:24px;color:#EAE8E3;">Welcome to HMorix, ${fullName}!</h1>
              </div>
              <p style="line-height:1.6;color:#CFCBC4;">Your official HMorix account has been provisioned as <strong>${designation}</strong> (${department}). Your Offer Letter (<code>${offerCode}</code>) and onboarding checklist are now live.</p>
              <div style="background:#141414;border:1px solid #C8FF0044;border-radius:10px;padding:20px;margin:24px 0;">
                <p style="margin:0 0 8px;font-size:12px;color:#C8FF00;font-family:monospace;">YOUR LOGIN CREDENTIALS</p>
                <p style="margin:4px 0;"><strong>Employee / Intern ID:</strong> ${employeeCode}</p>
                <p style="margin:4px 0;"><strong>Login Email:</strong> ${email}</p>
                <p style="margin:4px 0;"><strong>Temporary Password:</strong> <code style="background:#1C1C1C;padding:3px 8px;border-radius:4px;color:#C8FF00;">${tempPassword}</code></p>
              </div>
              <p style="line-height:1.6;color:#CFCBC4;">Access your two HMorix portals:</p>
              <div style="margin:20px 0;">
                <a href="${hrmUrl}/login" style="display:inline-block;background:#C8FF00;color:#0D0D0D;font-weight:700;padding:12px 20px;border-radius:8px;text-decoration:none;margin-right:10px;">HRM &amp; Onboarding Portal</a>
                <a href="${teamUrl}/login" style="display:inline-block;background:#1C1C1C;color:#EAE8E3;border:1px solid #333;font-weight:600;padding:12px 20px;border-radius:8px;text-decoration:none;">Employee &amp; Team Workspace</a>
              </div>
              <p style="font-size:12px;color:#8E8B84;margin-top:28px;">Please change your password after your first sign-in. Need help? Contact support@hmorix.in.</p>
            </div>
          `;

          await transporter.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: email,
            subject: `Welcome to HMorix — Login Credentials & Offer Letter (${employeeCode})`,
            html
          });

          emailStatus = 'sent';
          await supabase.from('generated_documents').update({ email_sent: true }).eq('certificate_code', offerCode);
          await supabase.from('email_logs').insert({
            recipient_email: email,
            subject: `Welcome to HMorix — Login Credentials (${employeeCode})`,
            template_type: 'onboarding_credentials',
            status: 'sent',
            sent_by: callerAuth.user.id
          });
        } catch (smtpErr: unknown) {
          emailStatus = 'failed';
          emailError = smtpErr instanceof Error ? smtpErr.message : 'SMTP error';
          await supabase.from('email_logs').insert({
            recipient_email: email,
            subject: `Welcome to HMorix — Login Credentials (${employeeCode})`,
            template_type: 'onboarding_credentials',
            status: 'failed',
            error_message: emailError,
            sent_by: callerAuth.user.id
          });
        }
      } else {
        emailStatus = 'failed';
        emailError = 'SMTP not configured in Admin Settings';
      }
    }

    return res.status(200).json({
      ok: true,
      userId: newUserId,
      employeeCode,
      offerCode,
      tempPassword,
      emailStatus,
      emailError
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Provisioning failed';
    return res.status(500).json({ error: message });
  }
}
