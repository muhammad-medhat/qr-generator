const form = document.querySelector("#qr-form");
const urlInput = document.querySelector("#url");
const preview = document.querySelector("#preview");
const download = document.querySelector("#download");
const status = document.querySelector("#status");

let currentDownloadUrl = null;

function generate() {
  preview.replaceChildren();
  download.hidden = true;
  status.textContent = "";

  if (currentDownloadUrl) {
    URL.revokeObjectURL(currentDownloadUrl);
    currentDownloadUrl = null;
  }

  try {
    const value = urlInput.value.trim();

    if (!value) {
      throw new Error("Please enter a website URL.");
    }

    const parsedUrl = new URL(value);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Please enter a valid HTTP or HTTPS URL.");
    }

    const qr = qrcode(0, "M");

    qr.addData(parsedUrl.href, "Byte");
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
    download.download = `${parsedUrl.hostname}-qr.svg`;
    download.hidden = false;

    status.textContent = "QR code generated successfully.";
  } catch (error) {
    status.textContent = error.message || "Could not generate the QR code.";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  generate();
});
