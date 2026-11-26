import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment');
  }
  return createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabase = getSupabaseAdmin();

    // Verify caller is authenticated Admin or HR
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Missing authorization token' });

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) return res.status(401).json({ error: 'Invalid session' });

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .single();

    if (!callerProfile || !['admin', 'hr'].includes(callerProfile.role)) {
      return res.status(403).json({ error: 'Admin or HR privileges required' });
    }

    const { to, subject, html, text, templateType = 'custom' } = req.body || {};
    if (!to || !subject || (!html && !text)) {
      return res.status(400).json({ error: 'Missing required fields: to, subject, html/text' });
    }

    // Load DB SMTP settings, fallback to env vars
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

    if (!smtpUser || !smtpPass) {
      await supabase.from('email_logs').insert({
        recipient_email: to,
        subject,
        template_type: templateType,
        status: 'failed',
        error_message: 'SMTP credentials not configured in Admin Settings or env',
        sent_by: userData.user.id
      });
      return res.status(400).json({
        error: 'SMTP credentials are not configured yet. Open Admin -> SMTP Settings to enter your Gmail address and App Password.'
      });
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user: smtpUser, pass: smtpPass }
    });

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      text: text || undefined,
      html: html || undefined
    });

    await supabase.from('email_logs').insert({
      recipient_email: to,
      subject,
      template_type: templateType,
      status: 'sent',
      sent_by: userData.user.id
    });

    return res.status(200).json({ ok: true, message: `Email sent to ${to}` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send email';
    return res.status(500).json({ error: message });
  }
}
