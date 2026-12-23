# Frontend Architecture Rules

Dokumen ini menetapkan aturan arsitektur dan implementasi frontend untuk
aplikasi Next.js `samtek_vms_new`.

Tujuannya adalah menjaga struktur kode tetap konsisten, mudah dipahami,
mudah diuji, dan dapat dikembangkan tanpa menambahkan kompleksitas yang
tidak diperlukan.

## 1. Architecture

Frontend MUST use **Feature-Based Architecture with lightweight Layered
Architecture**.

Prinsip utama:

- Kode dikelompokkan berdasarkan fitur, bukan hanya berdasarkan jenis
  file.
- Setiap feature bertanggung jawab atas UI dan logic miliknya.
- `app/` hanya menangani routing dan komposisi halaman.
- Infrastruktur komunikasi API dipisahkan dari UI dan business logic.
- Server Components menjadi pilihan default.
- Client Components hanya digunakan ketika interaktivitas browser
  memang diperlukan.
- Hindari abstraction, dependency, dan layer tambahan yang belum
  memiliki kebutuhan nyata.

Jangan menerapkan Clean Architecture secara berlebihan pada frontend.

## 2. Directory Structure

Struktur utama yang harus digunakan:

```text
apps/web/
└── src/
    ├── app/
    ├── features/
    ├── components/
    │   ├── ui/
    │   ├── shared/
    │   └── layout/
    ├── hooks/
    ├── lib/
    ├── providers/
    ├── config/
    ├── types/
    └── ...
```

Contoh pengembangan struktur:

```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── posts/
│   │   └── settings/
│   ├── api/
│   ├── layout.tsx
│   ├── loading.tsx
│   ├── error.tsx
│   └── globals.css
│
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   └── types/
│   ├── posts/
│   ├── users/
│   └── settings/
│
├── components/
│   ├── ui/
│   ├── shared/
│   └── layout/
│
├── hooks/
├── lib/
│   ├── axios/
│   ├── query/
│   ├── auth/
│   └── utils/
│
├── providers/
├── config/
└── types/
```

Direktori tambahan boleh dibuat jika ada kebutuhan yang jelas. Jangan
membuat direktori kosong hanya untuk mengikuti contoh.

## 3. Directory Responsibilities

### 3.1 `app/`

Tanggung jawab:

- Next.js App Router.
- Route segments dan route groups.
- Page dan layout composition.
- Loading, error, not-found, dan route-level UI.
- Route handlers apabila memang diperlukan.

Rules:

- File `page.tsx` dan `layout.tsx` harus berfokus pada komposisi
  halaman.
- Jangan menempatkan business logic fitur di dalam `app/`.
- Jangan menempatkan reusable feature components di dalam `app/`.
- Ambil UI dan logic fitur dari direktori `features/`.
- Jangan membuat route handler sebagai pengganti API backend tanpa
  alasan arsitektural yang jelas.
