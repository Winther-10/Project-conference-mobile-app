// supabase/functions/deadline-warning/index.ts
// Deploy: supabase functions deploy deadline-warning

import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const now = new Date();
    const fortyEightHoursLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    console.log(`[deadline-warning] Checking at ${now.toISOString()}`);
    console.log(`[deadline-warning] Window: up to ${fortyEightHoursLater.toISOString()}`);

    // FIX 1: ลบ notification_preferences ออกจาก nested join
    // เหลือแค่ push_token จาก users เพราะ notification_preferences FK ชี้ไป auth.users
    // ทำให้ PostgREST traverse ไม่ได้ → crash HTTP 500
    const { data: assignments, error: fetchError } = await supabase
      .from('review_assignments')
      .select(`
        assignment_id,
        reviewer_id,
        deadline,
        status,
        paper_id,
        papers (
          paper_code,
          title_th,
          status
        ),
        users!review_assignments_reviewer_id_fkey (
          push_token
        )
      `)
      .neq('status', 'completed')
      // FIX 2: ลบ .gte('deadline', now) ออก
      // ครอบคลุม assignment ที่ deadline เลยไปแล้วแต่ยังไม่ complete ด้วย
      .lte('deadline', fortyEightHoursLater.toISOString());

    if (fetchError) {
      console.error('[deadline-warning] Fetch error:', fetchError.message);
      throw fetchError;
    }

    console.log(`[deadline-warning] Found ${assignments?.length || 0} pending assignments.`);
    const processed: { reviewerId: string; paperCode: string }[] = [];

    if (assignments && assignments.length > 0) {
      for (const assignment of assignments) {
        const reviewerId = assignment.reviewer_id;
        const paperId = assignment.paper_id;
        const paperCode = (assignment.papers as any)?.paper_code || 'N/A';
        const paperTitle = (assignment.papers as any)?.title_th || '';

        const hoursLeft = Math.max(0, Math.round(
          (new Date(assignment.deadline).getTime() - now.getTime()) / 3600000
        ));
        const isOverdue = hoursLeft === 0;
        const subtype = isOverdue ? 'deadline_overdue' : 'deadline_warning';

        // Duplicate check
        let alreadyNotified = false;

        if (isOverdue) {
          // If overdue, check if a notification with exact subtype was ever sent
          const { data: existingOverdue, error: notifError } = await supabase
            .from('notifications')
            .select('id')
            .eq('user_id', reviewerId)
            .eq('paper_id', paperId)
            .eq('notification_subtype', 'deadline_overdue');

          if (notifError) {
            console.error(`[deadline-warning] Overdue check error for ${paperCode}:`, notifError.message);
            continue;
          }

          if (existingOverdue && existingOverdue.length > 0) {
            alreadyNotified = true;
          }
        } else {
          // If not overdue, check if any warning notification was sent in the last 24 hours
          const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          const { data: existingWarning, error: notifError } = await supabase
            .from('notifications')
            .select('id')
            .eq('user_id', reviewerId)
            .eq('paper_id', paperId)
            .eq('notification_subtype', 'deadline_warning')
            .gte('created_at', yesterday.toISOString());

          if (notifError) {
            console.error(`[deadline-warning] Duplicate check error for ${paperCode}:`, notifError.message);
            continue;
          }

          if (existingWarning && existingWarning.length > 0) {
            alreadyNotified = true;
          }
        }

        if (alreadyNotified) {
          console.log(`[deadline-warning] Already notified for ${paperCode} (${subtype}). Skipping.`);
          continue;
        }

        // INSERT notification
        const title = isOverdue ? 'งานที่เกินกำหนดเวลาแล้ว' : 'ด่วน: งานใกล้หมดเวลา';
        const message = hoursLeft > 0
          ? `บทความ ${paperCode} เหลือเวลาประเมินอีก ${hoursLeft} ชั่วโมง`
          : `บทความ ${paperCode} เกินกำหนดการประเมินแล้ว กรุณาดำเนินการโดยด่วน`;

        const isPhase2 = (assignment.papers as any)?.status === 'accepted';
        const link = isPhase2 ? 'Phase2Assignments' : 'Phase1Assignments';
        const phase = isPhase2 ? 'phase2' : 'phase1';

        const { error: insertError } = await supabase
          .from('notifications')
          .insert({
            user_id: reviewerId,
            type: 'assignment',
            phase,
            title,
            message,
            is_urgent: true,
            paper_id: paperId,
            paper_title: paperTitle,
            link,
            notification_subtype: subtype,
          });

        if (insertError) {
          console.error(`[deadline-warning] Insert failed for ${reviewerId}:`, insertError.message);
          continue;
        }

        console.log(`[deadline-warning] ✅ Notification created for ${paperCode} → reviewer ${reviewerId}`);

        // FIX 3: Query notification_preferences แยกต่างหาก (ไม่ใช้ nested join)
        const { data: prefData } = await supabase
          .from('notification_preferences')
          .select('notify_all')
          .eq('user_id', reviewerId)
          .maybeSingle();

        // ถ้าไม่มี row → ถือว่า notify_all = true (default)
        const notifyAll = prefData?.notify_all ?? true;

        // Send Expo Push Notification (ถ้ามี token และเปิด notify_all)
        const pushToken = (assignment.users as any)?.push_token;

        if (pushToken && notifyAll) {
          console.log(`[deadline-warning] Sending push to reviewer ${reviewerId} for ${paperCode}`);
          try {
            await fetch('https://exp.host/--/api/v2/push/send', {
              method: 'POST',
              headers: {
                'Accept': 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                to: pushToken,
                sound: 'default',
                title,
                body: message,
                data: { userId: reviewerId, paperId },
              }),
            });
          } catch (pushErr) {
            console.error(`[deadline-warning] Push failed for ${reviewerId}:`, pushErr);
          }
        }

        processed.push({ reviewerId, paperCode });
      }
    }

    console.log(`[deadline-warning] Done. Processed: ${processed.length}`);
    return new Response(
      JSON.stringify({ success: true, processedCount: processed.length, processed }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    console.error('[deadline-warning] Fatal error:', msg);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
