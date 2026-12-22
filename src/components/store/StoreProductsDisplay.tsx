import { Product } from "@/types/product";
import { CategoryImage } from "@/types/categoryImage";
import { FontSettings, ContactInfo } from "@/types/store";
import FastResponseTemplate from "./fast-template/FastResponseTemplate";

interface StoreProductsDisplayProps {
  storeName: string;
  colorTheme: string;
  fontSettings?: FontSettings;
  contactInfo?: ContactInfo;
  categoryImages?: CategoryImage[];
  slug?: string;
  storeOwnerId?: string;
  forceRefresh?: number;
  isEmployeeView?: boolean;
  socialLinks?: any;
  isStoreOwner?: boolean;
  refreshData?: () => void;
  /** قائمة المنتجات كاملة (مجلوبة مسبقاً من useOptimizedStoreData) */
  products?: Product[];
  /** حالة تحميل المنتجات (لإظهار skeleton مرة واحدة فقط) */
  productsLoading?: boolean;
  /** رابط شعار المتجر */
  logoUrl?: string | null;
}

const StoreProductsDisplay = ({
  storeName,
  colorTheme,
  fontSettings,
  contactInfo,
  categoryImages = [],
  slug,
  storeOwnerId,
  forceRefresh = 0,
  isEmployeeView = false,
  socialLinks,
  isStoreOwner = false,
  refreshData,
  products: productsData = [],
  productsLoading = false,
  logoUrl,
}: StoreProductsDisplayProps) => {
  return (
      <FastResponseTemplate
        products={productsData}
        colorTheme={colorTheme}
        storeName={storeName}
        contactInfo={contactInfo}
        slug={slug}
        storeOwnerId={storeOwnerId}
        fontSettings={fontSettings}
        socialLinks={socialLinks}
        categoryImages={categoryImages}
        isStoreOwner={isStoreOwner}
        refreshData={refreshData}
        isLoading={productsLoading && productsData.length === 0}
        logoUrl={logoUrl}
        isEmployeeView={isEmployeeView}
      />
  );
};

export default StoreProductsDisplay;