- Pengecualian yang diterima: route handler di `app/api/auth/`,
  `app/api/alerts/`, `app/api/cameras/`, `app/api/edge-servers/` (termasuk `notification-routes/` untuk route `server` dan `device`, dan `alarm-notifications/`),
  `app/api/servers/`, `app/api/live/`, `app/api/layouts/`,
  `app/api/map/`, `app/api/endpoints/`, `app/api/users/`, `app/api/speakers/`, `app/api/nvrs/`, `app/api/actions/`, `app/api/roles/`, `app/api/permissions/`, `app/api/tickets/`, `app/api/ticket-link/`, `app/api/analytics/`, `app/api/faces/`, `app/api/recognitions/`, `app/api/contacts/`, `app/api/email-templates/` (termasuk `preview/` dan `default/`), `app/api/notification-routes/` (route `group` dan `global`), `app/api/recording-exports/` (unduh rekaman per rentang; berkas MP4 diteruskan sebagai stream dari Edge, dan `zip/` menyusun hingga 9 rekaman jadi satu zip dengan `fflate`, tanpa kompresi dan paling besar sekitar 4 GB karena `fflate` belum menulis Zip64), dan `app/api/alerts/export/` (unduh alarm sebagai Excel atau PDF; route hanya memvalidasi query, memanggil `features/alerts/services/create-alerts-export.ts`, dan mengalirkan hasilnya, serta membungkus beberapa PDF jadi satu zip dengan `fflate` bila alarm lebih dari 500; data alarm berasal dari Edge, bukan API central, jadi file disusun di BFF), `app/api/edge/` (gambar, klip, dan crop biner dari Edge), `app/api/edge-server-groups/`, `app/api/floorplan/`, `app/api/floorplans/`, `app/api/search/`, `app/api/settings/`, `app/api/speaker-audio/`, `app/api/speaker-calls/`, `app/api/action-calls/` (riwayat pengiriman action; dibaca dari `GET /v1/action-calls` tiap Edge dan digabung di BFF), `app/api/camera-events/` (riwayat event ONVIF kamera; dibaca dari `GET /v1/camera-events` tiap Edge dan digabung di BFF), `app/api/storage/` (backup ke disk eksternal: `GET` menggabungkan laporan dan daftar disk izin dari API central dengan daftar disk yang dicolok dari HTTP lokal tiap Edge; `[edgeId]/run` dan `[edgeId]/prepare` meneruskan `POST /v1/storage/backup/run` dan `prepare` ke satu Edge; daftar disk yang diizinkan lewat `app/api/edge-servers/[serverId]/backup-disks/`, dan empat pengaturan backup lewat `app/api/edge-servers/[serverId]/backup/settings/`), dan `app/api/stats/` dipakai sebagai lapisan tipis
  (BFF) di depan API central dan Edge.
  Alasannya: token disimpan di cookie `httpOnly` sehingga tidak dapat
  dibaca JavaScript browser, dan API central tidak mengaktifkan CORS.
  Alamat API central dibaca per request dari cookie `samtek_endpoints`
  (diisi halaman `/settings` dan `EndpointsSync`, dipilih menurut header
  `Host`). Bila kosong: host lokal memakai `http://{host}:5000` (dev) atau
  `CENTRAL_API_URL` hasil instalasi (production, API di loopback), host
  domain memakai `CENTRAL_API_URL` (`lib/api/central-client.ts`).
  `app/api/endpoints/default/` (publik, tanpa login, `no-store`)
  mengembalikan alamat itu untuk host yang dibuka, supaya browser bisa
  menyimpannya ke IndexedDB (`EndpointsSync`) dan menampilkannya di form.
  Hanya berisi `centralUrl`, tanpa secret.
  `app/api/map/match/` meneruskan jejak bodyworn ke Valhalla
  (`MAP_MATCHING_URL`, opsional) agar garis menempel ke jalan; tanpa env itu
  jejak tetap garis lurus.
  Handler hanya memvalidasi input, meneruskan permintaan, dan memetakan
  error; aturan bisnis tetap berada di API backend.
  `app/api/ticket-link/` dan halaman `/t` sengaja publik (tanpa login): otorisasinya token link per tiket (header `X-Ticket-Link`), bukan cookie.
  `app/api/faces/` dan `app/api/recognitions/` meneruskan ke API HTTP
  Edge (`/v1/faces`, `/v1/recognitions`), yang tidak punya autentikasi dan hanya menerima `Host`/`Origin` lokal, sehingga
  browser tidak boleh memanggilnya langsung.
  `app/api/cameras/[id]/web/` adalah reverse proxy ke halaman web kamera
  (`http://<host RTSP>`); logic-nya berada di `features/camera-web/`, handler hanya
  mendelegasikan. Fitur ini mati secara default: `NEXT_PUBLIC_CAMERA_WEB` (`config/camera-web.ts`) harus `1|true|yes|on`.
  Bila mati, `getWebTarget` mengembalikan `null` sehingga proxy membalas 404 tanpa menghubungi kamera,
  halaman `/cameras/[id]/web` menampilkan `No web page`, dan tombol di Live view disembunyikan.
  Alamat dan kredensial diambil dari `Device.sourceMain` di server; header `Authorization`
  dari browser diteruskan apa adanya karena web kamera melakukan handshake Digest sendiri.
  Pengecualian yang disengaja: pada halaman yang punya field password, proxy
  menyuntikkan skrip yang mengisi dan mengirim form login kamera, sehingga user dan password
  kamera ikut ke browser pada halaman itu saja (maksimal satu percobaan per 30 detik). Cookie VMS
  tidak diteruskan ke kamera, dan `top` di skrip kamera diarahkan ke frame root kamera agar
  tidak menavigasi halaman VMS. `proxy.ts` mengarahkan request liar dari halaman proxy
  (berdasarkan Referer) kembali ke proxy lewat redirect 307. HTML dan JS kamera ditulis ulang
  (`top`, `location.host/port`, path absolut) dan dikirim `no-store` karena kamera men-cache file
  statisnya 10 tahun. Skrip `webPlugin` diperlakukan khusus: `window.top` dibiarkan agar plugin
  video lokal menemukan jendela browser, dan posisi jendelanya dihitung dari jendela VMS.
  `app/api/stats/counting-dwelling/` meneruskan ke `/v1/stats/counting-dwelling`
  pada satu Edge (`edge` dan `device` dari kamera yang dipilih) dengan alasan
  yang sama; parameter `utcOffset` memakai zona waktu browser agar batas
  hari, minggu, dan bulan mengikuti jam lokal.

