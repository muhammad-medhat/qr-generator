const form = document.querySelector("#qr-form");
const typeSelect = document.querySelector("#qr-type");
const preview = document.querySelector("#preview");
const download = document.querySelector("#download");
const status = document.querySelector("#status");
const wifiSecurity = document.querySelector("#wifi-security");
const wifiPassword = document.querySelector("#wifi-password");

const foregroundColor = document.querySelector("#qr-foreground");
const backgroundColor = document.querySelector("#qr-background");
const qrSize = document.querySelector("#qr-size");

let currentDownloadUrl = null;

// Show fields belonging to the selected QR type.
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
  wifiPassword.disabled = !passwordRequired;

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

// Generate SVG using the QR matrix and selected colors.
function createCustomizedSvg(qr) {
  const count = qr.getModuleCount();
  const margin = 4;
  const cellSize = Number(qrSize.value);
  const totalSize = count + margin * 2;

  let path = "";

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        path += `M${col + margin},${row + margin}h1v1h-1z`;
      }
    }
  }

  const dimension = totalSize * cellSize;

  return `
    <svg xmlns="http://www.w3.org/2000/svg"
         width="${dimension}"
         height="${dimension}"
         viewBox="0 0 ${totalSize} ${totalSize}"
         shape-rendering="crispEdges">
      <rect width="${totalSize}" height="${totalSize}"
            fill="${backgroundColor.value}"/>
      <path d="${path}"
            fill="${foregroundColor.value}"/>
    </svg>
  `.trim();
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

    const customizedSvg = createCustomizedSvg(qr);

    preview.innerHTML = customizedSvg;

    const blob = new Blob([customizedSvg], {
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
