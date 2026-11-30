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
let activeRequest = null;

function formatSize(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clearMessages() {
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

function setProgress(value, label) {
  const safeValue = Math.max(0, Math.min(100, value));
  progressWrap.classList.remove("hidden");
  progressBar.style.width = `${safeValue}%`;
  progressPercent.textContent = `${safeValue}%`;
  progressText.textContent = label;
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

fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
removeFile.addEventListener("click", () => {
  if (activeRequest) activeRequest.abort();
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

function readErrorBlob(blob, fallback) {
  return blob.text().then(text => {
    try {
      const parsed = JSON.parse(text);
      return parsed.error || fallback;
    } catch (_) {
      return text.slice(0, 300) || fallback;
    }
  });
}

convertBtn.addEventListener("click", () => {
  if (!chosenFile || activeRequest) return;
  clearMessages();
  convertBtn.disabled = true;
  setProgress(2, "Preparing upload...");

  const data = new FormData();
  data.append("modFile", chosenFile);
  const xhr = new XMLHttpRequest();
  activeRequest = xhr;
  xhr.open("POST", "/api/convert", true);
  xhr.responseType = "blob";
  xhr.timeout = 600000; // 10 minutes, including slow free Render instances

  xhr.upload.addEventListener("progress", event => {
    if (!event.lengthComputable) {
      setProgress(35, "Uploading archive...");
      return;
    }
    const percent = Math.round((event.loaded / event.total) * 70);
    setProgress(Math.max(2, Math.min(72, percent)), "Uploading archive...");
  });

  xhr.upload.addEventListener("load", () => {
    // Upload is finished. The server must now inspect the archive and build the pack.
    setProgress(78, "Upload complete — inspecting archive on server...");
    let displayed = 78;
    const waitTicker = setInterval(() => {
      displayed = Math.min(displayed + 1, 94);
      const label = displayed < 84
        ? "Scanning archive contents..."
        : displayed < 90
          ? "Extracting compatible PNG textures..."
          : "Building Bedrock resource pack...";
      setProgress(displayed, label);
    }, 1800);
    xhr.addEventListener("loadend", () => clearInterval(waitTicker), { once: true });
  });

  xhr.addEventListener("load", async () => {
    if (xhr.status < 200 || xhr.status >= 300) {
      const message = await readErrorBlob(xhr.response, `Server error (${xhr.status}). Check Render Logs for details.`);
      showError(message);
      progressWrap.classList.add("hidden");
      return;
    }

    const blob = xhr.response;
    if (!blob || !blob.size) {
      showError("The server returned an empty pack. Check Render Logs and try another archive.");
      progressWrap.classList.add("hidden");
      return;
    }

    const disposition = xhr.getResponseHeader("Content-Disposition") || "";
    const match = disposition.match(/filename\*?=(?:UTF-8''|\")?([^\";]+)/i);
    let outputName = "bedrock-starter.mcpack";
    if (match) {
      try { outputName = decodeURIComponent(match[1].replace(/\"/g, "")); }
      catch (_) { outputName = match[1].replace(/\"/g, ""); }
    }
    resultUrl = URL.createObjectURL(blob);
    downloadLink.href = resultUrl;
    downloadLink.download = outputName;

    let summary = {};
    const encoded = xhr.getResponseHeader("X-Conversion-Summary");
    if (encoded) {
      try { summary = JSON.parse(atob(encoded)); } catch (_) { /* optional response header */ }
    }

    setProgress(100, "Bedrock resource-pack starter created!");
    resultDetails.textContent = `${summary.texturesCopied ?? 0} texture(s) copied from ${summary.archiveEntries ?? "the"} archive entries. Java gameplay code is not converted.`;
    resultBox.classList.remove("hidden");
  });

  xhr.addEventListener("error", () => {
    showError("Network error while contacting the server. Check your connection and Render service status, then try again.");
    progressWrap.classList.add("hidden");
  });
  xhr.addEventListener("timeout", () => {
    showError("The server did not finish within 10 minutes. Open Render → Logs and send the latest error so the backend issue can be identified.");
    progressWrap.classList.add("hidden");
  });
  xhr.addEventListener("abort", () => {
    if (chosenFile) showError("Conversion was cancelled.");
    progressWrap.classList.add("hidden");
  });
  xhr.addEventListener("loadend", () => {
    activeRequest = null;
    convertBtn.disabled = !chosenFile;
  });
  xhr.send(data);
});

fetch("/api/health", { cache: "no-store" })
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