### 3.2 `features/`

Tanggung jawab:

- Implementasi setiap domain atau fitur aplikasi.
- Feature-specific components.
- Feature-specific hooks.
- Feature-specific services atau use-case logic.
- Feature-specific schemas dan types.

Rules:

- Setiap fitur harus memiliki batas tanggung jawab yang jelas.
- Tempatkan file sedekat mungkin dengan fitur yang menggunakannya.
- Jangan memindahkan kode ke direktori global jika hanya digunakan
  oleh satu fitur.
- Hindari ketergantungan langsung pada implementasi internal fitur
  lain.
- Jika beberapa fitur membutuhkan kode yang sama, evaluasi apakah kode
  tersebut benar-benar reusable sebelum memindahkannya ke
  `components/shared/`, `hooks/`, atau `lib/`.
- Jangan membuat subdirektori yang tidak diperlukan.

### 3.3 `components/ui/`

Tanggung jawab:

- Komponen UI dasar yang reusable dan tidak terikat pada domain
  bisnis.
- Contoh: Button, Input, Dialog, Select, Checkbox, dan Dropdown.

Rules:

- Komponen harus bersifat generic dan reusable.
- Jangan memasukkan business logic fitur ke dalam komponen UI.
- Jangan mengakses API atau feature services dari komponen UI.
- Gunakan props untuk menerima data dan callback.
- Pertahankan API komponen sesederhana mungkin.

### 3.4 `components/shared/`

Tanggung jawab:

- Komponen lintas fitur yang memiliki tujuan UI atau interaksi
  bersama.
- Contoh: EmptyState, ConfirmDialog, SearchInput, dan Pagination.

Rules:

- Komponen harus digunakan oleh lebih dari satu fitur atau memang
  merupakan shared application component.
- Jangan menempatkan komponen khusus satu fitur di sini.
- Jangan membuat shared component hanya untuk menghindari file lokal
  yang kecil.
- Hindari komponen dengan terlalu banyak props dan kondisi yang
  membuat tanggung jawabnya tidak jelas.

### 3.5 `components/layout/`

Tanggung jawab:

- Komponen kerangka tampilan aplikasi.
- Contoh: Sidebar, Header, Navigation, dan DashboardShell.

Rules:

- Komponen layout tidak boleh memiliki business logic domain fitur.
- Layout-specific state diperbolehkan selama hanya mengatur tampilan
  dan navigasi.
- Layout route-specific yang hanya digunakan satu route group boleh
  tetap berada dekat route group tersebut.
- Aplikasi desktop (Electron, `electron/` dan `scripts/dev.mjs`)
  hanya pembungkus: UI tetap satu basis kode. Kode UI mendeteksi
  Electron lewat `useDesktop` (`window.samtekDesktop`), bukan lewat
  cabang build. `WindowControls` tidak dirender di web.

### 3.6 `hooks/`

Tanggung jawab:

- Custom hooks yang digunakan lintas fitur.
- Contoh: useDebounce, useMediaQuery, dan useLocalStorage.

