# Podjetnik Connect 🇸🇮

Slovenska networking platforma za spontana poslovna srečanja podjetnikov.

## Koncept

Platforma omogoča slovenskim podjetnikom spontana poslovna srečanja. Ko podjetnik objavi, da bo v določenem mestu, vsi lokalni podjetniki dobijo notifikacijo in se lahko takoj pridružijo kosilu ali malici.

**Zero-friction networking - od objave do rezervacije v gostilni v 30 sekundah!**

## Glavne Funkcionalnosti

### 🔐 Uporabniški sistem
- Prijava z Google računom
- Mini profil (ime, panoga, osnovna lokacija, LinkedIn)
- Avtomatsko ustvarjanje profila

### 📍 Objave in srečanja
- Enostavna objava dostopnosti "Bom v [mesto] na [datum]"
- Feed vseh objav s filtri po mestih
- Predlagane gostilne za izbrano mesto (database 20-30 najboljših)
- Gumb "Pridružim se" za potrditev udeležbe

### 🔔 Notifikacije
- Real-time obvestila za podjetnike iz tvojega mesta
- Push notifikacije za nove objave v tvoji lokaciji
- Obvestila o novih udeležencih

### 🤖 AI asistent za rezervacije
- Avtomatska generacija profesionalnega emaila za gostilno (Claude API)
- Pošiljanje emaila po 5 udeležencih ali 24h pred dogodkom
- Email vsebuje: datum, čas, število oseb, organizator, panoge prisotnih
- Pregled emaila pred pošiljanjem

## Tehnologije

- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind CSS
- **Backend**: Supabase (Auth + PostgreSQL + Real-time)
- **UI**: Custom components with Tailwind
- **AI**: Claude API (Anthropic)
- **Deployment**: Vercel

## Setup Navodila

### 1. Kloniraj repozitorij

\`\`\`bash
git clone <repository-url>
cd test
\`\`\`

### 2. Namesti odvisnosti

\`\`\`bash
npm install
\`\`\`

### 3. Nastavi Supabase

#### 3.1 Ustvari Supabase projekt
1. Pojdi na [supabase.com](https://supabase.com)
2. Ustvari nov projekt
3. Počakaj, da se projekt inicializira

#### 3.2 Izvedi database schema
1. V Supabase Dashboard pojdi na **SQL Editor**
2. Kopiraj vsebino iz `supabase-schema.sql`
3. Izvedi SQL query

#### 3.3 Nastavi Google OAuth
1. V Supabase Dashboard pojdi na **Authentication > Providers**
2. Omogoči Google provider
3. Sledi navodilom za nastavitev Google OAuth credentials:
   - Pojdi na [Google Cloud Console](https://console.cloud.google.com/)
   - Ustvari nov projekt ali izberi obstoječega
   - Omogoči Google+ API
   - Ustvari OAuth 2.0 credentials
   - Dodaj authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Kopiraj Client ID in Client Secret v Supabase

### 4. Nastavi Claude API

1. Pojdi na [console.anthropic.com](https://console.anthropic.com/)
2. Ustvari API key
3. Shrani za uporabo v .env.local

### 5. (Opcijsko) Nastavi Mapbox za zemljevid

1. Pojdi na [mapbox.com](https://mapbox.com)
2. Ustvari račun in API token
3. Dodaj token v .env.local

### 6. Konfiguriraj okolje

Ustvari `.env.local` datoteko v root direktoriju:

\`\`\`env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Claude API
ANTHROPIC_API_KEY=your_anthropic_api_key

# Mapbox (opcijsko)
NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_token

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
\`\`\`

**Kje najti Supabase credentials:**
- Pojdi na Project Settings > API
- `NEXT_PUBLIC_SUPABASE_URL`: Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon/public key
- `SUPABASE_SERVICE_ROLE_KEY`: service_role key (obdrži ga skrivnega!)

### 7. Zaženi razvojni strežnik

\`\`\`bash
npm run dev
\`\`\`

Odpri [http://localhost:3000](http://localhost:3000) v brskalniku.

## Deployment na Vercel

### 1. Push na GitHub

\`\`\`bash
git add .
git commit -m "Initial commit"
git push origin main
\`\`\`

### 2. Deploy na Vercel

1. Pojdi na [vercel.com](https://vercel.com)
2. Importaj svoj GitHub repozitorij
3. Dodaj environment variables (iz .env.local)
4. Deploy!

### 3. Posodobi Google OAuth redirect URI

Po deploymentu posodobi Google OAuth credentials:
- Dodaj production URL: `https://your-app.vercel.app`
- V Supabase dodaj redirect URI v Authentication settings

## Database Schema

### Tables

- **profiles**: Uporabniški profili (razširitev auth.users)
- **restaurants**: Baza gostilnic po Sloveniji
- **posts**: Objave o dostopnosti
- **participants**: Udeleženci na srečanjih
- **messages**: Chat sporočila med udeleženci
- **notifications**: Notifikacije za uporabnike

### Triggers

- Avtomatsko pošiljanje notifikacij lokalnim podjetnikom ob novi objavi
- Notifikacije organizatorju ob novem udeležencu
- Real-time updates preko Supabase Realtime

## Struktura projekta

\`\`\`
src/
├── app/
│   ├── api/
│   │   └── generate-reservation-email/  # Claude API endpoint
│   ├── auth/
│   │   ├── login/                        # Login stran
│   │   └── callback/                     # OAuth callback
│   ├── dashboard/                        # Glavni dashboard
│   ├── profile/
│   │   └── setup/                        # Profile setup po registraciji
│   └── page.tsx                          # Home redirect
├── components/
│   └── dashboard/
│       ├── DashboardClient.tsx           # Main dashboard component
│       ├── PostCard.tsx                  # Post component
│       ├── CreatePostModal.tsx           # Create post modal
│       └── NotificationPanel.tsx         # Notifications panel
├── lib/
│   ├── supabase/                         # Supabase clients
│   │   ├── client.ts                     # Browser client
│   │   ├── server.ts                     # Server client
│   │   └── middleware.ts                 # Auth middleware
│   └── utils.ts                          # Utility functions
└── types/
    └── database.ts                       # TypeScript types
\`\`\`

## Features Roadmap

### ✅ Implementirano
- [x] Google OAuth avtentikacija
- [x] Uporabniški profili
- [x] Objave srečanj
- [x] Feed z filtri
- [x] Pridruževanje/odjava
- [x] Real-time notifikacije
- [x] AI generacija reservation emailov

### 🚧 V razvoju
- [ ] Chat funkcionalnost med udeleženci
- [ ] Interaktivni zemljevid Slovenije
- [ ] Avtomatsko pošiljanje emailov
- [ ] Push notifikacije
- [ ] Uporabniške statistike
- [ ] Zgodovina srečanj

### 💡 Načrtovano
- [ ] Mobile app (React Native)
- [ ] Integraicja z LinkedIn
- [ ] Rating sistem za gostilne
- [ ] Recommender sistem za srečanja
- [ ] Export v Google Calendar

## Podpora

Za vprašanja in podporo prosimo odprite issue na GitHubu.

## License

MIT License - see LICENSE file for details

---

Zgrajeno z ❤️ za slovensko podjetniško skupnost
