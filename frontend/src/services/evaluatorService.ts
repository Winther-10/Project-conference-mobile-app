import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { normalizeEvaluationCriteria } from '../utils/constants';

// ข้อมูลโปรไฟล์ของกรรมการ
export interface EvaluatorProfile {
  id: string;
  name: string;
  title: string | null;
  title_en: string | null;
  first_name_th: string | null;
  last_name_th: string | null;
  first_name_en: string | null;
  last_name_en: string | null;
  email: string;
  institution: string | null;
  academic_position: string | null;
  phone: string | null;
  avatar_url: string | null;
  can_evaluate_phase_2: boolean;
  expertise_tags: string[];
}

export interface Phase1Scores {
  sig: number;
  meth: number;
  res: number;
  cla: number;
}

export interface StarRatings {
  creativity: number;
  methodology: number;
  usefulness: number;
  paper: number;
  presentation: number;
}

export const evaluatorService = {
  /**
   * ดึงข้อมูลโปรไฟล์ของกรรมการ รวมถึงเช็คว่าสามารถประเมิน Phase 2 ได้หรือไม่
   * อิงจากตาราง users ควบคู่กับ reviewer_expertise
   * @param userId ไอดีของ user
   */
  getEvaluatorProfile: async (userId: string): Promise<EvaluatorProfile | null> => {
    try {
      // ดึงข้อมูลผู้ใช้ พร้อมกับสิทธิ์จากตาราง expertise (มีการผูก Foreign Key ไว้)
      const { data, error } = await supabase
        .from('users')
        .select(`
          user_id,
          title,
          title_en,
          first_name_th,
          last_name_th,
          first_name_en,
          last_name_en,
          email,
          institution,
          academic_position,
          phone,
          avatar_url,
          reviewer_expertise (
            can_evaluate_phase_2,
            expertise_label
          )
        `)
        .eq('user_id', userId)
        .single();

      if (error || !data) {
        console.error('Error fetching evaluator profile:', error?.message);
        return null;
      }

      // เนื่องจากกรรมการ 1 คนอาจมีหลาย Expertise (หลายแถว) แต่อาจมีสิทธิ์ Phase 2 แค่บางอัน หรือผูกไว้รวมๆ กัน
      // เราเช็คว่ามีแถวไหนเลยไหมที่ can_evaluate_phase_2 เป็น true
      let canEvaluatePhase2 = false;
      let expertiseTags: string[] = [];
      if (data.reviewer_expertise && Array.isArray(data.reviewer_expertise)) {
        canEvaluatePhase2 = data.reviewer_expertise.some((exp: any) => exp.can_evaluate_phase_2 === true);
        expertiseTags = data.reviewer_expertise
          .map((exp: any) => exp.expertise_label)
          .filter((label: any) => label !== null && label !== undefined && label !== '');
      } else if (data.reviewer_expertise) {
        canEvaluatePhase2 = (data.reviewer_expertise as any).can_evaluate_phase_2 === true;
        const label = (data.reviewer_expertise as any).expertise_label;
        if (label) {
          expertiseTags.push(label);
        }
      }

      const fullNameTh = [
        data.title,
        data.first_name_th,
        data.last_name_th
      ].filter(Boolean).join(' ').trim();

      return {
        id: data.user_id,
        name: fullNameTh || `${data.first_name_th || ''} ${data.last_name_th || ''}`.trim() || data.email,
        title: data.title ?? null,
        title_en: data.title_en ?? null,
        first_name_th: data.first_name_th ?? null,
        last_name_th: data.last_name_th ?? null,
        first_name_en: data.first_name_en ?? null,
        last_name_en: data.last_name_en ?? null,
        email: data.email,
        institution: data.institution ?? null,
        academic_position: data.academic_position ?? null,
        phone: data.phone ?? null,
        avatar_url: data.avatar_url ?? null,
        can_evaluate_phase_2: canEvaluatePhase2,
        expertise_tags: expertiseTags
      };
    } catch (error) {
      console.error('getEvaluatorProfile Failed:', error);
      return null;
    }
  },

  /**
   * เช็คสิทธิ์ Phase 2 อย่างเดียว สำหรับหน้าที่ไม่ได้สน Profile ด้านอื่น
   */
  checkPhase2Eligibility: async (userId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('reviewer_expertise')
        .select('can_evaluate_phase_2')
        .eq('user_id', userId);

      if (error || !data || data.length === 0) return false;

      // ถ้ามีแถวใดแถวหนึ่งให้สิทธิ์ ถือว่ามีสิทธิ์เลย
      return data.some((row: any) => row.can_evaluate_phase_2 === true);
    } catch {
      return false;
    }
  },

  /**
   * Fetch Phase 1 Assignments (Incomplete tasks and joins papers data)
   * ดึงชื่อผู้ส่งและสถาบันจาก users table ผ่าน author_id FK
   */
  fetchPhase1Assignments: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select(`
        assignment_id,
        deadline,
        status,
        papers ( 
          paper_code, 
          title_th, 
          track, 
          file_url,
          pdf_url,
          docx_url,
          users!papers_author_id_fkey (
            first_name_th,
            last_name_th,
            institution
          )
        ) 
      `)
      .eq('reviewer_id', userId);

    if (error) throw error;
    // Sort: pending (status !== 'completed') first, then soonest deadline
    const sorted = (data || []).slice().sort((a: any, b: any) => {
      const aDone = a.status === 'completed';
      const bDone = b.status === 'completed';
      if (!aDone && bDone) return -1;
      if (aDone && !bDone) return 1;
      const dateA = a.deadline ? new Date(a.deadline).getTime() : Infinity;
      const dateB = b.deadline ? new Date(b.deadline).getTime() : Infinity;
      return dateA - dateB;
    });
    return sorted;
  },

  /**
   * Fetch only PENDING Phase 1 tasks
   */
  fetchPendingPhase1: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select(`
        assignment_id,
        deadline,
        status,
        papers!inner ( paper_code, title_th, track, file_url )
      `)
      .eq('reviewer_id', userId)
      .neq('status', 'completed');

    if (error) throw error;
    return data;
  },

  /**
   * Fetch only PENDING Phase 2 tasks
   */
  fetchPendingPhase2: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select(`
        assignment_id,
        phase2_completed_at,
        papers!inner ( paper_code, title_th, status )
      `)
      .eq('reviewer_id', userId)
      .eq('papers.status', 'accepted')
      .is('phase2_completed_at', null);

    if (error) throw error;
    return data;
  },

  /**
   * Fetch Phase 2 Assignments (Pending and Completed)
   */
  fetchPhase2Assignments: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select(`
        assignment_id,
        phase2_completed_at,
        phase2_total_score,
        papers!inner ( 
          paper_code, 
          title_th, 
          track, 
          status,
          file_url,
          created_at,
          author_id,
          users!papers_author_id_fkey (
            first_name_th,
            last_name_th,
            institution
          ),
          schedules (
            room_name,
            start_time
          )
        ) 
      `)
      .eq('reviewer_id', userId);
    if (error) throw error;

    // We only show Phase 2 assignments if they are 'accepted' OR if the reviewer has already evaluated them (phase2_completed_at is not null)
    const validPhase2 = data.filter((item: any) => {
      const paperStatus = Array.isArray(item.papers) ? item.papers[0]?.status : item.papers?.status;
      return paperStatus === 'accepted' || item.phase2_completed_at;
    });

    // We consider Phase 2 pending if phase2_completed_at is null
    const mapped = validPhase2.map((item: any) => ({
      ...item,
      isPending: !item.phase2_completed_at
    }));

    // Sort: pending (isPending === true) first, then by schedule start_time
    return mapped.sort((a: any, b: any) => {
      if (a.isPending && !b.isPending) return -1;
      if (!a.isPending && b.isPending) return 1;
      const timeA = a.papers?.schedules?.[0]?.start_time ? new Date(a.papers.schedules[0].start_time).getTime() : Infinity;
      const timeB = b.papers?.schedules?.[0]?.start_time ? new Date(b.papers.schedules[0].start_time).getTime() : Infinity;
      return timeA - timeB;
    });
  },

  /**
   * Fetch all assignments stats for dashboard
   */
  fetchDashboardStats: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select('status, phase2_completed_at, papers(status)')
      .eq('reviewer_id', userId);

    if (error) throw error;

    const phase1Total = data.length;
    const phase1Completed = data.filter(d => d.status === 'completed').length;

    const phase2Total = data.filter((d: any) => {
      const paperStatus = Array.isArray(d.papers) ? d.papers[0]?.status : d.papers?.status;
      return paperStatus === 'accepted' || d.phase2_completed_at;
    }).length;
    const phase2Completed = data.filter(d => d.phase2_completed_at).length;

    return {
      phase1: { total: phase1Total, completed: phase1Completed, pending: phase1Total - phase1Completed },
      phase2: { total: phase2Total, completed: phase2Completed, pending: phase2Total - phase2Completed },
      total: {
        total: phase1Total + phase2Total,
        completed: phase1Completed + phase2Completed,
        pending: (phase1Total + phase2Total) - (phase1Completed + phase2Completed)
      }
    };
  },

  /**
   * Secure PDF Downloading from Storage (For reading papers in Phase 1)
   */
  getPaperSignedUrl: async (filePath: string) => {
    const { data, error } = await supabase.storage
      .from('papers')
      .createSignedUrl(filePath, 3600); // 1-hour expiration

    if (error) throw error;
    return data.signedUrl;
  },

  /**
   * Upload Feedback File from reviewer (e.g. annotated PDF / Word / ZIP)
   */
  uploadFeedbackFile: async (assignmentId: string, file: any): Promise<string> => {
    const fileNameOnly = file.name || 'feedback.pdf';
    const ext = fileNameOnly.includes('.') ? fileNameOnly.split('.').pop() : 'pdf';
    const fileName = `${assignmentId}_feedback_${Date.now()}.${ext}`;
    const filePath = `feedback/${fileName}`;
    const mimeType = file.mimeType || file.type || 'application/octet-stream';

    // Helper ในการลองอัปโหลดไปยัง Bucket ที่ระบุ
    const tryUploadToBucket = async (bucket: string) => {
      // 1. บน Web: ใช้ File / Blob โดยตรง
      if (Platform.OS === 'web') {
        const body = file.file || file;
        return await supabase.storage.from(bucket).upload(filePath, body, {
          upsert: true,
          contentType: mimeType
        });
      }

      // 2. บน Mobile Native (Android/iOS): ใช้ FormData
      try {
        const formData = new FormData();
        formData.append('file', {
          uri: Platform.OS === 'android' ? file.uri : file.uri.replace('file://', ''),
          name: fileName,
          type: mimeType
        } as any);

        const res = await supabase.storage.from(bucket).upload(filePath, formData, {
          upsert: true,
          contentType: mimeType
        });
        if (!res.error) return res;
      } catch (formErr) {
        console.warn(`FormData upload to ${bucket} failed:`, formErr);
      }

      // 3. Fallback: ลองดึง Blob จาก URI ผ่าน fetch
      if (file.uri) {
        try {
          const fetchRes = await fetch(file.uri);
          const blobData = await fetchRes.blob();
          return await supabase.storage.from(bucket).upload(filePath, blobData, {
            upsert: true,
            contentType: mimeType
          });
        } catch (blobErr) {
          console.warn(`Blob upload to ${bucket} failed:`, blobErr);
        }
      }

      return { data: null, error: new Error(`Failed to upload to ${bucket}`) };
    };

    // ขั้นที่ 1: ลองอัปโหลดไปยัง bucket 'feedback_files'
    let uploadRes = await tryUploadToBucket('feedback_files');
    if (!uploadRes.error) {
      const { data } = supabase.storage.from('feedback_files').getPublicUrl(filePath);
      return data.publicUrl;
    }

    // ขั้นที่ 2: Fallback ไปยัง bucket 'papers' (ซึ่งมีอยู่ในระบบเสมอ)
    console.warn('Upload to feedback_files failed, falling back to papers bucket:', uploadRes.error);
    uploadRes = await tryUploadToBucket('papers');
    if (!uploadRes.error) {
      const { data } = supabase.storage.from('papers').getPublicUrl(filePath);
      return data.publicUrl;
    }

    // หากล้มเหลวทั้ง 2 bucket ให้โยน error เพื่อหยุดการส่งฟอร์ม
    throw uploadRes.error || new Error('ไม่สามารถอัปโหลดไฟล์ข้อเสนอแนะได้');
  },

  /**
   * Fetch dynamic evaluation criteria from system_settings
   */
  fetchEvaluationCriteria: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('config_json')
        .eq('id', 1)
        .maybeSingle();

      if (error || !data?.config_json?.evaluation_criteria) {
        return normalizeEvaluationCriteria({});
      }
      return normalizeEvaluationCriteria(data.config_json.evaluation_criteria);
    } catch {
      return normalizeEvaluationCriteria({});
    }
  },

  /**
   * Phase 1 Submission (PDF Review with custom sub-scores, comments to author, comments to admin, and feedback file)
   */
  submitPhase1: async (
    assignmentId: string,
    scores: Record<string, number>,
    comments: string,
    criteriaComments?: Record<string, string>,
    decision: string = 'accept',
    adminComment?: string,
    feedbackFileUrl?: string | null
  ) => {
    const totalScore = Object.values(scores).reduce((acc, val) => acc + (Number(val) || 0), 0);

    const updateObj: any = {
      score_significance: scores.sig ?? scores.significance ?? 0,
      score_methodology: scores.meth ?? scores.methodology ?? 0,
      score_results: scores.res ?? scores.results ?? 0,
      score_clarity: scores.cla ?? scores.clarity ?? 0,
      scores_phase1: scores,
      comments_phase1: criteriaComments || {},
      comment_signifinance: criteriaComments?.sig?.trim() || criteriaComments?.significance?.trim() || null,
      comment_methodology: criteriaComments?.meth?.trim() || criteriaComments?.methodology?.trim() || null,
      comment_results: criteriaComments?.res?.trim() || criteriaComments?.results?.trim() || null,
      comment_clarity: criteriaComments?.cla?.trim() || criteriaComments?.clarity?.trim() || null,
      total_score: totalScore,
      decision: decision,
      comments_to_author: comments,
      comments_to_admin: adminComment?.trim() || null,
      status: 'completed',
      completed_at: new Date().toISOString()
    };

    if (feedbackFileUrl !== undefined) {
      updateObj.feedback_file_url = feedbackFileUrl;
    }

    const { data, error } = await supabase
      .from('review_assignments')
      .update(updateObj)
      .eq('assignment_id', assignmentId)
      .select();

    if (error) throw error;
    return data;
  },

  /**
   * Fetch specific evaluation details for editing
   */
  fetchEvaluationDetail: async (assignmentId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select('*, papers (*, schedules (*), users!papers_author_id_fkey (first_name_th, last_name_th, institution))')
      .eq('assignment_id', assignmentId)
      .single();

    if (error) throw error;

    // Fetch real reviewer names assigned to this paper
    if (data?.paper_id) {
      try {
        const { data: assignments } = await supabase
          .from('review_assignments')
          .select('reviewer_id, users:reviewer_id (user_id, title, first_name_th, last_name_th, academic_position, institution)')
          .eq('paper_id', data.paper_id);

        (data as any).committee_reviewers = (assignments || []).map((a: any) => {
          const u = a.users;
          if (!u) return '';
          const pos = u.academic_position || u.title || '';
          const name = `${u.first_name_th || ''} ${u.last_name_th || ''}`.trim();
          return pos ? `${pos} ${name}`.trim() : name;
        }).filter(Boolean);
      } catch (e) {
        console.log('Error loading committee reviewers:', e);
      }
    }

    // Fetch room chair and committee from system_settings.config_json.schedule_rooms (มาจากตอนจัดตาราง)
    const roomName = data?.papers?.schedules?.[0]?.room_name;
    try {
      const { data: settingsData } = await supabase
        .from('system_settings')
        .select('config_json')
        .eq('id', 1)
        .maybeSingle();

      if (settingsData?.config_json?.schedule_rooms && roomName) {
        const roomConfig = settingsData.config_json.schedule_rooms[roomName];
        if (roomConfig) {
          (data as any).room_chair = roomConfig.chair;
          (data as any).room_committee = Array.isArray(roomConfig.committee)
            ? roomConfig.committee.join(', ')
            : roomConfig.committee;
        }
      }
    } catch (e) {
      console.log('Error loading room settings:', e);
    }

    return data;
  },

  /**
   * Phase 2 Submission (Live On-stage Review)
   */
  submitPhase2: async (assignmentId: string, scores: Record<string, number>, comments: string) => {
    const totalScore = Object.values(scores).reduce((sum, val) => sum + (Number(val) || 0), 0);
    const metrics: any = {
      phase2_score_creativity: scores.creativity ?? 0,
      phase2_score_methodology: scores.methodology ?? 0,
      phase2_score_usefulness: scores.usefulness ?? 0,
      phase2_score_paper: scores.paper ?? 0,
      phase2_score_presentation: scores.presentation ?? 0,
      scores_phase2: scores,
      phase2_total_score: totalScore,
      comments_to_admin: comments,
      phase2_completed_at: new Date().toISOString(),
      status: 'completed'
    };

    const { error } = await supabase
      .from('review_assignments')
      .update(metrics)
      .eq('assignment_id', assignmentId);

    if (error) throw error;
  },

  fetchEvaluationHistory: async (userId: string) => {
    const { data, error } = await supabase
      .from('review_assignments')
      .select('*, papers (*, users!papers_author_id_fkey (first_name_th, last_name_th, institution))')
      .eq('reviewer_id', userId);

    if (error) throw error;
    return data;
  },

  /**
   * Real-time Listener on review_assignments for dynamic updates without refreshing
   */
  listenToAssignmentChanges: (userId: string, onUpdate: (payload: any) => void) => {
    try {
      const channelId = `assignments_${userId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const channel = supabase.channel(channelId);
      
      channel.on('postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'review_assignments',
          filter: `reviewer_id=eq.${userId}`
        },
        (payload) => {
          try {
            onUpdate(payload.new || payload.old);
          } catch (e) {
            console.warn('Error handling assignment update callback:', e);
          }
        }
      ).subscribe();

      return {
        unsubscribe: () => {
          try {
            supabase.removeChannel(channel);
          } catch (e) {
            console.warn('Error removing assignment channel:', e);
          }
        }
      };
    } catch (err) {
      console.warn('Failed to subscribe to assignment changes:', err);
      return { unsubscribe: () => {} };
    }
  },

  updateProfile: async (userId: string, updates: {
    title?: string | null;
    title_en?: string | null;
    first_name_th?: string | null;
    last_name_th?: string | null;
    first_name_en?: string | null;
    last_name_en?: string | null;
    institution?: string | null;
    academic_position?: string | null;
    phone?: string | null;
    avatar_url?: string | null;
  }) => {
    const { error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (error) throw error;
  },

  uploadAvatar: async (userId: string, file: any) => {
    const ext = file.name ? file.name.split('.').pop() : 'jpg';
    const filePath = `${userId}/avatar.${ext}`;

    const { error } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { 
        upsert: true,
        contentType: file.type || 'image/jpeg'
      });

    if (error) throw error;

    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    return data.publicUrl;
  },

  addExpertiseTag: async (userId: string, label: string): Promise<void> => {
    try {
      // 1. ตรวจสอบว่ามีแถวที่มี expertise_label เป็น null หรือว่างอยู่แล้วหรือไม่ เพื่อนำมาเขียนทับ (reuse)
      const { data: existingRows, error: fetchError } = await supabase
        .from('reviewer_expertise')
        .select('*')
        .eq('user_id', userId);

      if (fetchError) throw fetchError;

      const nullRow = existingRows?.find((row: any) => !row.expertise_label);

      if (nullRow) {
        const { error: updateError } = await supabase
          .from('reviewer_expertise')
          .update({ expertise_label: label })
          .eq('id', nullRow.id);
        if (updateError) throw updateError;
      } else {
        // แทรกแถวใหม่
        const { error: insertError } = await supabase
          .from('reviewer_expertise')
          .insert({
            user_id: userId,
            expertise_label: label,
            can_evaluate_phase_2: false,
            tag_name: 'ทั่วไป'
          });
        if (insertError) throw insertError;
      }
    } catch (error) {
      console.error('addExpertiseTag Failed:', error);
      throw error;
    }
  },

  removeExpertiseTag: async (userId: string, label: string): Promise<void> => {
    try {
      const { data: existingRows, error: fetchError } = await supabase
        .from('reviewer_expertise')
        .select('*')
        .eq('user_id', userId);

      if (fetchError) throw fetchError;
      if (!existingRows || existingRows.length === 0) return;

      const targetRow = existingRows.find((row: any) => row.expertise_label === label);
      if (!targetRow) return;

      // ถ้าเหลือแถวเดียวในระบบ
      if (existingRows.length === 1) {
        // อัปเดตให้เป็น null แทนการลบแถว เพื่อรักษาสิทธิ์ can_evaluate_phase_2
        const { error: updateError } = await supabase
          .from('reviewer_expertise')
          .update({ expertise_label: null })
          .eq('id', targetRow.id);
        if (updateError) throw updateError;
      } else {
        // ถ้ามีสิทธิ์ can_evaluate_phase_2 อยู่ในแถวที่จะลบ
        if (targetRow.can_evaluate_phase_2) {
          // โอนย้ายสิทธิ์ไปยังแถวอื่นก่อน
          const otherRow = existingRows.find((row: any) => row.id !== targetRow.id);
          if (otherRow) {
            const { error: transferError } = await supabase
              .from('reviewer_expertise')
              .update({ can_evaluate_phase_2: true })
              .eq('id', otherRow.id);
            if (transferError) throw transferError;
          }
        }

        // ลบแถวจริงออก
        const { error: deleteError } = await supabase
          .from('reviewer_expertise')
          .delete()
          .eq('id', targetRow.id);
        if (deleteError) throw deleteError;
      }
    } catch (error) {
      console.error('removeExpertiseTag Failed:', error);
      throw error;
    }
  }
};