Rules:

- Hook khusus satu fitur harus berada di dalam direktori fitur
  tersebut.
- Jangan menjadikan `hooks/` sebagai tempat semua custom hooks.
- Hook harus memiliki satu tanggung jawab yang jelas.
- Jangan menggunakan hook untuk membungkus logic sederhana tanpa
  manfaat nyata.

### 3.7 `lib/`

Tanggung jawab:

- Infrastruktur frontend dan utilities tingkat aplikasi.
- Contoh: Axios configuration, TanStack Query configuration,
  authentication utilities, dan helper functions.

Rules:

- Pisahkan kode berdasarkan tanggung jawab.
- Jangan menempatkan business logic spesifik fitur di sini.
- Jangan menjadikan `lib/` sebagai direktori penampung kode yang tidak
  diketahui tempatnya.
- Utility harus sebisa mungkin pure, predictable, dan mudah diuji.

### 3.8 `providers/`

Tanggung jawab:

- React context providers pada tingkat aplikasi.
- Contoh: QueryClientProvider, ThemeProvider, dan AuthProvider.

Rules:

- Provider global didaftarkan melalui root layout atau provider
  composition.
- Jangan membuat provider untuk state lokal yang cukup dikelola oleh
  component state.
- Hindari menumpuk provider yang tidak diperlukan.
- Provider harus memiliki tanggung jawab yang jelas.

### 3.9 `config/`

Tanggung jawab:

- Konfigurasi aplikasi yang digunakan lintas fitur.
- Contoh: navigation configuration, application constants, dan
  environment configuration.

Rules:

- Jangan menyimpan secret atau private credentials di frontend.
- Validasi environment variables yang diperlukan.
- Pisahkan konfigurasi dari business logic.
- Jangan menyimpan nilai yang sebenarnya dapat diturunkan dari data
  lain.
- `config/export-theme.ts` dihasilkan dari token `app/globals.css` (tema
  terang) oleh `npm run export-theme`, untuk PDF dan Excel yang tidak bisa
  membaca CSS. Ini pengecualian yang disengaja dari aturan "jangan menyimpan
  nilai yang dapat diturunkan": build standalone tidak membawa `globals.css`,
  jadi nilainya disimpan sebagai hasil generate. Jangan diedit tangan. `npm run check:export-theme` gagal bila
  berkas itu tertinggal dari `globals.css`.

### 3.10 `types/`

Tanggung jawab:

- TypeScript types tingkat aplikasi yang benar-benar bersifat global.

Rules:

- Types khusus fitur harus berada di dalam direktori fitur.
- Jangan menduplikasi DTO yang sudah tersedia di `@repo/dto`.
- Hindari penggunaan `any`; gunakan `unknown` jika tipe belum
  diketahui.
- Jangan membuat type global hanya untuk menghindari import dari
  package atau fitur terkait.

## 4. Dependency Rules

Arah dependency harus dijaga agar batas antarbagian tetap jelas.

Rules:

1.  `app/` boleh mengimpor dari `features/`, `components/`,
    `providers/`, `config/`, dan `lib/`.
2.  `features/` boleh mengimpor dari `components/ui/`,
    `components/shared/`, `hooks/`, `lib/`, `config/`, dan shared
    packages.
3.  `components/ui/` tidak boleh mengimpor dari `features/`.
4.  `components/shared/` tidak boleh bergantung pada implementasi
    internal suatu fitur.
5.  `hooks/` global tidak boleh bergantung pada fitur tertentu.
6.  `lib/` tidak boleh mengimpor komponen UI atau business logic fitur.
7.  Hindari circular dependencies.
8.  Jangan mengakses file internal fitur lain jika ada public interface
    yang disediakan.

Jika suatu fitur membutuhkan kemampuan dari fitur lain, gunakan public
interface yang jelas atau pindahkan abstraksi yang benar-benar shared ke
lokasi yang sesuai.

## 5. Next.js Rendering Rules

- Gunakan React Server Components sebagai default.
- Tambahkan `'use client'` hanya ketika membutuhkan state, event
  handlers, React client hooks, atau browser APIs.
- Letakkan batas Client Component sedekat mungkin dengan bagian UI
  yang membutuhkan interaktivitas.
