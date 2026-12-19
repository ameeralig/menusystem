// Explicit commands only: free-form text never performs store mutations.
export function parseStoreCommand(message: string) {
  const text = message.trim().replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
  const commands: Record<string, string> = {
    'مساعدة': 'help', '/help': 'help', 'اعرض منتجاتي': 'list_products',
    'اعرض تصنيفاتي': 'list_categories', 'معلومات متجري': 'store_info',
    'تسجيل خروج': 'logout',
  };
  if (commands[text]) return { action: commands[text], params: {} };

  const add = text.match(/^أضف منتج\s+(.+?)\s+سعره\s+(\d+(?:\.\d+)?)$/);
  if (add) return { action: 'add_product', params: { name: add[1], price: Number(add[2]) } };
  const price = text.match(/^غير سعر\s+(.+?)\s+إلى\s+(\d+(?:\.\d+)?)$/);
  if (price) return { action: 'update_product', params: { product_name: price[1], new_price: Number(price[2]) } };
  const remove = text.match(/^احذف منتج\s+(.+)$/);
  if (remove) return { action: 'delete_product', params: { product_name: remove[1] } };
  const category = text.match(/^أضف تصنيف\s+(.+)$/);
  if (category) return { action: 'add_category', params: { name: category[1] } };
  return { action: 'unknown', params: {} };
}