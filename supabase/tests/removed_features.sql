-- Every row must pass after permanent feature removal.
SELECT 'dedicated tables removed' AS rule,
  NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public'
    AND table_name IN ('ai_conversations','ai_messages','ai_user_credits','ai_credit_packages',
      'ai_credit_purchases','customer_ai_messages','detective_players','detective_rooms',
      'impostor_players','impostor_rooms','game_scores','product_stories')) AS passed
UNION ALL
SELECT 'removed store settings are absent',
  NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='store_settings' AND column_name IN ('ai_assistant_name','stories_enabled','stories_auto_generate'))
UNION ALL
SELECT 'removed conversation state is absent',
  NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public'
    AND table_name='telegram_bot_sessions' AND column_name IN ('ai_history','pending_action'))
UNION ALL
SELECT 'dedicated functions removed',
  NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public' AND p.proname IN ('consume_ai_credit','approve_ai_credit_purchase',
      'cleanup_expired_stories','update_ai_conversation_updated_at'))
UNION ALL
SELECT 'chat permissions removed', NOT EXISTS (SELECT 1 FROM public.api_keys WHERE permissions ? 'chat');