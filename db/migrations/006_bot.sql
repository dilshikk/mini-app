-- Бот (задача #8): когда покупатель выбрал язык в боте.
-- NULL — ещё не выбирал: бот сначала предложит выбрать язык.
ALTER TABLE users ADD COLUMN IF NOT EXISTS lang_chosen_at timestamptz;