- Jangan menjadikan seluruh page sebagai Client Component hanya karena
  satu komponen membutuhkan interaktivitas.
- Hindari penggunaan `useEffect` untuk data fetching yang dapat
  ditangani melalui Server Components atau TanStack Query.
- Jangan mengakses `window`, `document`, `localStorage`, atau browser
  APIs pada Server Component.
- Jangan menggunakan `use client` pada file yang tidak membutuhkannya.
- Tentukan strategi rendering dan caching secara sadar. Jangan
  mengandalkan asumsi default Next.js tanpa memahami dampaknya.

## 6. Data Fetching and API Rules

- Jangan membuat ulang API client, endpoint definitions, atau DTO yang
  sudah tersedia di shared packages.
- Axios configuration dan transport-level concerns harus berada di
  infrastructure layer.
- Komponen UI tidak boleh memanggil Axios secara langsung.
- Pisahkan query dan mutation berdasarkan kebutuhan fitur.
- Gunakan TanStack Query untuk server state pada Client Components.
- Hindari menyimpan server state yang sama di Zustand atau React
  Context.
- Untuk Server Components, gunakan mekanisme server-side data access
  yang sesuai dengan SDK dan konfigurasi autentikasi.
- Jangan mengekspos secret, private API key, atau server-only
  configuration ke browser.
- Tangani loading, empty, success, dan error states secara konsisten.
- Hindari request duplikat yang tidak diperlukan.

## 7. State Management Rules

Gunakan jenis state sesuai tanggung jawabnya:

State Pilihan

---

Server state TanStack Query
Form state React Hook Form
Form validation Zod
Local UI state React `useState`
Shared client state kompleks Zustand, jika diperlukan
URL state Next.js routing dan search params

Rules:

- Jangan menggunakan Zustand untuk menggantikan TanStack Query.
- Jangan menyimpan state lokal sederhana ke global store.
- Jangan menduplikasi state yang sudah tersedia dari URL atau server.
- Gunakan URL untuk state yang perlu dibagikan, di-bookmark, atau
  dipertahankan melalui navigasi jika sesuai.

## 8. Component Rules

- Setiap komponen harus memiliki tanggung jawab yang jelas.
- Pisahkan komponen jika pemisahan meningkatkan readability atau
  reusability.
- Jangan memecah komponen secara berlebihan menjadi banyak file kecil
  tanpa manfaat.
- Hindari conditional rendering yang terlalu kompleks dalam satu
  komponen.
- Gunakan props dengan tipe yang eksplisit.
- Hindari prop drilling yang tidak perlu, tetapi jangan langsung
  menggunakan global state sebagai solusi.
- Jangan menempatkan business logic kompleks di dalam JSX.
- Jangan membuat komponen reusable sebelum ada kebutuhan penggunaan
  ulang yang nyata.

### 8.1 Button Variants

Pilih variant `Button` berdasarkan fungsinya, bukan selera tampilan.

- `default`: aksi utama satu konteks (tambah, simpan, kirim). Maksimal
  satu per area. Aksi "buat baru" di sidebar berupa tombol berlabel
  `w-full` di bawah daftar yang diisinya.
- `secondary`: perintah biasa yang bukan aksi utama (Edit, Restart,
  Scan, Register, Fullscreen, Cancel), serta kontrol netral seperti
  pagination, pemicu pencarian, dan pilihan mode yang tidak aktif.
- `destructive`: aksi menghapus atau tidak bisa dibatalkan. Utamakan
  berlabel; icon-only hanya jika ada `aria-label` dan tooltip, dan
  jangan ditaruh menempel pada tombol tambah.
- `ghost`: hanya untuk aksi icon-only di dalam baris yang padat, atau
  aksi berprioritas rendah di baris judul (Clear, Mark all as read).
- `link`: navigasi inline ke detail (Open).
- Baris judul section hanya memuat aksi kecil yang berlaku untuk
  section itu. Jangan taruh aksi "buat baru" di sana.
- Tidak ada variant `outline`. Jangan memakai `ghost` sebagai
  pengganti `secondary` hanya agar tombol terlihat lebih ringan.
