interface AuthError {
  message: string;
  status?: number;
}

// رسالة الخطأ التي ترجعها دوال Supabase موجودة داخل جسم الرد وليس في error.message
export const getFunctionErrorMessage = async (error: unknown, fallback: string): Promise<string> => {
  try {
    const body = await (error as { context?: Response }).context?.json();
    if (body?.error) return String(body.error);
  } catch {
    // الرد ليس JSON
  }
  return fallback;
};

export const getErrorMessage = (error: AuthError): string => {
  if (error.message.includes('Invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
  }
  if (error.message.includes('Email not confirmed')) {
    return 'يرجى تأكيد بريدك الإلكتروني';
  }
  if (error.message.includes('Rate limit')) {
    return 'عدد محاولات تسجيل الدخول تجاوز الحد المسموح به. يرجى المحاولة لاحقاً';
  }
  return 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى';
};