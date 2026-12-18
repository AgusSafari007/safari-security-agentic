# Safari Security — Agentic Website

Situs agentik terbuka untuk **Safari Security**, jasa uji keamanan website & API
untuk UMKM Indonesia, dibangun untuk Open Agentic Web Challenge (Cognizant,
Devpost) mengikuti *Worldwide Agentic Web MVP Spec* (profile 0.3).

Asisten di halaman berjalan sepenuhnya di browser pengunjung dengan kunci LLM
pengunjung sendiri (BYOK). Ia menjawab dari data nyata situs ini — layanan,
paket harga (Audit Dasar Rp300.000, Standar Rp1.499.000), dan FAQ — dan dapat
mengirim permintaan penawaran audit untuk sistem milik pengunjung sendiri,
setelah pengunjung mengonfirmasinya di dialog. Pengujian keamanan sungguhan
tidak pernah dimulai dari chat: pengujian hanya berjalan setelah izin tertulis
disepakati di luar situs.

## Menjalankan lokal

Dari root repo agentic-web:

```shell
node skills/agentify-website/scripts/serve_site.mjs <folder-situs-ini> --port 8080
```

Lalu buka http://127.0.0.1:8080/, buka **⚙ AI model settings**, masukkan kunci
penyedia Anda (mis. Otari/OpenRouter), lalu **Save and start**. Sesudah selesai
mencoba: hapus setup tersimpan (**Delete setup**) dan tutup tab-nya — tab tetap
memakai kunci sampai ditutup. Pesan Anda dan data halaman yang dibaca asisten
dikirim ke penyedia LLM yang Anda pilih.

## Berkas

- `index.html`, `styles.css` — halaman + bagian asisten
- `script.js` — data & logika halaman (`App.page`): layanan, harga, FAQ, formulir penawaran
- `site.js` — memasang runtime asisten + dialog konfirmasi permintaan penawaran
- `site-actions.js` — actions untuk agen: `get_services`, `get_pricing`, `get_faq` (read), `request_quote` (irreversible, dengan konfirmasi)
- `safari_security.hocon` — sumber network agen (satu agen depan: `safari_security_assistant`)
- `safari_security.network.json` — hasil build (jangan edit manual)
- `agent-manifest.json`, `links.json` — berkas publik bundle
- `agent-mcp.json`, `.well-known/` — berkas discovery hasil build
- `bridge/` — action bridge hasil build untuk situs agen lain
- `runtime/` — runtime browser (salinan resmi, tidak diubah)
- `tests/` — tes Node
- `_headers`, `wrangler.toml` — hosting statis Cloudflare (CORS berkas publik + CSP sandbox worker)

## Network URL

`https://safari-security.agussafaripegayamanjaya.workers.dev/safari_security`

Situs agen lain yang memanggil network ini menjalankannya di browser
pengunjungnya dengan kunci pengunjung itu; mereka tidak mendapat site tools
situs ini (tidak ada `bridge/bridge-actions.js` yang membagikan actions),
sehingga asisten mereka mengarahkan pengunjung ke halaman ini untuk meminta
penawaran.

## Build & validasi

```shell
node skills/agentify-website/scripts/build_network.mjs safari_security.hocon --manifest agent-manifest.json
node skills/agentify-website/scripts/build_network.mjs safari_security.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node conformance/check_site.mjs https://safari-security.agussafaripegayamanjaya.workers.dev/
```

Catatan batasan: hosting statis saja; action `write` tidak ada di situs ini —
satu-satunya perubahan state adalah `request_quote` yang irreversible dan
selalu meminta konfirmasi pengunjung. Network file (termasuk instruksi agen)
bersifat publik. Router LLM harus mengizinkan CORS dari browser.
