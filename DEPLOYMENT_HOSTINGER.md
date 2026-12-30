# Hostinger VPS / Node.js Deployment Guide — Vartenora News

Poora **Vartenora News** platform (React frontend + Express/Node.js backend + Phase 3 AI Newsroom + Transcription + Opportunity Intelligence + Marketplace/Rewards APIs) GitHub ke zariye **Hostinger VPS / Node.js** par deploy karne ki foolproof checklist.

---

## Step 1: Code GitHub par Push Karein

AI Studio ke **GitHub button** se apna latest code `Vartenora-News` repository ki **`main`** branch par push/sync karein.

Confirm karein ki ye files GitHub par hain:
- `package.json` (`engines.node >= 20.6.0`, `start: tsx --env-file-if-exists=.env server.ts`)
- `server.ts` & `server/*.ts`
- `src/` & `public/`
- `.env.example` *(secrets `.env` aur `data/` `.gitignore` me safely excluded hain)*
- `ecosystem.config.cjs`

---

## Step 2: Hostinger Panel (Node.js Web App / Git) Settings

Agar aap Hostinger panel se Git connect kar rahe hain:

- **Repository:** `Vartenora-News`
- **Branch:** `main`
- **Source / Root Directory:** `./`
- **Node.js Version:** `20` ya `22` LTS
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Port:** `3000` *(ya jo `PORT` Hostinger assign kare)*

---

## Step 3: Environment Variables Set Karein

Hostinger panel ke **Environment Variables** section me (ya VPS par `.env` file me) ye real values add karein:

- `NODE_ENV=production`
- `PORT=3000`
- `VITE_SITE_URL=https://your-domain.com`
- `VITE_DEFAULT_LANGUAGE=hi`
- `VITE_FIREBASE_API_KEY=...`
- `VITE_FIREBASE_AUTH_DOMAIN=...`
- `VITE_FIREBASE_PROJECT_ID=...`
- `VITE_FIREBASE_STORAGE_BUCKET=...`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=...`
- `VITE_FIREBASE_APP_ID=...`
- `FIREBASE_PROJECT_ID=...`
- `GEMINI_API_KEY=...` *(server-only — Phase 3 AI Newsroom & Transcription ke liye)*
- `PERFORMANCE_INTERNAL_SECRET=...` *(strong random string)*
- `PERFORMANCE_SESSION_SECRET=...` *(strong random string)*
- `CAREERS_NOTIFY_EMAIL=...` *(optional)*
- `CAREERS_FROM_EMAIL=...` *(optional)*
- `RESEND_API_KEY=...` *(optional)*

> **Zaroori:**
> - Koi bhi `VITE_*` value change karne ke baad **`npm run build`** dobara chalayein.
> - Production (`NODE_ENV=production`) me preview/demo auth securely disabled rehta hai, isliye login/editor/admin access ke liye real Firebase credentials zaroor dalein.
> - Real `.env` ya secrets kabhi GitHub par commit na karein.

---

## Step 4: Manual VPS Setup (SSH + PM2 + Nginx)

```bash
# 1. Node 20/22 LTS check karein
node -v

# 2. GitHub repo clone karein
git clone <YOUR_GITHUB_REPO_URL> /var/www/vartenora-news
cd /var/www/vartenora-news

# 3. .env file banakar real keys dalein
cp .env.example .env
nano .env

# 4. Dependencies install & production build banayein
npm install
npm run build

# 5. PM2 ke saath background me start karein
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```

Future updates (jab GitHub par naya code push karein):

```bash
cd /var/www/vartenora-news
git pull origin main
npm install
npm run build
pm2 restart vartenora-news
```

> `data/` directory writable rehni chahiye taaki server ke JSON stores (`data/newsroom_desk_store.json`, etc.) restart ke baad bhi safe rahein.

---

## Step 5: Nginx Reverse Proxy + SSL (HTTPS)

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # AI Newsroom 15 MB audio/video transcription upload ke liye zaroori
    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

SSL activate karein:

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

---

## Step 6: Firebase Console & Live Verification

1. **Firebase Console → Authentication → Settings → Authorized domains** me apna live domain (`your-domain.com`, `www.your-domain.com`) add karein.
2. Live check karein:
   - `https://your-domain.com/api/health` → `{"status":"ok","service":"vartenora-performance-engine"}`
   - Home page bina kisi console error ke khule.
   - `https://your-domain.com/api/intelligence/dashboard?include=scenarios,growth` → `200`
   - `https://your-domain.com/api/newsroom/desk` (bina login) → `401`
   - Editor/Admin login karke **AI न्यूज़रूम** desk aur **TRANSCRIBE** check karein.