- Warna hover `default`, `destructive`, dan `secondary` berasal dari
  token solid `--primary-hover`, `--destructive-hover`, dan
  `--secondary-hover` di `app/globals.css` (utility `bg-primary-hover`
  dan seterusnya). Jangan menulis `bg-primary/80` atau campuran warna
  di komponen: alpha membuat tombol tembus pandang di atas card atau
  gambar.
- State disabled juga solid, untuk tombol maupun semua komponen
  `components/ui`: `--*-disabled` dan `--*-foreground-disabled`
  (campuran 50% dengan background), serta `--foreground-disabled`
  untuk teks netral. Jangan memakai `disabled:opacity-50` atau
  opacity lain untuk state disabled.
- Hover netral (baris tabel, menu, ghost) memakai `--muted-hover`, dan
  badge memakai `--badge-*` dan `--badge-*-hover`. Semuanya solid,
  tidak ada `bg-muted/50` atau tint alpha untuk hover.
- Autofill browser tidak boleh mengubah warna input. Aturannya satu di
  `app/globals.css` (`:-webkit-autofill`); jangan ditimpa per komponen.

### 8.2 Overlay Forms

Form tambah/edit dan panel detail di halaman fitur memakai `Dialog`,
bukan `Sheet`. Beri nama file dan komponen `*-dialog` (contoh:
`camera-dialog.tsx`). `Sheet` hanya dipakai untuk panel navigasi
(sidebar mobile).

Susun dialog dalam tiga bagian yang dipisah `Separator`: `DialogHeader`
(title), `DialogBody` (isi), dan `DialogFooter` (tombol aksi, otomatis
`flex-1`). Jika field banyak, bagi `DialogBody` menjadi beberapa
`DialogSection` yang dipisah `DialogDivider`: berdampingan di layar
`md` ke atas, bertumpuk di layar kecil. Lebarkan dialog dengan prop
`size` pada `DialogContent` (`sm` default, `md`, `lg`, `xl`), bukan
dengan `className`. `DialogHeader` wajib menerima prop `icon` (ikon
lucide), ditampilkan di kiri judul seperti header Camera setup.

Dialog konfirmasi (hapus, reboot, restart) memakai
`components/shared/confirm-dialog.tsx` (`ConfirmDialog`), yang dibangun
di atas `Dialog`: layout, ukuran, dan `DialogHeader` sama dengan dialog
form. Tidak ada primitif `AlertDialog`. Prop `icon` (ikon lucide) wajib.
`variant="destructive"` mewarnai kotak ikon merah untuk aksi yang
menghapus data, `default` untuk aksi lain. `DialogHeader` menerima prop
`variant` yang sama untuk dialog form berbahaya. Klik di luar dialog
konfirmasi tidak menutupnya. Judul dan deskripsi dialog bersifat generic
(`docs/ui-text.md` §4 aturan 30).

### 8.3 Tabel

`TableHead` wajib menerima prop `icon` (ikon lucide) yang tampil di kiri
label kolom. Header tabel menempel di atas (sticky) selagi isi tabel
di-scroll, jadi pembungkus tabel harus punya tinggi terbatas dan
`Table` sendiri yang men-scroll isinya.

### 8.4 Select

`SelectTrigger` dan `Pick` menerima prop `icon` (ikon lucide) yang tampil di
kiri nilai terpilih, seperti ikon pada `Button`. Select di luar form (filter,
pengaturan tampilan, pemilih layout atau server) wajib memakai `icon`; pilih
ikon yang menggambarkan isi pilihannya (bukan panah atau hiasan). Select di
dalam form (field yang dikirim ke API) tidak memakai `icon` karena labelnya
sudah ada di `Field`.

### 8.5 Teks UI

Aturan penulisan teks UI, glossary istilah, dan pola copy ada di
`docs/ui-text.md`. Baca dokumen itu sebelum menambah atau mengubah teks
yang tampil di UI.

### 8.6 Toolbar Halaman

Baris tombol di atas konten halaman (di bawah app header, di atas
tabel, grid, atau peta) punya satu susunan di semua halaman:

