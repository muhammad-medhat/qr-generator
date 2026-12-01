const form = document.querySelector("#qr-form");
const typeSelect = document.querySelector("#qr-type");
const preview = document.querySelector("#preview");
const download = document.querySelector("#download");
const status = document.querySelector("#status");

const wifiSecurity = document.querySelector("#wifi-security");
const wifiPassword = document.querySelector("#wifi-password");

let currentDownloadUrl = null;

// Show the fields belonging to the selected QR type.
function updateFields() {
  const selectedType = typeSelect.value;

  document.querySelectorAll("[data-fields]").forEach((fieldset) => {
    const active = fieldset.dataset.fields === selectedType;

    fieldset.hidden = !active;

    fieldset.querySelectorAll("[data-required]").forEach((input) => {
      input.required = active;
    });
  });

  updateWifiPassword();
}

function updateWifiPassword() {
  const wifiSelected = typeSelect.value === "wifi";
  const passwordRequired = wifiSelected && wifiSecurity.value !== "nopass";

  wifiPassword.required = passwordRequired;
  wifiPassword.disabled = !wifiSelected || !passwordRequired;

  wifiPassword.placeholder = passwordRequired
    ? "Wi-Fi password"
    : "No password required";
}

function clearPreviousResult() {
  preview.replaceChildren();
  download.hidden = true;
  status.textContent = "";

  if (currentDownloadUrl) {
    URL.revokeObjectURL(currentDownloadUrl);
    currentDownloadUrl = null;
  }
}

function generateQR() {
  clearPreviousResult();

  try {
    const type = typeSelect.value;
    const data = Object.fromEntries(new FormData(form));

    const payload = buildQrPayload(type, data);

    const qr = qrcode(0, "H");

    qr.addData(payload, "Byte");
    qr.make();

    const svg = qr.createSvgTag({
      cellSize: 6,
      margin: 4,
    });

    preview.innerHTML = svg;

    const blob = new Blob([svg], {
      type: "image/svg+xml;charset=utf-8",
    });

    currentDownloadUrl = URL.createObjectURL(blob);

    download.href = currentDownloadUrl;
    download.download = `qr-code-${type}.svg`;
    download.hidden = false;

    status.textContent = "QR code generated successfully.";
  } catch (error) {
    status.textContent = error.message || "Unable to generate QR code.";
  }
}

// Events
typeSelect.addEventListener("change", () => {
  updateFields();
  clearPreviousResult();
});

wifiSecurity.addEventListener("change", updateWifiPassword);

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!form.reportValidity()) {
    return;
  }

  generateQR();
});

// Initial state
updateFields();
