# Script shell

Standar ini sama dengan `samtek_edge_new` dan dijaga oleh `npm run check:shell` (ikut dijalankan `npm run check`).
Cakupannya semua `.sh` di repo yang tidak diabaikan git. Script shell tidak diformat otomatis: penulisnya yang menjaga
bentuknya, dan lint ini yang memeriksa.

## Aturan

| # | Aturan | Alasan |
|---|---|---|
| S1 | Script yang dijalankan dimulai `#!/usr/bin/env bash`. Pustaka yang hanya di-`source` tanpa shebang (daftar `LIBRARIES`, kini kosong). | Tanpa shebang script hanya jalan karena fallback bash dan gagal dari systemd atau `execve`. |
| S2 | Baris kedua `set -euo pipefail` (`set -uo pipefail` hanya untuk script di `NO_ERREXIT`, kini kosong). | Kegagalan harus menghentikan script. Pemeriksaan yang harus terus berjalan menjalankan `set +e` sendiri. |
| S3 | Tanpa komentar, selain shebang. Teks di dalam heredoc bukan komentar. | Alasan ditulis di pesan commit atau di `docs/`. |
| S4 | Baris kosong hanya setelah baris `set`, di sebelah definisi fungsi, atau di sebelah `source`. | Alur utama dan badan fungsi rapat; pemisah hanya di batas antar-blok. |
| S5 | `[[ ]]` dan `$( )`, bukan `[ ]` dan backtick. | Satu gaya; `[[ ]]` tidak memecah kata. |
| S6 | Fungsi dan variabel `snake_case`; `readonly` konstanta `UPPER_SNAKE`. | Mengikuti isi script yang ada. |
| S7 | Tanpa tab, tanpa spasi di ujung baris, file berakhir dengan satu newline. | Diff bersih. |
| S8 | Setiap script disebut namanya di `README.md`. | Script yang tidak terdokumentasi tidak boleh ada. |
| S9 | `bash -n` lolos; `shellcheck` lolos bila terpasang. | `shellcheck` dijalankan dengan `--shell=bash -x -e SC1091`. Tanpa `shellcheck` hanya `bash -n` yang jalan dan catatan dicetak; itu bukan lulus penuh. |
| S10 | Indentasi dua spasi: indentasi genap, dan naik paling banyak dua spasi setelah baris yang tidak bersambung (`\`, `&&`, `\|\|`, `\|`). Isi heredoc dikecualikan. | Satu bentuk di semua script. |

## Akhir baris

Diatur `.gitattributes`: `.sh` selalu LF, `.bat`, `.cmd` dan `.ps1` selalu CRLF.

Mengubah aturan berarti mengubah `scripts/check-shell.mjs` dan dokumen ini dalam perubahan yang sama.