- **Kiri: aksi.** Tombol yang membuat atau mengubah data atau membuka
  alur lain: Add, Scan, Export, Rules, Statistics, Manage faces, dan
  filter cepat. Aksi utama (`default`) paling kiri, aksi lain
  (`secondary`) di sebelah kanannya (§8.1).
- **Kanan: kontrol tampilan.** Hanya mengatur cara data dilihat. Urutan
  dari kiri ke kanan: info `1–25 of N`, tombol Previous/Next page,
  `View`, `Grid`, `Stream`, lalu `Fullscreen` paling ujung kanan.
- Halaman tanpa aksi (Live view, Playback, Camera events) hanya memuat
  sisi kanan. Sisi kiri dibiarkan kosong, bukan diisi kontrol tampilan.
- Jangan memakai `ml-auto` atau `justify-end` untuk memindah satu tombol
  ke sisi lain. Penempatan sudah ditentukan slot komponennya.

Pakai komponen di `components/shared/list-toolbar.tsx`:

| Komponen      | Dipakai untuk                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `ListToolbar` | Halaman berdaftar dengan pagination. `children` = aksi (kiri), `controls` = View/Grid/dll. (kanan, setelah info dan tombol halaman). |
| `Toolbar`     | Halaman tanpa pagination. `actions` (kiri) dan `controls` (kanan).                                                                   |
| `PageStepper` | Hanya tombol Previous/Next page, untuk toolbar khusus seperti Live view dan Playback yang punya mode fullscreen sendiri.             |

Tombol dengan `aria-label` `Previous page` atau `Next page` tidak boleh
ditulis ulang di luar `components/shared/`. Pengecualian: `CompactPager`
di panel riwayat analytic, yang bukan toolbar halaman. Pemeriksaannya
ada di `scripts/check-architecture.mjs` (§8.6).

### 8.7 Side Panel

`SidePanel` (`components/layout/side-panel.tsx`) menempelkan ilustrasi
gelombang di dasar panel yang tersusun dari kotak-kotak bersegmen (seperti
progress bar atau blok Tetris): satu badan gelombang terisi penuh, tanpa
garis lain di atasnya. Tinggi tiap kolom dihitung dari
fungsi sinus (`HEIGHTS`), bukan digambar manual. Ini dekorasi statis
tanpa animasi, gradasi, atau efek pudar: `aria-hidden`, tidak bisa diklik,
tidak memakai ruang layout (`absolute` di dasar isi panel, jadi elemen yang
memakai `mt-auto` seperti kalender Playback bisa menimpanya), dan berada di
bawah isi panel (`-z-10` di dalam `aside` yang `isolate`). Panel memotong
luapan horizontal (`overflow-x-hidden`) supaya pola tidak memunculkan
scroll samping. Warnanya hanya dari token (`--primary`, sama dengan
`PageBackdrop`) dengan satu opasitas untuk semua kotak, tanpa warna tetap.
Matikan pola dengan `hasPattern={false}` hanya jika dasar panel berisi
kontrol yang harus terbaca penuh.

Pola berada di bawah isi, jadi daftar dan kotak di dalam panel memakai
`bg-background` supaya kotak tidak tembus pandang: `PanelOption`,
`PanelSelected`, `DeviceTree`, daftar server, dan kotak daftar di
`HistoryPanel`. Isi baru yang berupa daftar atau kotak berbatas mengikuti
aturan yang sama. Teks lepas di sela elemen dibiarkan tanpa latar.

## 9. Naming and File Organization

Gunakan konvensi berikut:

- Direktori: `kebab-case`.
- File component: `kebab-case.tsx`.
- File hooks: `use-<name>.ts`.
- File utilities: `<name>.ts`.
- React component dan type/interface: `PascalCase`.
- Variable dan function: `camelCase`.
- Constant: `UPPER_SNAKE_CASE` jika memang merupakan constant
  konvensional.
- Boolean: gunakan prefix yang jelas seperti `is`, `has`, atau
  `should`.

Rules:

- Nama file harus menggambarkan tanggung jawabnya.
- Hindari nama generik seperti `common.ts`, `helper.ts`, atau
  `manager.ts` tanpa konteks yang jelas.
