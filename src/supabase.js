import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uhrnhtaspiovhyougtae.supabase.co';
const supabaseKey = 'sb_publishable_jOkVh03SvW6rj9tGSd5ETQ_X9Qgnxop';

export const supabase = createClient(supabaseUrl, supabaseKey);
