import { parseStoreCommand } from './commands.ts';

function equal(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
}

Deno.test('free-form messages cannot mutate a store', () => {
  equal(parseStoreCommand('رتب المنيو وعدل الأسعار حسب اقتراحك'), { action: 'unknown', params: {} });
});
Deno.test('manual product creation still works with Arabic prices', () => {
  equal(parseStoreCommand('أضف منتج قهوة سعره ٥٠٠٠'), { action: 'add_product', params: { name: 'قهوة', price: 5000 } });
});
Deno.test('manual price editing still works', () => {
  equal(parseStoreCommand('غير سعر قهوة إلى 6000'), { action: 'update_product', params: { product_name: 'قهوة', new_price: 6000 } });
});
Deno.test('manual category creation still works', () => {
  equal(parseStoreCommand('أضف تصنيف مشروبات'), { action: 'add_category', params: { name: 'مشروبات' } });
});