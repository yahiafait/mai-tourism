DELETE FROM "ContentTranslation" WHERE "locale" = 'ar';
ALTER TABLE "ContentTranslation" ADD CONSTRAINT "ContentTranslation_locale_check" CHECK ("locale" = 'en');
