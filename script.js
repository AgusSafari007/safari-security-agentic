// Safari Security — logika halaman.
// Satu objek halaman (App.page) dipakai bersama oleh tombol/form di halaman
// dan oleh asisten agentik (site-actions.js), supaya aturannya satu.

const SERVICES = [
  {
    id: "web-pentest",
    name: "Uji Keamanan Website (Web Penetration Testing)",
    summary:
      "Pengujian manual terhadap website dan aplikasi web: autentikasi, kontrol akses antar-akun (IDOR), logika bisnis, upload berkas, dan API.",
    deliverables: [
      "Laporan temuan berbahasa Indonesia dengan tingkat risiko",
      "Bukti temuan (proof of concept) yang aman dan terbatas",
      "Rekomendasi perbaikan yang bisa langsung dikerjakan developer",
    ],
  },
  {
    id: "api-review",
    name: "Review Keamanan API",
    summary:
      "Pemeriksaan endpoint API (REST/GraphQL): otorisasi per objek, mass assignment, rate limiting, dan kebocoran data antar-pengguna.",
    deliverables: [
      "Daftar endpoint berisiko beserta contoh permintaan yang membuktikannya",
      "Rekomendasi perbaikan per endpoint",
    ],
  },
  {
    id: "security-audit",
    name: "Audit Keamanan Dasar",
    summary:
      "Pemeriksaan cepat konfigurasi dan permukaan serangan: header keamanan, TLS, halaman admin terbuka, dan kredensial bawaan.",
    deliverables: [
      "Laporan ringkas dengan daftar perbaikan prioritas",
      "Skor kesiapan keamanan dasar",
    ],
  },
];

const PRICING = [
  {
    id: "audit-dasar",
    name: "Audit Dasar",
    priceIdr: 300000,
    priceText: "Rp300.000",
    scope:
      "Satu website/aplikasi web. Pemeriksaan konfigurasi, permukaan serangan, dan kerentanan umum yang paling sering dieksploitasi.",
    includes: [
      "Laporan ringkas berbahasa Indonesia",
      "Daftar perbaikan berurutan prioritas",
      "Satu sesi tanya-jawab perbaikan (chat)",
    ],
    duration: "2–3 hari kerja",
  },
  {
    id: "standar",
    name: "Standar",
    priceIdr: 1499000,
    priceText: "Rp1.499.000",
    scope:
      "Satu website/aplikasi web dengan pengujian manual mendalam: dua akun uji untuk membuktikan akses lintas pengguna, logika bisnis, dan API.",
    includes: [
      "Laporan detail dengan bukti temuan",
      "Rekomendasi perbaikan per temuan",
      "Satu kali pengujian ulang (retest) setelah perbaikan",
      "Sesi konsultasi perbaikan",
    ],
    duration: "5–7 hari kerja",
  },
];

const FAQ = [
  {
    q: "Apakah pengujian ini legal?",
    a: "Ya, selama ada izin tertulis dari pemilik sistem. Safari Security hanya menguji sistem milik klien sendiri atau yang klien berwenang mengujinya, dan izin itu dituangkan tertulis sebelum pengujian dimulai.",
  },
  {
    q: "Apakah pengujian akan mengganggu operasional website saya?",
    a: "Pengujian dilakukan manual dan terukur, tanpa serangan penolakan layanan (DoS). Kami berhenti di bukti minimum setiap temuan dan tidak mengubah atau menghapus data produksi.",
  },
  {
    q: "Apa yang saya terima setelah pengujian?",
    a: "Laporan berbahasa Indonesia berisi temuan, tingkat risiko, bukti, dan rekomendasi perbaikan. Paket Standar juga mencakup satu kali pengujian ulang setelah Anda memperbaiki temuan.",
  },
  {
    q: "Bagaimana cara pembayaran?",
    a: "Pembayaran dilakukan langsung ke Safari Security sesuai kesepakatan tertulis (transfer bank/e-wallet). Situs ini tidak memproses pembayaran; formulir di sini hanya untuk meminta penawaran.",
  },
  {
    q: "Apakah data saya rahasia?",
    a: "Ya. Temuan dan data yang terlihat selama pengujian diperlakukan rahasia, tidak dibagikan ke pihak lain, dan bukti uji dihapus setelah laporan selesai.",
  },
  {
    q: "Bisakah menguji website yang bukan milik saya?",
    a: "Tidak. Tanpa izin tertulis pemiliknya, pengujian sistem pihak ketiga tidak kami lakukan.",
  },
];

