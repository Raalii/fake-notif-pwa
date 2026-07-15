const DEFAULT_ICON = "icons/icon-512.svg";
const ASSET_CACHE = "fake-notif-assets-v1";
const LOGO_PATH = "/uploaded-logo";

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
  { sender: "X", title: "X", body: "a vu votre profil 5 fois aujourd'hui", emoji: "👀" },
  { sender: "X", title: "Kylian Mbappé", body: "t'as vu le match hier ?? 👀", emoji: "⚽" },
  { sender: "Instagram", title: "kmbappe", body: "a aimé ta story", emoji: "📸" },
  { sender: "WhatsApp", title: "Kylian Mbappé", body: "Salut frérot, on peut s'appeler ?", emoji: "💬" },
  { sender: "X", title: "Kylian Mbappé", body: "t'as trop la classe frère, on se voit quand ?", emoji: "🔥" },
];

let hasCustomLogo = localStorage.getItem("fakeNotifHasLogo") === "1";
let logoVersion = localStorage.getItem("fakeNotifLogoVersion") || "0";
const previewDataUrl = localStorage.getItem("fakeNotifLogoPreview") || "";

function notificationIconUrl() {
  if (!hasCustomLogo) return new URL(DEFAULT_ICON, location.href).href;
  return new URL(`${LOGO_PATH}?v=${logoVersion}`, location.href).href;
}

function setPreviewImage(dataUrl) {
  const bg = dataUrl || "";
  avatarPreview.style.backgroundImage = bg ? `url(${bg})` : "none";
  notifIcon.style.backgroundImage = bg ? `url(${bg})` : `url(${DEFAULT_ICON})`;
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

// Downscale the picked image (canvas) then store it in Cache Storage under a
// stable same-origin path. Notification icons on Chrome/Windows silently
// ignore data: URIs and fall back to the app icon, so a real fetchable URL
// is required for the custom logo to actually show up in the notification.
function loadImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function resizeToBlob(dataUrl, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error("Conversion impossible"));
        resolve(blob);
      }, "image/png");
    };
    img.onerror = () => reject(new Error("Image invalide"));
    img.src = dataUrl;
  });
}

async function handleLogoFile(file) {
  const dataUrl = await loadImageAsDataUrl(file);
  const blob = await resizeToBlob(dataUrl);

  const cache = await caches.open(ASSET_CACHE);
  await cache.put(LOGO_PATH, new Response(blob, { headers: { "Content-Type": blob.type } }));

  hasCustomLogo = true;
  logoVersion = String(Date.now());
  localStorage.setItem("fakeNotifHasLogo", "1");
  localStorage.setItem("fakeNotifLogoVersion", logoVersion);
  localStorage.setItem("fakeNotifLogoPreview", dataUrl);
  setPreviewImage(dataUrl);
}

logoInput.addEventListener("change", async () => {
  const file = logoInput.files[0];
  if (!file) return;
  statusEl.textContent = "Chargement du logo…";
  try {
    await handleLogoFile(file);
    statusEl.textContent = "Logo mis à jour ✅";
  } catch (e) {
    statusEl.textContent = "Impossible de charger cette image : " + e.message;
  }
});

[senderInput, titleInput, bodyInput].forEach((el) =>
  el.addEventListener("input", updatePreview)
);

async function sendNotification() {
  statusEl.textContent = "";

  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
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
  const icon = notificationIconUrl();
  const options = {
    body: bodyInput.value || "",
    icon,
    badge: DEFAULT_ICON,
    tag: "fake-notif-" + Date.now(),
  };

  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, options);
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
setPreviewImage(previewDataUrl);
updatePreview();
