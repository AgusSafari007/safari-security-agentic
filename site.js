// Memasang asisten agentik Safari Security di halaman ini.
// Dimuat dengan <script type="module" src="site.js"></script>.
import { App } from "./script.js";

export class AssistantMount {
  static GREETING =
    "Halo, saya asisten Safari Security. Saya bisa menjelaskan layanan dan paket harga kami, menjawab pertanyaan umum, dan membantu mengirim permintaan penawaran audit untuk sistem milik Anda sendiri.";

  static DIALOGS = {
    request_quote: {
      title: "Kirim permintaan penawaran ini?",
      sentence:
        "Permintaan penawaran di bawah ini akan dicatat dan diteruskan ke Safari Security. Ini bukan pembayaran dan belum menjadwalkan pengujian; pengujian hanya dimulai setelah izin tertulis disepakati.",
      confirm: "Kirim permintaan",
      decline: "Jangan kirim",
    },
  };

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Asisten memerlukan kunci penyedia AI Anda. Tambahkan di pengaturan model AI di bawah."
        : "Asisten terhubung ke halaman ini.";
      if (!needsKey) AssistantMount.greet();
      return booted.engine;
    } catch (error) {
      status.textContent =
        "Asisten tidak dapat dimuat. Anda tetap bisa memakai halaman ini secara langsung.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  static needsKey(engine) {
    return (
      !engine.mockLLM &&
      !engine.publisherFundedLLM &&
      (!engine.byokKey || engine.byokKey === "demo")
    );
  }

  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = AssistantMount.GREETING;
  }

  static async review(items) {
    const pageOrigin = new URL(document.URL).origin;
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(
            `Tidak ada yang dijalankan. "${AssistantMount.DIALOGS[item.action].confirm}" memerlukan konfirmasinya sendiri; minta asisten melakukannya terpisah.`,
          );
        }
      }
    }
    let confirmed = false;
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) throw new Error(content.refusal);
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    if (document.activeElement === document.body) {
      document.querySelector("#ns-input")?.focus();
    }
    return confirmed;
  }

  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  static reviewDetails(action, args) {
    if (action === "request_quote") {
      const check = App.page.checkQuote(args);
      if (!check.ok) return { refusal: check.reason };
      const s = check.summary;
      return {
        Nama: s.name,
        Kontak: s.contact,
        Target: s.target,
        Paket: `${s.packageName} — ${s.packagePrice} (estimasi ${s.duration})`,
        Catatan: s.notes,
      };
    }
    return {};
  }

  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const desc = document.createElement("dd");
        desc.textContent = String(value);
        list.append(term, desc);
      }
      dialog.append(list);
    }
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Detail teknis";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    if (!entries.length) exact.open = true;
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", () => dialog.close("confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", () => dialog.close("decline"));
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }
}

if (typeof window !== "undefined") {
  await AssistantMount.start();
}