- Jangan membuat banyak variasi nama untuk konsep yang sama.
- Ikuti konvensi yang sudah digunakan di repository apabila tidak
  bertentangan dengan aturan ini.

## 10. Error Handling and Validation

- Validasi input pada boundary yang tepat.
- Gunakan Zod untuk validasi runtime ketika dibutuhkan.
- Jangan menganggap TypeScript types sebagai runtime validation.
- Tangani error API pada lapisan yang sesuai.
- Tampilkan pesan error yang aman dan dapat dipahami pengguna.
- Jangan menampilkan stack trace, internal server details, atau secret
  kepada pengguna.
- Hindari silent error handling.

## 11. Performance Rules

- Utamakan Server Components untuk mengurangi JavaScript yang dikirim
  ke browser.
- Hindari Client Components yang tidak diperlukan.
- Hindari render ulang yang tidak perlu, tetapi jangan menambahkan
  memoization secara membabi buta.
- Gunakan dynamic import untuk bagian berat jika benar-benar memberi
  manfaat.
- Optimalkan image menggunakan kemampuan image optimization Next.js.
- Hindari waterfall API requests yang tidak diperlukan.
- Gunakan pagination atau infinite query untuk dataset besar.
- Atur cache dan invalidation TanStack Query secara konsisten.
- Jangan melakukan optimasi sebelum memahami bottleneck yang
  sebenarnya.

## 12. Agent Workflow Rules

Sebelum mengubah kode:

1.  Periksa struktur repository dan konfigurasi yang sudah ada.
2.  Baca `package.json`, konfigurasi Next.js, TypeScript, lint, dan
    format.
3.  Identifikasi pola yang sudah digunakan agar perubahan konsisten.
4.  Laporkan jika struktur atau implementasi yang ada bertentangan
    dengan dokumen ini.

Saat mengimplementasikan:

- Lakukan perubahan sekecil mungkin sesuai kebutuhan.
- Jangan melakukan refactor di luar scope tugas.
- Jangan menambahkan dependency tanpa alasan yang jelas.
- Jangan membuat abstraction atau direktori tambahan tanpa kebutuhan
  nyata.
- Jangan menduplikasi implementasi yang sudah tersedia.
- Jangan mengubah kontrak API tanpa persetujuan atau kebutuhan tugas
  yang jelas.
- Jangan menghapus kode yang belum dipahami.
- Jangan mengklaim implementasi selesai tanpa menjalankan pemeriksaan
  yang relevan.

Setelah mengimplementasikan:

- Jalankan formatter dan linter yang tersedia.
- Jalankan TypeScript type-check.
- Jalankan test yang relevan.
- Jalankan build aplikasi jika diminta atau jika aman dan sesuai
  scope.
- Laporkan pemeriksaan yang benar-benar dijalankan beserta hasilnya.
- Laporkan pemeriksaan yang belum dijalankan.
- Jangan mengklaim test, lint, type-check, atau build berhasil jika
  belum dijalankan.

## 13. Scope and Safety Rules

- Jangan menjalankan deployment, restart service, atau mengubah
  environment production kecuali diminta secara eksplisit.
- Jangan menjalankan distribusi atau release build kecuali diminta
  secara eksplisit.
- Jangan melakukan commit atau push kecuali diminta secara eksplisit.
- Jangan mengubah file di luar scope tugas tanpa alasan yang
  dijelaskan.
- Jangan mengubah konfigurasi atau dependency hanya untuk merapikan
  kode jika tidak diperlukan.
- Jika menemukan masalah di luar scope, laporkan sebagai temuan
  terpisah dan jangan langsung memperbaikinya.

## 14. Final Implementation Report

Setiap tugas implementasi harus diakhiri dengan laporan singkat yang
mencakup:

1.  Ringkasan perubahan.
2.  File atau direktori yang diubah.
3.  Keputusan arsitektur penting, jika ada.
4.  Test dan pemeriksaan yang dijalankan beserta hasilnya.
5.  Pemeriksaan yang belum dijalankan.
6.  Temuan atau risiko yang masih tersisa.

Jangan menyatakan seluruh arsitektur sudah konsisten hanya berdasarkan
pemeriksaan sebagian. Jelaskan batas pemeriksaan yang benar-benar
dilakukan.
