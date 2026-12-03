# Incident Report & MOM Generator

Aplikasi web full-featured untuk tim operasional saat **incident bridge / war room**:
form cepat, *Smart Chat Parser*, *Live Preview* presisi template, dan export
**Microsoft Word (.docx)**, **PDF**, serta **JSON**.

**Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Supabase (PostgreSQL, Auth, Storage) + `docx` + `file-saver`.

---

## ✨ Fitur

| Area | Detail |
| --- | --- |
| **Supabase** | Auth Email/Password, tabel `incident_reports` (JSONB untuk baris dinamis), RLS, bucket `incident-evidence` |
| **Dashboard** | Riwayat MOM, search Ticket/Description/RCA, filter severity + rentang tanggal, Edit, Duplicate, Export DOCX/PDF, Delete |
| **Chat Parser** | Paste log WhatsApp / MS Teams → ekstrak Timestamp, PIC, pesan; checkbox + pilih target (Symptoms / Chronology / Action) |
| **AI Summary** | Opsional via Gemini API key (disimpan lokal), mengisi Root Cause, Key Actions, Business & Operational Impact |
| **Quick Input** | Tombol **Now**, kalkulasi **Incident Duration**, paste screenshot `Ctrl+V`, kompresi gambar client-side, sync Symptoms ↔ Chronology, drag-drop & sort timestamp |
| **Quick Share** | Copy update WA/Teams & Copy Email Subject + Body |
| **Template** | Executive Summary (4 kolom, colspan akurat), Description, Impact, Symptoms, Chronology, Action, Next Actions, Root Cause |
| **Preview & Export** | Split-screen live preview, DOCX native (tabel, shading, gambar), PDF via print CSS (`break-inside: avoid`), Export/Import JSON |
| **Demo / Offline** | **Load Sample Data**, autosave `localStorage`, auto-sync ke Supabase saat kembali online |

---

## 🚀 Menjalankan

```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env
npm run dev
```

Buka `http://localhost:5173`.

> Tanpa konfigurasi Supabase, aplikasi tetap berjalan dalam **Offline/Demo mode**
> (localStorage + sample data + export). Login & cloud sync otomatis nonaktif.

---

## 🗄️ Setup Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, jalankan seluruh isi [`supabase/schema.sql`](supabase/schema.sql).
   Script ini membuat:
   - tabel `incident_reports` + index + trigger `updated_at`
   - RLS (user terautentikasi dapat read/insert/update/delete)
   - bucket storage `incident-evidence` (public read) + policy upload/delete
3. Salin **Project URL** dan **anon public key** dari *Project Settings → API* ke `.env`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

4. Restart dev server. Klik **Login** di header:
   - **Daftar** akun tim (email/password).
   - Jika project memakai konfirmasi email, verifikasi lewat inbox lalu login.
   - Untuk testing cepat: *Authentication → Providers → Email* → matikan
     “Confirm email”.

### Catatan Storage

Bucket `incident-evidence` dibuat **public** agar URL gambar bisa langsung
dipakai di preview, DOCX, dan PDF. Jika kebijakan Anda mewajibkan privat,
ubah bucket menjadi private lalu ganti `getPublicUrl` di
`src/utils/imageUtils.ts` dengan `createSignedUrl` dan sesuaikan fetch gambar
di `src/utils/exportDocx.ts`.

---

## 📄 Format Data

Kolom utama `incident_reports`:

- Metadata: `ticket_number`, `incident_description`, `key_actions`, `rca_owners`,
  `severity`, `email_subject`, `report_delivery_date`, `room`, `dox_type`,
  `start_datetime`, `resolve_datetime`, `business_impact`, `operational_impact`,
  `tickets_impacted` (JSONB array), `root_cause`, `related_incidents`,
  `status` (`Draft` | `In Review` | `Final`).
- Baris dinamis (JSONB array, urutan tersimpan sesuai drag-drop):
  `symptoms_findings`, `chronology_events`, `actions`, `next_actions`.
- Audit: `created_by`, `updated_by`, `created_by_email`, `updated_by_email`,
  `created_at`, `updated_at`.

Tanggal/waktu di form memakai format tampilan **`DD-MM-YYYY HH:mm`**;
`report_delivery_date` memakai **`YYYY-MM-DD`**.

---

## 🧭 Alur Singkat Saat Bridge

1. Klik **Load Sample Data** untuk melihat contoh lengkap, atau **Baru**.
2. Isi Executive Summary → Description → Impact.
3. **Import Chat** untuk menarik log WhatsApp/Teams ke tabel.
4. Di Symptoms/Chronology: klik **Now**, tempel screenshot (`Ctrl+V`), drag-drop,
   **Sort by Timestamp**, dan **Sync to Chronology/Symptoms**.
5. Klik **AI Summary** (opsional) untuk merangkum Root Cause & Impact.
6. **Copy Update** untuk update grup, lalu **Simpan** ke Supabase.
7. **DOCX** / **PDF** untuk dokumen final. Nama file DOCX otomatis:
   `MOM [P1] [INCM-...] [Incident Description].docx`.

---

## 📁 Struktur Proyek

```
supabase/schema.sql          # Schema, RLS, bucket storage
src/
  App.tsx                    # Shell, toolbar, autosave, sync, export
  components/
    IncidentForm.tsx         # Sidebar/tabs + render tiap section
    LivePreview.tsx          # Pratinjau layout Word (tabel & colspan)
    DashboardModal.tsx       # Riwayat, search, filter, aksi
    ChatParserModal.tsx      # Import chat bridge
    AuthModal.tsx            # Login/daftar Supabase
    SettingsModal.tsx        # Gemini API key
    form/
      BasicSections.tsx      # Executive, Description, Impact, Root Cause
      TimelineSection.tsx    # Symptoms/Chronology (gambar, paste, drag)
      SimpleRowsSection.tsx  # Action / Next Actions
      ui.tsx                 # Field, input, Now button
  lib/supabase.ts            # Client + deteksi konfigurasi
  types/incident.ts          # Semua tipe data
  utils/
    dateUtils.ts             # Now, durasi, parsing, sorting
    imageUtils.ts            # Kompresi + upload storage / fallback dataURL
    chatParser.ts            # Parser WhatsApp/Teams + Gemini summary
    exportDocx.ts            # Generator DOCX native
    sampleData.ts            # Empty + sample realistis
```

---

## 🛠️ Scripts

```bash
npm run dev      # Development server
npm run build    # Type-check + production build
npm run preview  # Preview hasil build
```

### Troubleshooting: “Found another Vite dev process”

Artinya masih ada dev server lama yang berjalan di port 5173. Hentikan dulu:

```powershell
# Windows PowerShell
Get-NetTCPConnection -LocalPort 5173 -State Listen |
  Select-Object -ExpandProperty OwningProcess |
  ForEach-Object { taskkill /PID $_ /F /T }
```

Lalu jalankan `npm run dev` kembali.
