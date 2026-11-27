import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

// One-time bootstrap endpoint to create the very first Admin account
// Only succeeds when 0 admin profiles exist in the database.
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
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin');

    if ((count ?? 0) > 0) {
      return res.status(403).json({
        error: 'An Admin account already exists. Please sign in with your Admin credentials.'
      });
    }

    const { email, password, fullName = 'Harsh Sharma (Admin)' } = req.body || {};
    if (!email || !password || password.length < 6) {
      return res.status(400).json({ error: 'Valid email and password (6+ chars) required' });
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        role: 'admin',
        designation: 'Founder & HR Administrator',
        employee_code: 'HMX-ADMIN-001'
      }
    });

    if (error || !data.user) {
      return res.status(400).json({ error: error?.message || 'Failed to create admin user' });
    }

    const { error: profileErr } = await supabase.from('profiles').upsert({
      id: data.user.id,
      email,
      full_name: fullName,
      role: 'admin',
      department: 'Executive & HR',
      designation: 'Founder & HR Administrator',
      employee_code: 'HMX-ADMIN-001',
      employment_type: 'full_time',
      status: 'active'
    });

    if (profileErr) {
      return res.status(500).json({
        error: `Auth user created, but profiles table failed: ${profileErr.message}. Please run supabase/schema.sql in Supabase SQL Editor.`
      });
    }

    return res.status(200).json({ ok: true, message: 'Initial Admin account created. You can now sign in.' });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Bootstrap failed' });
  }
}
