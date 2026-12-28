import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export interface Caller {
  id: string | null;
  isAdmin: boolean;
  // استدعاء داخلي من دالة أخرى بمفتاح الخدمة
  isService: boolean;
}

// يعيد هوية صاحب الطلب، أو null إذا لم يكن مسجلاً
export async function getCaller(req: Request): Promise<Caller | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (token === serviceKey) return { id: null, isAdmin: true, isService: true };

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user) return null;

  const { data: role } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle();

  return { id: user.id, isAdmin: !!role, isService: false };
}

export function deny(status: 401 | 403, corsHeaders: Record<string, string>) {
  return new Response(
    JSON.stringify({ success: false, error: status === 401 ? 'يجب تسجيل الدخول' : 'غير مسموح' }),
    { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
}
