// supabase/functions/invite-reviewer/index.ts
// Deploy: supabase functions deploy invite-reviewer
// Requires SUPABASE_SERVICE_ROLE_KEY env var set in Supabase Dashboard → Settings → Edge Functions

import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Only allow POST
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify the caller is authenticated as Admin (has valid JWT)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized: No auth header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Parse request body
    const { email, metadata } = await req.json() as {
      email: string;
      metadata?: {
        first_name_th?: string;
        last_name_th?: string;
        first_name_en?: string;
        last_name_en?: string;
        institution?: string;
        role?: string; // 'reviewer' | 'admin'
      };
    };

    if (!email || !email.includes('@')) {
      return new Response(JSON.stringify({ error: 'Invalid email address' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create Supabase admin client using SERVICE ROLE KEY (never expose this on client)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verify the caller is a real admin by checking their JWT role
    const callerClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user: callerUser }, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !callerUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check caller is admin (has admin role in users table)
    const { data: callerProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('user_id', callerUser.id)
      .single();

    if (!callerProfile || callerProfile.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Invite the user via Supabase Auth Admin API
    // The invitation email will contain a magic link → reviewer sets their own password
    const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      email,
      {
        redirectTo: 'exp://set-password', // Mobile deep link for Expo
        data: {
          role: metadata?.role ?? 'reviewer',
          first_name_th: metadata?.first_name_th ?? '',
          last_name_th: metadata?.last_name_th ?? '',
          first_name_en: metadata?.first_name_en ?? '',
          last_name_en: metadata?.last_name_en ?? '',
          institution: metadata?.institution ?? '',
        },
      }
    );

    if (inviteError) {
      // If user already exists, just update their metadata
      if (inviteError.message?.includes('already been registered')) {
        // If user already exists, check their current role and upgrade if safe
        const { data: existingUser } = await supabaseAdmin
          .from('users')
          .select('user_id, role')
          .eq('email', email)
          .single();

        if (existingUser && existingUser.role !== 'admin') {
          // Upgrade to reviewer (or requested role)
          await supabaseAdmin.from('users').update({
            role: metadata?.role ?? 'reviewer',
            first_name_th: metadata?.first_name_th || undefined,
            last_name_th: metadata?.last_name_th || undefined,
            institution: metadata?.institution || undefined,
          }).eq('user_id', existingUser.user_id);

          // Ensure reviewer_expertise exists
          if ((metadata?.role ?? 'reviewer') === 'reviewer') {
            const { data: updateData } = await supabaseAdmin
              .from('reviewer_expertise')
              .update({ can_evaluate_phase_2: false })
              .eq('user_id', existingUser.user_id)
              .select();
            
            if (!updateData || updateData.length === 0) {
              await supabaseAdmin.from('reviewer_expertise').insert({
                user_id: existingUser.user_id,
                can_evaluate_phase_2: false,
                tag_name: 'ทั่วไป',
              });
            }
          }

          return new Response(
            JSON.stringify({ 
              success: true, 
              message: 'อัปเกรดสถานะผู้ใช้งานเดิมเป็นกรรมการเรียบร้อยแล้ว',
              userId: existingUser.user_id 
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ 
            success: false, 
            message: 'อีเมลนี้มีในระบบแล้วและมีสิทธิ์ระดับสูง ไม่สามารถเปลี่ยนเป็นกรรมการได้โดยอัตโนมัติ',
            alreadyExists: true 
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw inviteError;
    }

    // Upsert into users table with reviewer role and profile data
    if (inviteData.user) {
      await supabaseAdmin.from('users').upsert({
        user_id: inviteData.user.id,
        email: email,
        role: metadata?.role ?? 'reviewer',
        first_name_th: metadata?.first_name_th ?? null,
        last_name_th: metadata?.last_name_th ?? null,
        first_name_en: metadata?.first_name_en ?? null,
        last_name_en: metadata?.last_name_en ?? null,
        institution: metadata?.institution ?? null,
        created_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

      // Also create reviewer_expertise entry if reviewer role
      if ((metadata?.role ?? 'reviewer') === 'reviewer') {
        const { data: updateData } = await supabaseAdmin
          .from('reviewer_expertise')
          .update({ can_evaluate_phase_2: false })
          .eq('user_id', inviteData.user.id)
          .select();
        
        if (!updateData || updateData.length === 0) {
          await supabaseAdmin.from('reviewer_expertise').insert({
            user_id: inviteData.user.id,
            can_evaluate_phase_2: false,
            tag_name: 'ทั่วไป',
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `ส่งคำเชิญไปยัง ${email} เรียบร้อยแล้ว — กรรมการจะได้รับอีเมลพร้อมลิงก์ตั้งรหัสผ่าน`,
        userId: inviteData.user?.id,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
