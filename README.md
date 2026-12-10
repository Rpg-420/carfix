# خودرویار 🚗

[![CI](https://github.com/Rpg-420/carfix/actions/workflows/ci.yml/badge.svg)](https://github.com/Rpg-420/carfix/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Rpg-420/carfix)](https://github.com/Rpg-420/carfix/releases)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

اپلیکیشن موبایل فارسی و آفلاین برای ثبت سرویس‌های دوره‌ای خودرو و یادآوری موعد بر اساس **تاریخ یا کیلومتر؛ هرکدام زودتر برسد**.

## دانلود

- **اندروید (APK):** از [آخرین Release](https://github.com/Rpg-420/carfix/releases/latest) فایل `khodroyar-v1.2.0.apk` را دانلود و نصب کنید.
- **Play Console (AAB):** فایل `khodroyar-v1.2.0.aab` asset همان Release است.
- سورس و تغییرات: [CHANGELOG.md](CHANGELOG.md)

## وضعیت این نسخه

نسخهٔ ۱.۲.۰ یک MVP کامل و قابل‌استفاده است:

- چند خودرو با نام، مدل، پلاک و کیلومترشمار
- یادآور سرویس با بازهٔ کیلومتر، بازهٔ ماه، تاریخ و کیلومتر آخرین سرویس
- محاسبهٔ هم‌زمان دو موعد و نمایش «موعد گذشته / نزدیک موعد / سر وقت»
- ثبت سرویس انجام‌شده و جابه‌جایی خودکار موعد بعدی
- سوابق سرویس، هزینهٔ این ماه و مجموع هزینه‌ها
- اعلان محلی برای موعدهای زمانی
- بررسی یادآور کیلومتری هنگام به‌روزرسانی کیلومترشمار
- تقویم شمسی، اعداد فارسی، تومان و رابط RTL با فونت ایران‌سنس
- ذخیره‌سازی محلی و خروجی/بازیابی JSON
- دادهٔ نمونه برای آشنایی سریع
- ویرایش سابقه با بازگردانی درست موعد و پیوست عکس فاکتور
- جست‌وجو/فیلتر سوابق و خروجی PDF/CSV
- پیش‌بینی موعد کیلومتری از روی میانگین رانندگی
- پشتیبان ابری WebDAV (HTTP/HTTPS) با همگام‌سازی اختیاری
- پنل محلی تعمیرگاه و اتصال OBD-II/ELM327 وای‌فای و بلوتوث

## اجرا روی سیستم

```bash
cd D:\carfix
npm install
npm start
```

برای اجرا روی گوشی اندرویدی متصل:

```bash
npm run android
```

> برای تجربهٔ کامل اعلان‌ها، development build یا APK native را نصب کنید؛ Expo Go محدودیت‌هایی برای برخی قابلیت‌های native دارد.

## تست و بررسی

```bash
npm test          # 41 تست منطق تقویم، اعداد، سرویس، سابقه، گزارش، WebDAV و OBD
npm run typecheck # TypeScript strict
```

## ساخت APK

برای بیلد عمومی و امضاشده، ابتدا `.secrets/keystore.properties` را بسازید؛ مراحل کامل در [`docs/RELEASE.md`](docs/RELEASE.md) آمده است.

راهنمای اتصال OBD-II وای‌فای و بلوتوث: [`docs/OBD_FA.md`](docs/OBD_FA.md)

سرویس‌های رایگان/بدون کارت برای WebDAV: [`docs/FREE_SERVICES_FA.md`](docs/FREE_SERVICES_FA.md)

```bash
npx expo prebuild --platform android --clean --non-interactive
cd android
./gradlew assembleRelease bundleRelease
```

خروجی‌ها:

```text
android/app/build/outputs/apk/release/app-release.apk
android/app/build/outputs/bundle/release/app-release.aab
```

> اگر اعتبارنامهٔ امضا موجود نباشد، بیلد release با هشدار از debug signature استفاده می‌کند؛ چنین فایلی برای انتشار عمومی مناسب نیست.

## معماری

```text
App.tsx                     پوستهٔ اپ، تب‌ها و فونت
src/components/ui.tsx       دیزاین‌سیستم native (دکمه، کارت، ورودی، بج، ...)
src/components/Forms.tsx    فرم خودرو، یادآور، سرویس و کیلومتر
src/components/domain.tsx   کارت سرویس، سابقه، هدر و انتخاب خودرو
src/screens/                خانه، سرویس‌ها، سوابق، تنظیمات
src/state/AppContext.tsx    state و عملیات داده
src/lib/jalali.ts           تقویم شمسی و محاسبهٔ ماه‌ها
src/lib/service.ts          منطق موعد دو‌معیاره و ثبت سرویس
src/lib/notifications.ts    اعلان محلی زمان/کیلومتر
src/lib/storage.ts          AsyncStorage
src/lib/backup.ts           قالب و اعتبارسنجی پشتیبان
```

## منطق یادآور

برای هر برنامهٔ سرویس:

```text
موعد کیلومتر = کیلومتر آخرین سرویس + بازهٔ کیلومتر
موعد تاریخ   = تاریخ آخرین سرویس + بازهٔ ماه (شمسی)
```

اگر هرکدام از این دو موعد عبور کند، وضعیت «موعد گذشته» است. اگر تا هرکدام کمتر از آستانهٔ یادآوری مانده باشد، وضعیت «نزدیک موعد» است. پس از ثبت سرویس، هر دو مبدا با مقادیر جدید به‌روز می‌شوند.

**محدودیت آگاهانه:** اپ به کیلومترشمار واقعی خودرو دسترسی ندارد. یادآور کیلومتری هنگام بازکردن/به‌روزرسانی کیلومتر در اپ بررسی می‌شود. یادآور زمانی با local notification زمان‌بندی می‌شود.

## UI و اعتبار

Design language از [VibeFarsi](https://github.com/TronIsHere/vibefarsiui) گرفته شده است:

- تم گرافیت + لهجهٔ کهربایی
- فونت ایران‌سنس
- اعداد فارسی و جداکنندهٔ هزارگان
- تقویم جلالی با شروع هفته از شنبه
- چیدمان راست‌چین و تایپوگرافی بدون letter-spacing

کدهای تقویم و فرمت اعداد از VibeFarsi به React Native منتقل و توسعه داده شده‌اند. این مخزن MIT است؛ متن مجوز در `docs/THIRD_PARTY_NOTICES.md` آمده است.

## حریم خصوصی

هیچ حساب کاربری، ردیاب یا سرور ابری در این نسخه وجود ندارد. داده‌ها در AsyncStorage همان دستگاه می‌مانند. فایل پشتیبان فقط با انتخاب خود کاربر ساخته و به‌اشتراک گذاشته می‌شود.

## نقشهٔ راه

سند کامل محصول و ایده‌پردازی: [`docs/PRODUCT_FA.md`](docs/PRODUCT_FA.md)