
import { CSSProperties, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface FontSettings {
  storeName?: {
    family: string;
    isCustom: boolean;
    customFontUrl: string | null;
  };
}

interface StoreHeaderProps {
  storeName: string | null;
  colorTheme: string | null;
  fontSettings?: FontSettings;
}

const StoreHeader = ({ storeName, colorTheme, fontSettings }: StoreHeaderProps) => {
  const [fontFaceLoaded, setFontFaceLoaded] = useState(false);
  const [fontId, setFontId] = useState<string>("");
  const [visibleName, setVisibleName] = useState("");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const name = storeName ?? "";
    setVisibleName(reduceMotion ? name : "");
    if (!name || reduceMotion) return;

    // Keep Arabic diacritics and emoji together without separating joined letters in the markup.
    const characters = name.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setVisibleName(characters.slice(0, count).join(""));
      if (count >= characters.length) window.clearInterval(timer);
    }, Math.max(35, Math.min(110, 3000 / characters.length)));

    return () => window.clearInterval(timer);
  }, [storeName, reduceMotion]);
  
  useEffect(() => {
    if (fontSettings?.storeName?.isCustom && fontSettings?.storeName?.customFontUrl) {
      const uniqueId = `store-name-font-${Math.random().toString(36).substring(2, 9)}`;
      setFontId(uniqueId);
      
      const customFontUrl = fontSettings.storeName.customFontUrl;
      console.log("محاولة تحميل خط اسم المتجر:", customFontUrl.substring(0, 50));
      
      // تحديد نوع الخط من Data URL
      let fontFormat = 'truetype'; // default
      if (customFontUrl.includes('font/woff2')) {
        fontFormat = 'woff2';
      } else if (customFontUrl.includes('font/woff')) {
        fontFormat = 'woff';
      } else if (customFontUrl.includes('font/opentype') || customFontUrl.includes('.otf')) {
        fontFormat = 'opentype';
      }
      
      try {
        const fontFace = new FontFace(
          uniqueId, 
          `url("${customFontUrl}") format("${fontFormat}")`,
          { display: 'swap' }
        );
        
        fontFace.load()
          .then((loadedFontFace) => {
            document.fonts.add(loadedFontFace);
            setFontFaceLoaded(true);
            console.log("✅ تم تحميل خط اسم المتجر بنجاح");
          })
          .catch(err => {
            console.error("❌ خطأ في تحميل خط اسم المتجر:", err);
            // استخدام الخط الافتراضي عند الفشل
            setFontFaceLoaded(false);
          });
      } catch (err) {
        console.error("❌ خطأ في إنشاء FontFace:", err);
        setFontFaceLoaded(false);
      }
      
      return () => {
        const styleElement = document.getElementById(`style-${uniqueId}`);
        if (styleElement) {
          styleElement.remove();
        }
      };
    }
  }, [fontSettings?.storeName?.customFontUrl, fontSettings?.storeName?.isCustom]);
  
  const getThemeColors = (theme: string | null) => {
    // إذا كان اللون مخصص (يبدأ بـ #)
    if (theme && theme.startsWith('#')) {
      return { color: theme };
    }
    
    // الألوان المحددة مسبقاً
    switch (theme) {
      case 'coral':
        return 'text-[#ff9178] dark:text-[#ffbcad]';
      case 'purple':
        return 'text-purple-900 dark:text-purple-100';
      case 'blue':
        return 'text-blue-900 dark:text-blue-100';
      case 'green':
        return 'text-green-900 dark:text-green-100';
      case 'pink':
        return 'text-pink-900 dark:text-pink-100';
      case 'teal':
        return 'text-teal-900 dark:text-teal-100';
      case 'amber':
        return 'text-amber-900 dark:text-amber-100';
      case 'indigo':
        return 'text-indigo-900 dark:text-indigo-100';
      case 'rose':
        return 'text-rose-900 dark:text-rose-100';
      default:
        return 'text-gray-900 dark:text-white';
    }
  };

  const getStoreNameStyle = (): CSSProperties => {
    let style: CSSProperties = {
      minHeight: '3.5rem',
      fontSizeAdjust: '0.5',
    };
    
    if (fontSettings?.storeName?.isCustom && fontId) {
      style.fontFamily = fontFaceLoaded 
        ? `${fontId}, Arial, sans-serif`
        : `Arial, sans-serif`;
    }
    
    // تطبيق اللون المخصص إذا كان موجوداً
    if (colorTheme && colorTheme.startsWith('#')) {
      style.color = colorTheme;
    }
    
    return style;
  };

  const themeColors = getThemeColors(colorTheme);
  const isCustomColor = colorTheme && colorTheme.startsWith('#');

  return storeName ? (
    <h1 
      className={`text-6xl md:text-10xl font-bold text-center mb-0 ${isCustomColor ? '' : themeColors}`}
      style={getStoreNameStyle()}
      dir="rtl"
      aria-label={storeName}
    >
      <span className="inline-grid max-w-full" dir="auto" aria-hidden="true">
        {/* Reserve the final dimensions so typing never shifts the products below. */}
        <span className="invisible col-start-1 row-start-1">{storeName}</span>
        <motion.span
          key={`${storeName}-${visibleName}`}
          className="col-start-1 row-start-1 text-start"
          initial={reduceMotion ? false : { filter: "blur(3px)", opacity: 0.6 }}
          animate={{ filter: "blur(0px)", opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.1, ease: "easeOut" }}
          style={{ textShadow: "0 1px 1px hsl(var(--background) / 0.65), 0 0 12px hsl(var(--foreground) / 0.12)" }}
        >
          {reduceMotion ? storeName : visibleName}
        </motion.span>
      </span>
    </h1>
  ) : null;
};

export default StoreHeader;
