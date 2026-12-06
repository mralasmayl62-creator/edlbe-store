INSERT INTO games (slug, name_ar, requires_server) VALUES
  ('pubg', 'ببجي موبايل (PUBG Mobile)', FALSE),
  ('ff', 'فري فاير (Free Fire)', FALSE),
  ('mlbb', 'موبايل ليجندز (Mobile Legends)', TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO packages (game_id, name_ar, amount_label, price_usd, fox_product_code)
SELECT g.id, 'باقة 60 شدة', '60 UC', 1.00, 'PUBG_60_UC' FROM games g WHERE g.slug = 'pubg'
UNION ALL
SELECT g.id, 'باقة 325 شدة', '325 UC', 5.10, 'PUBG_325_UC' FROM games g WHERE g.slug = 'pubg'
UNION ALL
SELECT g.id, 'باقة 660 شدة', '660 UC', 9.90, 'PUBG_660_UC' FROM games g WHERE g.slug = 'pubg'
UNION ALL
SELECT g.id, 'باقة 100 جوهرة', '100 Diamonds', 1.15, 'FF_100_DIA' FROM games g WHERE g.slug = 'ff'
UNION ALL
SELECT g.id, 'باقة 310 جواهر', '310 Diamonds', 3.40, 'FF_310_DIA' FROM games g WHERE g.slug = 'ff'
UNION ALL
SELECT g.id, 'باقة 520 جوهرة', '520 Diamonds', 5.50, 'FF_520_DIA' FROM games g WHERE g.slug = 'ff'
UNION ALL
SELECT g.id, 'باقة 86 جوهرة', '86 Diamonds', 1.50, 'MLBB_86_DIA' FROM games g WHERE g.slug = 'mlbb'
UNION ALL
SELECT g.id, 'باقة 172 جوهرة', '172 Diamonds', 2.95, 'MLBB_172_DIA' FROM games g WHERE g.slug = 'mlbb';
