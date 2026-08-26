
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  const { data: papers, error: papersError } = await supabase.from('papers').select('*').limit(1);
  console.log('Papers columns:', papers ? Object.keys(papers[0]) : papersError);

  const { data: assignments, error: assignmentsError } = await supabase.from('review_assignments').select('*').limit(1);
  console.log('Assignments columns:', assignments ? Object.keys(assignments[0]) : assignmentsError);
}

checkSchema();
