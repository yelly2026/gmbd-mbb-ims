import { supabase } from '@/lib/supabaseClient';

const DATE_FIELDS = ['expiration_date', 'date_received', 'opened_date'];

const sanitizeItemPayload = (payload = {}) => {
  const next = { ...payload };

  for (const field of DATE_FIELDS) {
    if (next[field] === '') {
      next[field] = null;
    }
  }

  return next;
};

const ensureCategory = (payload, category) => ({
  ...sanitizeItemPayload(payload),
  category,
});

const normalizeItem = (row) => ({
  ...row,
  created_date: row?.created_date || row?.created_at || null,
  updated_date: row?.updated_date || row?.updated_at || null,
});

export const listAllItems = async (limit = 1000) => {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(normalizeItem);
};

export const listItemsByCategory = async (category) => {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('category', category)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(normalizeItem);
};

export const createItemForCategory = async (category, payload) => {
  const { error } = await supabase
    .from('items')
    .insert(ensureCategory(payload, category));

  if (error) throw error;
};

export const updateItemById = async (itemId, payload) => {
  const { error } = await supabase
    .from('items')
    .update(sanitizeItemPayload(payload))
    .eq('id', itemId);

  if (error) throw error;
};

export const deleteItemById = async (itemId) => {
  const { error } = await supabase.from('items').delete().eq('id', itemId);
  if (error) throw error;
};

export const moveItemLocation = async (item, location) => {
  const payload = {
    room_area: location.room_area || item.room_area,
    storage_type: location.storage_type || item.storage_type,
    storage_number: location.storage_number || item.storage_number,
    position: location.position || item.position,
  };

  await updateItemById(item.id, payload);
};
