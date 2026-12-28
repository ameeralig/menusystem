import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { Resend } from "https://esm.sh/resend@2.0.0"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface RequestBody {
  email: string;
  action: 'send' | 'verify' | 'reset';
  otp?: string;
  newPassword?: string;
}

const MAX_ATTEMPTS = 5
const MAX_CODES_PER_HOUR = 5
const RESEND_WAIT_SECONDS = 45

const resend = new Resend(Deno.env.get('RESEND_API_KEY'))

const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { autoRefreshToken: false, persistSession: false } }
)

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// listUsers لا يدعم الفلترة بالبريد، لذلك نمر على كل الصفحات ونطابق البريد حرفياً
async function findUserByEmail(email: string) {
  const perPage = 200
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) throw error
    const user = data.users.find((u) => u.email?.toLowerCase() === email)
    if (user) return user
    if (data.users.length < perPage) return null
  }
}

function genOtp() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0]
  return String(100000 + (n % 900000))
}

// يعيد سجل الرمز إن كان صحيحاً، ويحسب كل محاولة قبل المقارنة
async function checkOtp(email: string, otp: string) {
  const { data: row } = await admin
    .from('password_reset_otps')
    .select('*')
    .eq('email', email)
    .eq('is_used', false)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!row || row.attempts >= MAX_ATTEMPTS) return null

  // تحديث مشروط حتى لا تتجاوز الطلبات المتوازية حد المحاولات
  const { data: counted } = await admin
    .from('password_reset_otps')
    .update({ attempts: row.attempts + 1 })
    .eq('id', row.id)
    .eq('attempts', row.attempts)
    .select('id')

  if (!counted?.length || row.otp_code !== otp) return null
  return row
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const body: RequestBody = await req.json()
    const email = String(body.email || '').trim().toLowerCase()
    const otp = String(body.otp || '').trim()
    const { action, newPassword } = body

    if (!email) return json({ error: 'البريد الإلكتروني مطلوب' }, 400)

    if (action === 'send') {
      const { data: recent, error: recentError } = await admin
        .from('password_reset_otps')
        .select('created_at')
        .eq('email', email)
        .gt('created_at', new Date(Date.now() - 3600_000).toISOString())
        .order('created_at', { ascending: false })
      if (recentError) throw recentError

      if (recent && recent.length >= MAX_CODES_PER_HOUR) {
        return json({ error: 'طلبت رموزاً كثيرة، حاول بعد ساعة' }, 429)
      }
      if (recent?.[0] && Date.now() - new Date(recent[0].created_at).getTime() < RESEND_WAIT_SECONDS * 1000) {
        return json({ error: 'انتظر قليلاً قبل طلب رمز جديد' }, 429)
      }

      const user = await findUserByEmail(email)
      // نفس الرد سواء وُجد الحساب أم لا، حتى لا يُعرف من هو مسجل
      if (!user) return json({ message: 'OTP sent successfully' })

      const otpCode = genOtp()
      const { error: otpError } = await admin
        .from('password_reset_otps')
        .insert({ user_id: user.id, email, otp_code: otpCode })
      if (otpError) throw otpError

      const { error: emailError } = await resend.emails.send({
        from: 'onboarding@resend.dev',
        to: email,
        subject: 'رمز التحقق لإعادة تعيين كلمة المرور',
        html: `
          <div dir="rtl" style="font-family: sans-serif; text-align: center; color: #1f2937">
            <h2>إعادة تعيين كلمة المرور</h2>
            <p>استخدم رمز التحقق التالي. الرمز صالح لمدة 10 دقائق.</p>
            <p dir="ltr" style="font-size: 32px; font-weight: bold; letter-spacing: 4px">${otpCode}</p>
            <p style="color: #dc2626">لا تشارك هذا الرمز مع أي شخص. إذا لم تطلبه فتجاهل الرسالة.</p>
          </div>`,
      })
      if (emailError) {
        console.error('Error sending email with Resend:', emailError)
        return json({ error: 'تعذر إرسال البريد' }, 500)
      }
      return json({ message: 'OTP sent successfully' })
    }

    if (action === 'verify') {
      if (!(await checkOtp(email, otp))) {
        return json({ error: 'الرمز غير صحيح أو منتهي الصلاحية' }, 400)
      }
      return json({ message: 'OTP verified successfully' })
    }

    if (action === 'reset') {
      if (!newPassword || newPassword.length < 6) {
        return json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' }, 400)
      }

      // لا تغيير لكلمة المرور بدون رمز صحيح
      const row = await checkOtp(email, otp)
      if (!row) return json({ error: 'الرمز غير صحيح أو منتهي الصلاحية' }, 400)

      const { data: owner } = await admin.auth.admin.getUserById(row.user_id)
      if (owner?.user?.email?.toLowerCase() !== email) {
        return json({ error: 'تعذر تغيير كلمة المرور، اطلب رمزاً جديداً' }, 400)
      }

      const { error: updateError } = await admin.auth.admin.updateUserById(row.user_id, {
        password: newPassword,
      })
      if (updateError) throw updateError

      await admin.from('password_reset_otps').update({ is_used: true }).eq('email', email)
      return json({ message: 'Password updated successfully' })
    }

    return json({ error: 'Invalid action' }, 400)
  } catch (error) {
    console.error('Unexpected error:', error)
    return json({ error: 'حدث خطأ غير متوقع' }, 500)
  }
})
