function validateWebUrl(value) {
  const url = new URL(value.trim());

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Please enter a valid HTTP or HTTPS URL.");
  }

  return url.href;
}

function escapeWifi(value) {
  return String(value).replace(/[\\;,:"]/g, "\\$&");
}

function buildQrPayload(type, data) {
  switch (type) {
    case "website":
      return validateWebUrl(data.website);

    case "whatsapp": {
      const phone = data.whatsapp.replace(/\D/g, "");

      if (!/^\d{8,15}$/.test(phone)) {
        throw new Error("Enter a valid WhatsApp number with country code.");
      }

      const message = data.whatsappMessage.trim();

      return `https://wa.me/${phone}${
        message ? `?text=${encodeURIComponent(message)}` : ""
      }`;
    }

    case "phone": {
      const phone = data.phone.trim();

      if (!/^\+?[\d\s().-]{7,20}$/.test(phone)) {
        throw new Error("Enter a valid phone number.");
      }

      return `tel:${phone.replace(/(?!^)\+/g, "").replace(/[\s().-]/g, "")}`;
    }

    case "email": {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        throw new Error("Enter a valid email address.");
      }

      const params = new URLSearchParams();

      if (data.subject.trim()) {
        params.set("subject", data.subject.trim());
      }

      if (data.message.trim()) {
        params.set("body", data.message.trim());
      }

      const query = params.toString();

      return `mailto:${data.email.trim()}${query ? `?${query}` : ""}`;
    }

    case "wifi": {
      const ssid = escapeWifi(data.ssid);
      const security = data.security;

      if (!["WPA", "WEP", "nopass"].includes(security)) {
        throw new Error("Invalid Wi-Fi security type.");
      }

      if (security !== "nopass" && !data.password) {
        throw new Error("Enter the Wi-Fi password.");
      }

      const password = escapeWifi(data.password);

      return `WIFI:T:${security};S:${ssid};P:${
        security === "nopass" ? "" : password
      };;`;
    }

    case "text":
      if (!data.text.trim()) {
        throw new Error("Enter some text.");
      }

      return data.text.trim();

    case "location":
      return validateWebUrl(data.location);

    case "social":
      return validateWebUrl(data.social);

    default:
      throw new Error("Please select a valid QR code type.");
  }
}