const NOT_SUPPORTED = [
  "Menguji sistem pihak ketiga tanpa izin tertulis pemiliknya",
  "Pembayaran online di situs ini (formulir hanya permintaan penawaran)",
  "Jaminan menemukan semua celah keamanan",
  "Pemantauan keamanan real-time 24 jam",
  "Perbaikan kode langsung oleh Safari Security (kami memberi rekomendasi; perbaikan dikerjakan tim Anda)",
];

class SafariSecurityPage {
  constructor() {
    this.quotes = [];
    this.version = 0;
    this.lastQuote = null;
  }

  catalogIds() {
    return PRICING.map((p) => p.id);
  }

  getState() {
    return {
      today: new Date().toISOString().slice(0, 10),
      services: structuredClone(SERVICES),
      pricing: structuredClone(PRICING),
      faq: structuredClone(FAQ),
      notSupported: [...NOT_SUPPORTED],
      contact: {
        whatsapp: "0831-1530-4859",
        email: "agussafaripegayamanjaya@gmail.com",
        location: "Buleleng, Bali, Indonesia",
      },
      quoteCount: this.quotes.length,
      lastQuote: this.lastQuote ? { ...this.lastQuote } : null,
      version: this.version,
    };
  }

  getServices() {
    return { services: structuredClone(SERVICES) };
  }

  getPricing() {
    return { pricing: structuredClone(PRICING) };
  }

  getFaq() {
    return { faq: structuredClone(FAQ), notSupported: [...NOT_SUPPORTED] };
  }

  // Pemeriksaan hanya-baca untuk permintaan penawaran. Dipakai dialog
  // konfirmasi dan oleh submitQuote sendiri, supaya aturannya satu.
  checkQuote(args) {
    const a = args ?? {};
    const name = String(a.name ?? "").trim();
    if (name.length < 2) {
      return { ok: false, field: "name", reason: "Nama pemohon wajib diisi (minimal 2 karakter)." };
    }
    if (name.length > 80) {
      return { ok: false, field: "name", reason: "Nama pemohon maksimal 80 karakter." };
    }
    const contact = String(a.contact ?? "").trim();
    if (contact.length < 5) {
      return { ok: false, field: "contact", reason: "Kontak (email atau nomor WhatsApp) wajib diisi." };
    }
    if (contact.length > 120) {
      return { ok: false, field: "contact", reason: "Kontak maksimal 120 karakter." };
    }
    const looksEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    const looksPhone = /^[+0-9][0-9\s-]{7,}$/.test(contact);
    if (!looksEmail && !looksPhone) {
      return { ok: false, field: "contact", reason: "Kontak harus berupa alamat email atau nomor WhatsApp yang valid." };
    }
    const target = String(a.target ?? "").trim();
    if (target.length < 3) {
      return { ok: false, field: "target", reason: "Sebutkan website/aplikasi yang akan diuji (alamat atau nama sistemnya)." };
    }
    if (target.length > 200) {
      return { ok: false, field: "target", reason: "Target maksimal 200 karakter." };
    }
    const pkg = PRICING.find((p) => p.id === a.packageId);
    if (!pkg) {
      return { ok: false, field: "packageId", reason: "Paket tidak dikenal. Pilih Audit Dasar atau Standar." };
    }
    const notes = String(a.notes ?? "").trim();
    if (notes.length > 500) {
      return { ok: false, field: "notes", reason: "Catatan maksimal 500 karakter." };
    }
    if (a.ownsTarget !== true) {
      return {
        ok: false,
        field: "ownsTarget",
        reason: "Pengujian hanya untuk sistem milik sendiri atau yang Anda berwenang mengujinya. Konfirmasikan kepemilikan/izin target terlebih dahulu.",
      };
    }
    return {
      ok: true,
      summary: {
        name,
        contact,
        target,
        packageName: pkg.name,
        packagePrice: pkg.priceText,
        duration: pkg.duration,
        notes: notes || "-",
      },
    };
  }

