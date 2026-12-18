VEXOPVP - LIVEKIT VOICE CHAT (GITHUB PAGES)

این بسته برای سایت GitHub Pages و پروژه LiveKit جدید شما آماده شده است.

آپلود در GitHub:
1) فایل ZIP را Extract کنید.
2) وارد پوشه GITHUB-PAGES-UPLOAD شوید.
3) تمام فایل‌های داخل آن را در ریشه مخزن vexopvp.github.io آپلود کنید.
4) فایل‌های هم‌نام قبلی را Replace کنید و Commit changes بزنید.

فایل‌هایی که باید در ریشه مخزن باشند:
- index.html
- style.css
- script.js
- voice-config.js
- voice.js
- apple-touch-icon.png

اتصال LiveKit:
- این نسخه از LiveKit Client SDK 2 استفاده می‌کند.
- آدرس WebSocket از پاسخ تابع Supabase voice-token خوانده می‌شود؛ لازم نیست آن را داخل GitHub قرار دهید.
- در Supabase > Edge Functions > Secrets باید این سه مقدار تنظیم شده باشند:
  LIVEKIT_URL = WebSocket URL پروژه LiveKit (با wss://)
  LIVEKIT_API_KEY = API Key پروژه LiveKit
  LIVEKIT_API_SECRET = API Secret پروژه LiveKit
- تابع voice-token باید Deploy شده باشد و گزینه Verify JWT with legacy secret خاموش باشد؛ تابع خودش توکن کاربر را بررسی می‌کند.

تنظیمات عمومی Supabase از قبل در voice-config.js قرار داده شده‌اند.
کلید Publishable عمومی است؛ هرگز LiveKit API Secret یا Supabase Secret/Service Role را در فایل‌های سایت یا GitHub قرار ندهید.

بعد از انتشار:
1) سایت https://vexopvp.github.io را با HTTPS باز کنید.
2) یک اتاق ویس را باز کنید.
3) اجازه میکروفون را به مرورگر بدهید و دکمه فعال‌کردن میکروفون را بزنید.
4) برای آزمایش، سایت را در یک مرورگر/دستگاه دوم نیز باز کنید و وارد همان اتاق شوید.

اگر اتصال انجام نشد، پیام داخل پنجره Voice Chat یا Supabase > Edge Functions > voice-token > Logs را بررسی کنید.
حساب ناشناس در همان مرورگر ذخیره می‌شود؛ پاک‌کردن داده‌های مرورگر می‌تواند آن حساب را از بین ببرد.
