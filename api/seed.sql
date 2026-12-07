INSERT INTO products (id, name, category, price, stock, status, image, description, badge, is_chef_special)
VALUES
  ('prod-1', 'Toshkent Choyxona Palovi', 'Asosiy Taomlar', 52000, 24, 'mavjud', 'assets/images/palov.jpg', 'Lagan palov, sarxil dumba yog''i, sariq sabzi, bedana tuxumi, no''xat va sarimsoqpiyoz bilan shohona taom.', 'Tavsiya etiladi', TRUE),
  ('prod-2', 'Qozon Kabob (Maxsus)', 'Asosiy Taomlar', 78000, 14, 'mavjud', 'assets/images/qozon-kabob.jpg', 'Qozonda tillarang qilib qovurilgan barra qo''zichoq qovurg''alari va qarsildoq kartoshka.', 'Eng ko''p sotilgan', TRUE),
  ('prod-3', 'Samarqandcha Manti (5 dona)', 'Asosiy Taomlar', 48000, 0, 'tugadi', 'assets/images/manti.jpg', 'Yupqa xamir, qo''lda mayda to''g''ralgan barra go''sht, sarxil piyoz va suzma qaymoq bilan.', 'Kutilmoqda', FALSE),
  ('prod-4', 'Gijduvoncha Qiyma Shashlik', 'Shashlik', 26000, 35, 'mavjud', 'assets/images/shashlik.jpg', 'Mayin sharbatli qiyma go''sht, sarxil piyoz va sumax sepilgan issiq yupqa lavash bilan.', 'Xit', FALSE),
  ('prod-5', 'Qo''y Go''shti Kuskovoy Shashlik', 'Shashlik', 32000, 28, 'mavjud', 'assets/images/shashlik.jpg', 'Olovda pishgan sharbatli barra qo''y go''shti dumbasi bilan, maxsus ziravorlar.', NULL, FALSE),
  ('prod-6', 'Tovuq Qanotchalari Shashlik', 'Shashlik', 24000, 0, 'tugadi', 'assets/images/shashlik.jpg', 'Maxsus marinadlangan tillarang qarsildoq tovuq qanotchalari tandir cho''g''ida.', 'Tugagan', FALSE),
  ('prod-7', 'Achchiq-Chuchuk (Anorli)', 'Salat', 22000, 40, 'mavjud', 'assets/images/achchiq-chuchuk.jpg', 'Yozgi shirin qizil pomidor, yupqa archilgan oq piyoz, xushbo''y rayhon va nordon anor donalari.', 'Klassika', FALSE),
  ('prod-8', 'Suzmali Bahor Salati', 'Salat', 20000, 18, 'mavjud', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80', 'Barra qarsildoq bodring, turp, xushbo''y ko''katlar va yangi tayyorlangan suzma sousi.', NULL, FALSE),
  ('prod-9', 'Chiroqchi Salati (Til go''shti)', 'Salat', 34000, 0, 'tugadi', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&auto=format&fit=crop&q=80', 'Qaynatilgan barra til go''shti, marinadlangan qo''ziqorin, pishloq va maxsus sous.', 'Mavsumiy', FALSE),
  ('prod-10', 'Samovar Ko''k Choy (Limon & Navat)', 'Ichimliklar', 18000, 50, 'mavjud', 'assets/images/samovar-tea.jpg', 'Haqiqiy mis samovarda qaynatilgan ko''k choy, barra yalpiz, limon va tabiiy navat shakari.', 'Samovar Special', TRUE),
  ('prod-11', 'Samovar Qora Choy (Tog'' giyohlari)', 'Ichimliklar', 18000, 45, 'mavjud', 'assets/images/samovar-tea.jpg', 'Tog'' kiyiko''ti va yovvoyi na''matak bilan damlangan boy xushbo''y qora choy.', 'Samovar Special', TRUE),
  ('prod-12', 'Uy Qaynatma Kompoti (1 Litr)', 'Ichimliklar', 24000, 22, 'mavjud', 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80', 'Quritilgan tog'' olchasi, o''rik va olma aralashmasidan tayyorlangan yaxna kompot.', NULL, FALSE),
  ('prod-13', 'Anor Sharbati (Yangi siqilgan)', 'Ichimliklar', 36000, 0, 'tugadi', 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=600&auto=format&fit=crop&q=80', '100% tabiiy Dashnobod anoridan yangi siqilgan nordon-shirin barra sharbat (300ml).', 'Vitamin', FALSE),
  ('prod-14', 'Issiq Tandir Patir Non', 'Shirinliklar', 12000, 30, 'mavjud', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80', 'Saryog''li qatlama tandir non, chetlari qarsildoq, sedana va kunjut sepilgan.', 'Issiq', FALSE),
  ('prod-15', 'Xon Paxlavasi (Yong''oqli)', 'Shirinliklar', 32000, 15, 'mavjud', 'https://images.unsplash.com/photo-1519869325930-281384150729?w=600&auto=format&fit=crop&q=80', 'Yupqa qatlamli xamir, tog'' yong''og''i, tabiiy asal qiyomi bilan bezatilgan shirinlik.', 'Shirinlik', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Eski bazalarda o‘lik Unsplash manzilini lokal rasmga almashtirish (admin tanlagan boshqa rasmga tegmaydi)
UPDATE products SET image = 'assets/images/shashlik.jpg'
WHERE id = 'prod-6' AND image LIKE 'https://images.unsplash.com/photo-1527477378392%';
