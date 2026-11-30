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

function formatSize(bytes) {
  return bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
fileInput.addEventListener("change", () => setFile(fileInput.files[0]));
removeFile.addEventListener("click", () => {
  chosenFile = null;
  fileInput.value = "";
  selectedFile.classList.add("hidden");
  dropZone.classList.remove("hidden");
  convertBtn.disabled = true;
  clearMessages();
});
["dragenter", "dragover"].forEach(type => dropZone.addEventListener(type, e => {
  e.preventDefault(); dropZone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => dropZone.addEventListener(type, e => {
  e.preventDefault(); dropZone.classList.remove("dragover");
}));
dropZone.addEventListener("drop", e => setFile(e.dataTransfer.files[0]));

function setProgress(value, label) {
  progressWrap.classList.remove("hidden");
  progressBar.style.width = `${value}%`;
  progressPercent.textContent = `${value}%`;
  progressText.textContent = label;
}
convertBtn.addEventListener("click", async () => {
  if (!chosenFile) return;
  clearMessages();
  convertBtn.disabled = true;
  setProgress(12, "Uploading archive...");
  const data = new FormData();
  data.append("modFile", chosenFile);
  let progress = 12;
  const ticker = setInterval(() => {
    progress = Math.min(progress + 7, 85);
    setProgress(progress, progress < 40 ? "Inspecting archive..." : "Preparing Bedrock resource pack...");
  }, 260);
  try {
    const response = await fetch("/api/convert", { method: "POST", body: data });
    clearInterval(ticker);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || "Conversion could not be completed.");
    }
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/);
    const outputName = match ? match[1] : "bedrock-starter.mcpack";
    resultUrl = URL.createObjectURL(blob);
    downloadLink.href = resultUrl;
    downloadLink.download = outputName;
    const encoded = response.headers.get("X-Conversion-Summary");
    let summary = {};
    if (encoded) {
      try { summary = JSON.parse(atob(encoded)); } catch (_) {}
    }
    setProgress(100, "Pack starter generated!");
    resultDetails.textContent = `${summary.texturesCopied ?? 0} texture(s) copied from ${summary.archiveEntries ?? "the"} archive entries. Java gameplay code is not converted.`;
    resultBox.classList.remove("hidden");
  } catch (error) {
    clearInterval(ticker);
    progressWrap.classList.add("hidden");
    showError(error.message);
  } finally {
    convertBtn.disabled = !chosenFile;
  }
});

fetch("/api/health").then(r => r.json()).then(data => {
  if (!data.ok) document.querySelector(".server-status").innerHTML = "<i></i> Server issue";
}).catch(() => {
  document.querySelector(".server-status").innerHTML = "<i></i> Server unavailable";
});