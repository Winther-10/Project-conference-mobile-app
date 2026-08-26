# Supabase Integration Cheat Sheet - IC-Sci Reviewer App

This document outlines the core functional implementation for integrating the React Native (Expo) frontend with Supabase. It provides concise, type-safe API patterns and best practices tailored for the IC-Sci Reviewer Mobile App workflow.

## 1. Authentication & Session Management

**Best Practice:** Always handle user sessions globally (e.g., via `onAuthStateChange` in the root `App.tsx` or Auth Provider) rather than manually querying the session on every screen.

```typescript
import { supabase } from '../lib/supabase';

// 1.1 Login (Email & Password)
export const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data.session;
};

// 1.2 Logout
export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
};

// 1.3 Session Listener (Place in root component/provider)
export const subscribeAuth = (callback: (session: any) => void) => {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return subscription;
};
```

---

## 2. Evaluation Permissions (Phase 2 Access Control)

**Objective:** Verify if the logged-in reviewer has permissions to access the Live Evaluation (Phase 2).

```typescript
// 2.1 Fetch Profile & Permissions
export const getReviewerPermissions = async (userId: string) => {
  // Query expertise to check Phase 2 eligibility
  const { data, error } = await supabase
    .from('reviewer_expertise')
    .select('can_evaluate_phase_2')
    .eq('user_id', userId)
    .single(); // Use .single() if strictly 1-to-1, otherwise check array

  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = strictly No Rows Found
  
  return data?.can_evaluate_phase_2 ?? false;
};
```

---

## 3. Data Fetching (Joins & Filtering) & Storage

**Objective:** Fetch assignments along with associated paper metadata. Utilize PostgREST to automatically resolve foreign keys.

```typescript
// 3.1 Fetch Phase 1 Assignments (Incomplete)
export const fetchPendingPhase1 = async (userId: string) => {
  const { data, error } = await supabase
    .from('review_assignments')
    .select(`
      assignment_id,
      deadline,
      status,
      papers ( paper_code, title_th, track, pdf_url ) 
    `) // Inner/Left join syntax. Will return nested `papers` object
    .eq('reviewer_id', userId)
    .neq('status', 'completed');

  if (error) throw error;
  return data;
};

// [NEW/ADDED] 3.2 Secure PDF Downloading from Storage
// Required for Phase 1 where reviewers must read the PDF.
export const getPaperSignedUrl = async (filePath: string) => {
  const { data, error } = await supabase.storage
    .from('papers')
    .createSignedUrl(filePath, 3600); // 1-hour expiration

  if (error) throw error;
  return data.signedUrl;
};
```

---

## 4. Data Mutations (Submitting Scores)

**Best Practice:** Keep business logic/transformations (e.g., base-20 calculations) localized or strongly typed before sending to the backend API.

```typescript
// 4.1 Phase 1 Submission (PDF Review)
export interface Phase1Scores {
  sig: number; meth: number; res: number; cla: number;
}

export const submitPhase1 = async (assignmentId: string, scores: Phase1Scores, comments: string) => {
  const totalScore = Object.values(scores).reduce((acc, val) => acc + val, 0);

  const { error } = await supabase
    .from('review_assignments')
    .update({
      score_significance: scores.sig,
      score_methodology: scores.meth,
      score_results: scores.res,
      score_clarity: scores.cla,
      total_score: totalScore,
      decision: 'accept',
      comments_to_author: comments,
      status: 'completed'
    })
    .eq('assignment_id', assignmentId);

  if (error) throw error;
};

// 4.2 Phase 2 Submission (Live On-stage Review)
export interface StarRatings {
  creativity: number; methodology: number;
  usefulness: number; paper: number; presentation: number;
}

export const submitPhase2 = async (assignmentId: string, stars: StarRatings) => {
  // Convert 5-star rating scale to base 20 points
  const multiplier = 4;
  const metrics = {
    phase2_score_creativity: stars.creativity * multiplier,
    phase2_score_methodology: stars.methodology * multiplier,
    phase2_score_usefulness: stars.usefulness * multiplier,
    phase2_score_paper: stars.paper * multiplier,
    phase2_score_presentation: stars.presentation * multiplier,
  };

  const totalScore = Object.values(metrics).reduce((sum, val) => sum + val, 0);

  const { error } = await supabase
    .from('review_assignments')
    .update({
      ...metrics,
      phase2_total_score: totalScore,
      phase2_completed_at: new Date().toISOString(),
    })
    .eq('assignment_id', assignmentId);

  if (error) throw error;
};
```

---

## 5. [NEW/ADDED] Realtime Subscriptions

**Objective:** If the conference coordinator alters an assignment dynamically using the web portal, the mobile reviewer app should reflect those changes immediately without pull-to-refresh.

```typescript
// 5.1 Real-time Listener on review_assignments
export const listenToAssignmentChanges = (userId: string, onUpdate: (payload: any) => void) => {
  const subscription = supabase
    .channel('public:review_assignments')
    .on('postgres_changes', 
      { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'review_assignments',
        filter: `reviewer_id=eq.${userId}` // Only listen to this reviewer's data
      }, 
      (payload) => onUpdate(payload.new)
    )
    .subscribe();

  return subscription; // remember to call subscription.unsubscribe() on unmount
};
```
