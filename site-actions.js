// Mendaftarkan operasi Safari Security sebagai actions untuk runtime agen.
// agent-manifest.json memuat modul ini lewat "actions.module"; nama di
// "actions.agentTools" menjadi tool website_<name> bagi agen.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getServicesAction());
    actions.register(SiteActions.getPricingAction());
    actions.register(SiteActions.getFaqAction());
    actions.register(SiteActions.requestQuoteAction());
  }

  static getServicesAction() {
    return {
      name: "get_services",
      description:
        "Baca daftar layanan Safari Security yang sebenarnya (nama, ringkasan, hasil yang diterima klien). Panggil sebelum menjawab pertanyaan tentang layanan apa saja yang ditawarkan, dan panggil lagi di setiap giliran yang membutuhkannya: hasil tool tidak disimpan antar-giliran.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getServices(),
    };
  }

  static getPricingAction() {
    return {
      name: "get_pricing",
      description:
        "Baca paket harga Safari Security yang sebenarnya (Audit Dasar dan Standar: harga, cakupan, yang termasuk, estimasi durasi). Panggil sebelum menyebut harga atau isi paket apa pun, dan panggil lagi di giliran yang sama sebelum meminta penawaran. Jangan pernah menyebut harga dari ingatan.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getPricing(),
    };
  }

  static getFaqAction() {
    return {
      name: "get_faq",
      description:
        "Baca FAQ resmi Safari Security dan daftar hal yang tidak didukung situs ini (mis. menguji sistem pihak ketiga tanpa izin, pembayaran online). Panggil sebelum menjawab pertanyaan umum tentang legalitas, gangguan operasional, laporan, pembayaran, dan kerahasiaan.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getFaq(),
    };
  }

  static requestQuoteAction() {
    return {
      name: "request_quote",
      description:
        "Kirim permintaan penawaran audit keamanan untuk sistem milik pengunjung sendiri. Minta dulu: nama, kontak (email atau WhatsApp), target yang akan diuji, paket pilihan, dan konfirmasi bahwa target adalah miliknya sendiri atau ia berwenang mengujinya (ownsTarget). Di giliran yang sama sebelum memanggil ini, panggil website_get_pricing agar paket dan harganya mutakhir. Browser akan meminta pengunjung mengonfirmasi sebelum permintaan terkirim. Situs menolak permintaan tanpa konfirmasi kepemilikan target. Mengembalikan tanda terima berisi nomor referensi; ini permintaan penawaran, bukan pembayaran dan bukan jadwal pengujian.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "contact", "target", "packageId", "ownsTarget"],
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 80,
            description: "Nama pemohon, dari pengunjung.",
          },
          contact: {
            type: "string",
            minLength: 5,
            maxLength: 120,
            description: "Email atau nomor WhatsApp pemohon, dari pengunjung.",
          },
          target: {
            type: "string",
            minLength: 3,
            maxLength: 200,
            description: "Website/aplikasi yang akan diuji (alamat atau nama sistem), dari pengunjung.",
          },
          packageId: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Id paket dari website_get_pricing (audit-dasar atau standar).",
          },
          notes: {
            type: "string",
            maxLength: 500,
            description: "Catatan tambahan dari pengunjung, boleh kosong.",
          },
          ownsTarget: {
            type: "boolean",
            description: "True hanya bila pengunjung menyatakan target adalah miliknya sendiri atau ia berwenang mengujinya.",
          },
        },
      },
      execute: (args) => App.page.submitQuote(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
