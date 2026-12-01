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

const logoInput = document.querySelector("#qr-logo");
const logoSize = document.querySelector("#qr-logo-size");
const logoSizeValue = document.querySelector("#qr-logo-size-value");
const removeLogoButton = document.querySelector("#remove-logo");

let currentDownloadUrl = null;
let logoDataUrl = null;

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

// Build the QR SVG with selected colors and optional logo.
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

  let logoMarkup = "";

  if (logoDataUrl) {
    const logoBox = totalSize * (Number(logoSize.value) / 100);
    const logoImageSize = logoBox * 0.76;

    const center = totalSize / 2;
    const boxPosition = center - logoBox / 2;
    const imagePosition = center - logoImageSize / 2;

    logoMarkup = `
      <rect
        x="${boxPosition}"
        y="${boxPosition}"
        width="${logoBox}"
        height="${logoBox}"
        rx="${logoBox * 0.15}"
        fill="#ffffff"
      />
      <image
        href="${logoDataUrl}"
        x="${imagePosition}"
        y="${imagePosition}"
        width="${logoImageSize}"
        height="${logoImageSize}"
        preserveAspectRatio="xMidYMid meet"
      />
    `;
  }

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
      ${logoMarkup}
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
function updateLivePreview() {
  // Only update if a QR code has already been generated.
  if (!preview.querySelector("svg")) {
    return;
  }

  try {
    const type = typeSelect.value;
    const data = Object.fromEntries(new FormData(form));
    const payload = buildQrPayload(type, data);

    const qr = qrcode(0, "H");
    qr.addData(payload, "Byte");
    qr.make();

    const customizedSvg = createCustomizedSvg(qr);

    preview.innerHTML = customizedSvg;

    // Refresh the SVG download too.
    if (currentDownloadUrl) {
      URL.revokeObjectURL(currentDownloadUrl);
    }

    const blob = new Blob([customizedSvg], {
      type: "image/svg+xml;charset=utf-8",
    });

    currentDownloadUrl = URL.createObjectURL(blob);
    download.href = currentDownloadUrl;
  } catch (error) {
    status.textContent = error.message;
  }
}

// Load and validate the selected logo.
logoInput.addEventListener("change", () => {
  const file = logoInput.files[0];

  if (!file) return;

  if (!["image/png", "image/jpeg"].includes(file.type)) {
    status.textContent = "Please select a PNG or JPEG image.";
    logoInput.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    status.textContent = "Logo must be smaller than 2 MB.";
    logoInput.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    logoDataUrl = reader.result;
    removeLogoButton.hidden = false;
    status.textContent = "Logo loaded.";
    updateLivePreview();
  };

  reader.onerror = () => {
    status.textContent = "Unable to read the selected logo.";
  };

  reader.readAsDataURL(file);
});

// Remove the uploaded logo.
removeLogoButton.addEventListener("click", () => {
  logoDataUrl = null;
  logoInput.value = "";
  removeLogoButton.hidden = true;
  updateLivePreview();
});

// Update the displayed logo percentage.
logoSize.addEventListener("input", () => {
  logoSizeValue.textContent = `${logoSize.value}%`;
  updateLivePreview();
});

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

// Live design updates
foregroundColor.addEventListener("input", updateLivePreview);

backgroundColor.addEventListener("input", updateLivePreview);

qrSize.addEventListener("change", updateLivePreview);

logoSize.addEventListener("change", updateLivePreview);
// logoSize.addEventListener("input", () => {
//   logoSizeValue.textContent = `${logoSize.value}%`;
//   updateLivePreview();
// });
