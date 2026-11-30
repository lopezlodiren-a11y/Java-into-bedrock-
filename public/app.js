const fileInput = document.getElementById("modFile");
const dropZone = document.getElementById("dropZone");
const selectedFile = document.getElementById("selectedFile");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const convertBtn = document.getElementById("convertBtn");
const removeFile = document.getElementById("removeFile");
const progressWrap = document.getElementById("progressWrap");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const progressPercent = document.getElementById("progressPercent");
const resultBox = document.getElementById("resultBox");
const resultDetails = document.getElementById("resultDetails");
const downloadLink = document.getElementById("downloadLink");
const errorBox = document.getElementById("errorBox");

let chosenFile = null;
let resultUrl = null;
let ticker = null;

function formatSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
}

function clearMessages() {
  stopTicker();
  errorBox.classList.add("hidden");
  resultBox.classList.add("hidden");
  progressWrap.classList.add("hidden");
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = null;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}

function setFile(file) {
  clearMessages();
  if (!file) return;
  if (!/\.(jar|zip)$/i.test(file.name)) return showError("Choose a Java .jar or .zip archive.");
  if (file.size > 100 * 1024 * 1024) return showError("File is too large. Maximum size is 100 MB.");
  chosenFile = file;
  fileName.textContent = file.name;
  fileSize.textContent = formatSize(file.size);
  selectedFile.classList.remove("hidden");
  dropZone.classList.add("hidden");
  convertBtn.disabled = false;
}

function setProgress(value, label) {
  const safeValue = Math.max(0, Math.min(100, value));
  progressWrap.classList.remove("hidden");
  progressBar.style.width = `${safeValue}%`;
  progressPercent.textContent = `${safeValue}%`;
  progressText.textContent = label;
}

fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
removeFile.addEventListener("click", () => {
  chosenFile = null;
  fileInput.value = "";
  selectedFile.classList.add("hidden");
  dropZone.classList.remove("hidden");
  convertBtn.disabled = true;
  clearMessages();
});

["dragenter", "dragover"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
}));
dropZone.addEventListener("drop", event => setFile(event.dataTransfer.files[0]));

convertBtn.addEventListener("click", async () => {
  if (!chosenFile) return;
  clearMessages();
  convertBtn.disabled = true;
  setProgress(8, "Uploading archive...");

  const data = new FormData();
  data.append("modFile", chosenFile);
  let progress = 8;
  ticker = setInterval(() => {
    progress = Math.min(progress + 3, 88);
    const label = progress < 35
      ? "Uploading archive..."
      : progress < 65
        ? "Inspecting mod archive..."
        : "Extracting compatible textures and building pack...";
    setProgress(progress, label);
  }, 700);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 180000);

  try {
    const response = await fetch("/api/convert", {
      method: "POST",
      body: data,
      signal: controller.signal
    });
    stopTicker();

    if (!response.ok) {
      let message = `Server error (${response.status}).`;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = await response.json().catch(() => ({}));
        if (body.error) message = body.error;
      } else {
        const bodyText = await response.text().catch(() => "");
        if (bodyText) message = bodyText.slice(0, 220);
      }
      throw new Error(message);
    }

    const blob = await response.blob();
    if (!blob.size) throw new Error("The server returned an empty pack. Please try another archive.");

    const disposition = response.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename\*?=(?:UTF-8''|\")?([^\";]+)/i);
    const outputName = match ? decodeURIComponent(match[1].replace(/"/g, "")) : "bedrock-starter.mcpack";
    resultUrl = URL.createObjectURL(blob);
    downloadLink.href = resultUrl;
    downloadLink.download = outputName;

    let summary = {};
    const encoded = response.headers.get("X-Conversion-Summary");
    if (encoded) {
      try { summary = JSON.parse(atob(encoded)); } catch (_) { /* optional header */ }
    }

    setProgress(100, "Bedrock resource-pack starter created!");
    resultDetails.textContent = `${summary.texturesCopied ?? 0} texture(s) copied from ${summary.archiveEntries ?? "the"} archive entries. Java gameplay code is not converted.`;
    resultBox.classList.remove("hidden");
  } catch (error) {
    stopTicker();
    progressWrap.classList.add("hidden");
    if (error.name === "AbortError") {
      showError("The conversion took longer than 3 minutes and was stopped. Try a smaller .jar/.zip file, then check the Render logs.");
    } else {
      showError(error.message || "Conversion failed. Please try again.");
    }
  } finally {
    clearTimeout(timeout);
    stopTicker();
    convertBtn.disabled = !chosenFile;
  }
});

fetch("/api/health")
  .then(response => {
    if (!response.ok) throw new Error("Health check failed");
    return response.json();
  })
  .then(data => {
    if (!data.ok) throw new Error("Service not ready");
  })
  .catch(() => {
    const status = document.querySelector(".server-status");
    if (status) status.innerHTML = "<i></i> Server unavailable";
  });
