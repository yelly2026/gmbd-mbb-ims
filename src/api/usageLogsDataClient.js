import { supabase } from '@/lib/supabaseClient';

const normalizeLog = (row) => ({
  ...row,
  created_date: row?.created_date || row?.created_at || null,
  updated_date: row?.updated_date || row?.updated_at || null,
});

export const listUsageLogs = async (limit = 1000) => {
  const { data, error } = await supabase
    .from('usage_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(normalizeLog);
};

export const listRecentUsageLogs = async (limit = 10) => {
  return listUsageLogs(limit);
};