  submitQuote(args) {
    const check = this.checkQuote(args);
    if (!check.ok) {
      return check;
    }
    const ref = `SS-${new Date().getFullYear()}-${String(this.quotes.length + 1).padStart(4, "0")}`;
    const record = {
      reference: ref,
      ...check.summary,
      submittedAt: new Date().toISOString(),
      status: "Permintaan diterima (demo situs: belum terkirim ke server)",
    };
    this.quotes.push(record);
    this.lastQuote = record;
    this.version += 1;
    this.renderReceipt(record);
    return { ok: true, receipt: record, version: this.version };
  }

  renderReceipt(record) {
    if (typeof document === "undefined") return;
    const panel = document.querySelector("#quote-result");
    if (!panel) return;
    panel.hidden = false;
    const lines = [
      `Referensi: ${record.reference}`,
      `Nama: ${record.name}`,
      `Kontak: ${record.contact}`,
      `Target: ${record.target}`,
      `Paket: ${record.packageName} (${record.packagePrice}, estimasi ${record.duration})`,
      `Catatan: ${record.notes}`,
      `Status: ${record.status}`,
    ];
    panel.querySelector("[data-receipt]").textContent = lines.join("\n");
    const err = document.querySelector("#quote-error");
    if (err) err.textContent = "";
  }

  showQuoteError(result) {
    if (typeof document === "undefined") return;
    const err = document.querySelector("#quote-error");
    if (err) err.textContent = result.reason ?? "";
  }
}

export class App {
  static page = new SafariSecurityPage();
}

function renderCatalog() {
  const servicesEl = document.querySelector("#services-list");
  if (servicesEl) {
    servicesEl.innerHTML = SERVICES.map(
      (s) => `<article class="card"><h3>${s.name}</h3><p>${s.summary}</p><ul>${s.deliverables.map((d) => `<li>${d}</li>`).join("")}</ul></article>`,
    ).join("");
  }
  const pricingEl = document.querySelector("#pricing-list");
  if (pricingEl) {
    pricingEl.innerHTML = PRICING.map(
      (p) => `<article class="card"><h3>${p.name}</h3><p class="price">${p.priceText}</p><p>${p.scope}</p><ul>${p.includes.map((i) => `<li>${i}</li>`).join("")}</ul><p class="muted">Estimasi pengerjaan: ${p.duration}</p></article>`,
    ).join("");
  }
  const faqEl = document.querySelector("#faq-list");
  if (faqEl) {
    faqEl.innerHTML = FAQ.map(
      (f) => `<details><summary>${f.q}</summary><p>${f.a}</p></details>`,
    ).join("");
  }
  const pkgSelect = document.querySelector("#quote-package");
  if (pkgSelect) {
    pkgSelect.innerHTML = PRICING.map(
      (p) => `<option value="${p.id}">${p.name} — ${p.priceText}</option>`,
    ).join("");
  }
}

function wireQuoteForm() {
  const form = document.querySelector("#quote-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const args = {
      name: form.querySelector("#quote-name").value,
      contact: form.querySelector("#quote-contact").value,
      target: form.querySelector("#quote-target").value,
      packageId: form.querySelector("#quote-package").value,
      notes: form.querySelector("#quote-notes").value,
      ownsTarget: form.querySelector("#quote-owns").checked,
    };
    const result = App.page.submitQuote(args);
    if (!result.ok) {
      App.page.showQuoteError(result);
      const field = form.querySelector(`[data-field="${result.field}"]`);
      if (field) field.focus();
    }
  });
}

if (typeof document !== "undefined") {
  renderCatalog();
  wireQuoteForm();
}
