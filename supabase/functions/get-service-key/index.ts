// بيانات للوحة الأدمن فقط (الاسم قديم، الدالة لا ترجع أي مفتاح)
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { deny, getCaller } from "../_shared/auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const caller = await getCaller(req);
    if (!caller) return deny(401, corsHeaders);
    if (!caller.isAdmin) return deny(403, corsHeaders);

    const { action, days } = await req.json();
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    if (action === 'get_users') {
      const users = [];
      const perPage = 200;
      for (let page = 1; ; page++) {
        const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
        if (error) throw error;
        users.push(...data.users);
        if (data.users.length < perPage) break;
      }
      return json({ users });
    }

    if (action === 'get_login_activities') {
      const count = Math.min(Math.max(Number(days) || 30, 1), 90);
      const since = new Date(Date.now() - count * 86400_000).toISOString();
      const perDay = new Map<string, number>();
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from('user_activity_logs')
          .select('created_at')
          .eq('action_type', 'login')
          .gte('created_at', since)
          .order('created_at')
          .range(from, from + pageSize - 1);
        if (error) throw error;
        for (const row of data) {
          const day = String(row.created_at).slice(0, 10);
          perDay.set(day, (perDay.get(day) || 0) + 1);
        }
        if (data.length < pageSize) break;
      }
      return json({ activities: [...perDay].map(([date, n]) => ({ date, count: n })) });
    }

    return json({ error: 'إجراء غير معروف' }, 400);
  } catch (error) {
    console.error('get-service-key error:', error);
    return json({ error: 'حدث خطأ غير متوقع' }, 500);
  }
});
