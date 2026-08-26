// supabase/functions/send-push/index.ts
// Deploy: supabase functions deploy send-push
// Requires SUPABASE_SERVICE_ROLE_KEY env var set in Supabase Dashboard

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
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. รับค่า Webhook Payload แบบใหม่ที่ Supabase ส่งมาให้
    const payload = await req.json() as {
      type: string;
      table: string;
      record: {
        user_id: string; // ชื่อคอลัมน์อ้างอิงตาม Database ของคุณ
        title: string;
        body?: string;
        message?: string;
      };
    };

    // 2. ดึงค่าออกมาจาก payload.record 
    const { user_id, title, body, message } = payload.record;

    // 3. กำหนดค่าให้ตัวแปร userId (เพื่อให้โค้ดบรรทัดล่างๆ ของคุณทำงานต่อได้โดยไม่ต้องแก้)
    const userId = user_id;

    if (!userId || !title || (!body && !message)) {
      return new Response(JSON.stringify({ error: 'Missing required fields: userId, title, message/body' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const finalMessage = body || message || '';

    // Initialize Supabase Client with Service Role Key (Bypass RLS)
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 1. Fetch push token from users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('push_token')
      .eq('user_id', userId)
      .single();

    if (userError || !userData?.push_token) {
      console.log(`No push token registered for user: ${userId}`);
      return new Response(JSON.stringify({
        success: false,
        message: `No push token found for user: ${userId}`
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const pushToken = userData.push_token;

    // 2. Check notification preferences (notify_all)
    const { data: prefData, error: prefError } = await supabase
      .from('notification_preferences')
      .select('notify_all')
      .eq('user_id', userId)
      .maybeSingle();

    if (prefError) {
      console.warn('Error fetching preferences:', prefError.message);
    }

    // Default to true if preference row is missing
    const notifyAll = prefData ? prefData.notify_all : true;

    if (!notifyAll) {
      console.log(`User ${userId} has disabled all notifications.`);
      return new Response(JSON.stringify({
        success: false,
        message: 'Push skipped: user disabled notifications'
      }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Deliver push notification via Expo Push API
    console.log(`Sending push notification to ${userId} with token ${pushToken}`);
    const expoResponse = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: pushToken,
        sound: 'default',
        title: title,
        body: finalMessage,
        data: { userId },
      }),
    });

    const expoResult = await expoResponse.json();
    console.log('Expo Push response:', expoResult);

    return new Response(JSON.stringify({
      success: true,
      expoResult
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('Edge Function send-push error:', msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
