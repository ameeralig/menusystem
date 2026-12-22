-- The default store layout is the only supported template.
SELECT 'obsolete store template setting removed' AS rule,
  NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'store_settings'
      AND column_name = 'template'
  ) AS passed;
