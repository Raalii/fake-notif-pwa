const DEFAULT_ICON = "icons/icon-192.svg";

const senderInput = document.getElementById("sender");
const logoInput = document.getElementById("logo-input");
const avatarPreview = document.getElementById("avatar-preview");
const notifIcon = document.getElementById("notif-icon");
const titleInput = document.getElementById("title");
const bodyInput = document.getElementById("body");
const previewTitle = document.getElementById("preview-title");
const previewApp = document.getElementById("preview-app");
const previewBody = document.getElementById("preview-body");
const sendBtn = document.getElementById("send");
const statusEl = document.getElementById("status");
const presetsEl = document.getElementById("presets");
const installBtn = document.getElementById("install-btn");

const PRESETS = [
  { sender: "X", title: "Kylian Mbappé", body: "t'as vu le match hier ?? 👀", emoji: "⚽" },
  { sender: "Instagram", title: "kmbappe", body: "a aimé ta story", emoji: "📸" },
  { sender: "WhatsApp", title: "Kylian Mbappé", body: "Salut frérot, on peut s'appeler ?", emoji: "💬" },
  { sender: "X", title: "Kylian Mbappé", body: "t'as trop la classe frère, on se voit quand ?", emoji: "🔥" },
];

let currentLogo = localStorage.getItem("fakeNotifLogo") || "";

function applyLogo(dataUrl) {
  currentLogo = dataUrl;
  const bg = dataUrl || "";
  avatarPreview.style.backgroundImage = bg ? `url(${bg})` : "none";
  notifIcon.style.backgroundImage = bg ? `url(${bg})` : "none";
  if (dataUrl) localStorage.setItem("fakeNotifLogo", dataUrl);
}

function updatePreview() {
  previewTitle.textContent = titleInput.value || "Titre";
  previewApp.textContent = `${senderInput.value || "App"} · maintenant`;
  previewBody.textContent = bodyInput.value || "";
}

function buildPresetChips() {
  PRESETS.forEach((p) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "preset-chip";
    chip.textContent = `${p.emoji} ${p.title}`;
    chip.addEventListener("click", () => {
      senderInput.value = p.sender;
      titleInput.value = p.title;
      bodyInput.value = p.body;
      updatePreview();
    });
    presetsEl.appendChild(chip);
  });
}

logoInput.addEventListener("change", () => {
  const file = logoInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => applyLogo(reader.result);
  reader.readAsDataURL(file);
});

[senderInput, titleInput, bodyInput].forEach((el) =>
  el.addEventListener("input", updatePreview)
);

async function sendNotification() {
  statusEl.textContent = "";

  if (!("Notification" in window)) {
    statusEl.textContent = "Les notifications ne sont pas supportées sur ce navigateur.";
    return;
  }

  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    statusEl.textContent = "Permission refusée — active les notifs pour ce site dans les réglages.";
    return;
  }

  const title = titleInput.value || "Nouveau message";
  const options = {
    body: bodyInput.value || "",
    icon: currentLogo || DEFAULT_ICON,
    badge: currentLogo || DEFAULT_ICON,
    tag: "fake-notif-" + Date.now(),
  };

  try {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
    statusEl.textContent = "Notif envoyée ✅";
  } catch (e) {
    statusEl.textContent = "Erreur : " + e.message;
  }
}

sendBtn.addEventListener("click", sendNotification);

// PWA install prompt
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.style.display = "block";
});
installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.style.display = "none";
});
window.addEventListener("appinstalled", () => {
  installBtn.style.display = "none";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

buildPresetChips();
applyLogo(currentLogo);
updatePreview();
