
import { supabase } from "@/lib/supabase";

/**
 * إنشاء مسار فريد للملف مع هيكل تنظيمي حسب المستخدم
 * @param userId معرّف المستخدم
 * @param folder المجلد الفرعي (اختياري)
 * @param file الملف
 * @returns المسار الفريد للملف
 */
const createUniqueFilePath = (userId: string, folder: string = '', file: File): string => {
  const fileExt = file.name.split('.').pop();
  // استبدال الأحرف الخاصة والمسافات بشرطة سفلية
  const sanitizedFolder = folder ? folder.replace(/\s+/g, '_').replace(/[^\w.-]/g, '_') : '';
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  // إنشاء مسار منظم: معرف_المستخدم/المجلد_الفرعي/اسم_الملف
  if (sanitizedFolder) {
    return `${userId}/${sanitizedFolder}/${fileName}`;
  } else {
    return `${userId}/${fileName}`;
  }
};

/**
 * تحسين الصورة قبل الرفع لتقليل الحجم
 * @param file ملف الصورة الأصلي
 * @returns وعد بملف الصورة المحسن
 */
export const optimizeImage = async (file: File): Promise<File> => {
  // تحقق ما إذا كان الملف صورة
  if (!file.type.startsWith('image/')) {
    return file;
  }
  
  try {
    // إذا كانت الصورة كبيرة جدًا، قم بضغطها
    if (file.size > 500 * 1024) { // أكبر من 500 كيلوبايت
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      
      const img = new Image();
      
      // إنشاء وعد لتحميل الصورة
      const blobUrl = URL.createObjectURL(file);
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = blobUrl;
      });
      
      // تنظيف blob URL
      URL.revokeObjectURL(blobUrl);
      
      // تحديد أبعاد الصورة المضغوطة (الحد الأقصى 1200 بكسل)
      const maxWidth = 1200;
      const maxHeight = 1200;
      let width = img.width;
      let height = img.height;
      
      // تقليص الأبعاد إذا تجاوزت الحد الأقصى
      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height *= maxWidth / width;
          width = maxWidth;
        } else {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }
      
      // ضبط أبعاد Canvas
      canvas.width = width;
      canvas.height = height;
      
      // رسم الصورة على Canvas بالأبعاد الجديدة
      ctx.drawImage(img, 0, 0, width, height);
      
      // محاولة استخدام WebP (دعم أفضل من AVIF)
      const quality = 0.85;
      let blob = await new Promise<Blob | null>((resolve) => 
        canvas.toBlob(resolve, 'image/webp', quality)
      );
      
      // إذا فشل WebP، استخدم JPEG كبديل
      if (!blob) {
        blob = await new Promise<Blob | null>((resolve) => 
          canvas.toBlob(resolve, 'image/jpeg', quality)
        );
      }
      
      if (blob && blob.size < file.size) {
        const extension = blob.type === 'image/webp' ? '.webp' : '.jpg';
        const optimizedFile = new File(
          [blob], 
          file.name.replace(/\.[^.]+$/, extension), 
          { type: blob.type }
        );
        return optimizedFile;
      }
    }
    
    // إذا كانت الصورة صغيرة بالفعل أو فشلت عملية التحسين، أرجع الملف الأصلي
    return file;
  } catch (error) {
    console.error("خطأ أثناء تحسين الصورة:", error);
    return file; // إرجاع الملف الأصلي في حالة حدوث خطأ
  }
};

/**
 * رفع صورة إلى مستودع Supabase
 * @param bucket اسم المستودع (مثل 'product-images' أو 'category-images')
 * @param file ملف الصورة
 * @param userId معرف المستخدم
 * @param folder اسم المجلد الفرعي (اختياري)
 * @param retryCount عدد المحاولات المتبقية
 * @returns رابط الصورة العام
 */
export const uploadImage = async (
  bucket: string,
  file: File,
  userId: string,
  folder: string = '',
  retryCount: number = 2
): Promise<string> => {
  try {
    console.log(`بدء رفع صورة إلى دلو ${bucket} للمستخدم ${userId}`);
    
    // تحسين الصورة قبل الرفع
    const optimizedFile = await optimizeImage(file);
    
    const filePath = createUniqueFilePath(userId, folder, optimizedFile);
    console.log(`مسار الملف: ${filePath}`);
    
    // خيارات الرفع المحسّنة
    const options = {
      cacheControl: 'public, max-age=31536000, immutable', // كاش لمدة سنة
      upsert: false, // لا نستبدل الملفات القديمة (كل ملف له اسم فريد)
      contentType: optimizedFile.type
    };
    
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, optimizedFile, options);

    if (uploadError) {
      console.error("خطأ في رفع الصورة:", uploadError);
      
      // إعادة المحاولة فقط إذا كانت هناك محاولات متبقية
      if (retryCount > 0 && (uploadError.message.includes("bucket") || uploadError.message.includes("not found"))) {
        console.log(`إعادة المحاولة... المحاولات المتبقية: ${retryCount}`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return uploadImage(bucket, file, userId, folder, retryCount - 1);
      }
      
      throw uploadError;
    }

    // الحصول على الرابط العام (بدون timestamp لتفعيل الكاش)
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);
      
    console.log(`تم رفع الصورة بنجاح. الرابط العام: ${publicUrl}`);
    return publicUrl;
  } catch (error) {
    console.error("خطأ في رفع الصورة:", error);
    throw error;
  }
};

/**
 * إنشاء رابط مع طابع زمني (فقط عند الحاجة لإعادة التحميل)
 * @param url الرابط الأصلي
 * @param forceReload إجبار إعادة التحميل (اختياري)
 * @returns رابط مع أو بدون طابع زمني
 */
export const getUrlWithTimestamp = (url: string | null, forceReload: boolean = false): string | null => {
  if (!url) return null;
  
  // إرجاع الرابط بدون timestamp للسماح بالكاش (ما لم يُطلب forceReload)
  if (!forceReload) {
    return url;
  }
  
  const timestamp = Date.now();
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${timestamp}`;
};

/**
 * تنسيق رابط الصورة (مبسط للأداء مع تحسينات Safari)
 * @param url رابط الصورة الأصلي
 * @returns رابط الصورة المنسق
 */
export const formatImageUrl = (url: string): string => {
  if (!url) return url;
  
  // معالجة روابط Supabase فقط (الحالة الأكثر شيوعاً)
  const isSupabaseUrl = url.includes('supabase.co') || 
                        url.includes('supabase.in') || 
                        url.includes('zqlckixwpyrwdwrsuhsg');
  
  if (isSupabaseUrl) {
    // إرجاع الرابط بدون معلمات استعلام للكاش الأفضل
    return url.split('?')[0];
  }
  
  // إرجاع الروابط الخارجية كما هي
  return url;
};
