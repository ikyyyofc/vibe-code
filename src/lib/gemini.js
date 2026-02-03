import axios from "axios";
import { fileTypeFromBuffer } from "file-type";

// Cache variable biar gak fetch config mulu tiap request (Optimization)
let cachedApiKey = null;

async function getApiKey() {
  if (cachedApiKey) return cachedApiKey;
  
  try {
    const response = await axios.get("https://firebasestorage.googleapis.com/v0/b/gemmy-ai-bdc03.appspot.com/o/remote_config.json?alt=media");
    const encryptedKey = response.data.remote_config[0].gemini_api_key;
    cachedApiKey = decrypt(encryptedKey);
    return cachedApiKey;
  } catch (error) {
    console.error("Gagal ambil config:", error);
    throw new Error("Failed to initialize API Key");
  }
}

function decrypt(encryptedBase64) {
  try {
    const inputBytes = Buffer.from(encryptedBase64, 'base64');
    const keyBytes = Buffer.from('G3mmy@pp_2025_S3cur3K3y!', 'utf-8');
    const outputBytes = Buffer.alloc(inputBytes.length);

    for (let i = 0; i < inputBytes.length; i++) {
      outputBytes[i] = inputBytes[i] ^ keyBytes[i % keyBytes.length];
    }

    return outputBytes.toString('utf-8');
  } catch (e) {
    return null;
  }
}

const CONFIG = {
  BASE_URL: "https://generativelanguage.googleapis.com/v1beta/models/",
  DEFAULT_MODEL: "gemini-2.0-flash-exp", // Update ke model yang lebih cepet/baru
};

const getMimeType = async buffer => {
  try {
    const type = await fileTypeFromBuffer(buffer);
    return type ? type.mime : "application/octet-stream";
  } catch (error) {
    return "application/octet-stream";
  }
};

const isSupportedInlineData = mimeType => {
  const supported = ["image/", "audio/", "video/", "application/pdf", "text/"];
  return supported.some(type => mimeType.startsWith(type));
};

const convertToGeminiFormat = messages => {
  let systemInstruction = null;
  const contents = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      systemInstruction = { role: "user", parts: [{ text: msg.content }] };
      continue;
    }
    const role = msg.role === "assistant" ? "model" : "user";
    contents.push({ role: role, parts: [{ text: msg.content }] });
  }
  return { systemInstruction, contents };
};

export const gemini = async (messages, fileBuffer = null, model = CONFIG.DEFAULT_MODEL) => {
  try {
    const apiKey = await getApiKey();
    const headers = {
        "User-Agent": "okhttp/5.3.2",
        "Accept-Encoding": "gzip",
        "x-goog-api-key": apiKey,
        "x-android-package": "com.jetkite.gemmy",
        "x-android-cert": "037CD2976D308B4EFD63EC63C48DC6E7AB7E5AF2",
        "content-type": "application/json; charset=UTF-8"
    };

    const { systemInstruction, contents } = convertToGeminiFormat(messages);

    if (fileBuffer && Buffer.isBuffer(fileBuffer)) {
      const lastMsg = contents[contents.length - 1];
      const mimeType = await getMimeType(fileBuffer);

      if (isSupportedInlineData(mimeType)) {
        lastMsg.parts = [
          { inlineData: { mimeType: mimeType, data: fileBuffer.toString("base64") } },
          ...lastMsg.parts
        ];
      } else {
        const textContent = fileBuffer.toString("utf-8");
        lastMsg.parts[0].text = `${lastMsg.parts[0].text}\n\n--- FILE CONTENT (${mimeType}) ---\n\n${textContent}`;
      }
    }

    const payload = { 
        contents, 
        tools: [{ googleSearch: {} }] 
    };
    if (systemInstruction) payload.systemInstruction = systemInstruction;

    const url = `${CONFIG.BASE_URL}${model}:generateContent`;
    const response = await axios.post(url, payload, { headers });

    return response.data.candidates[0].content.parts.map(o => o.text).join("");

  } catch (error) {
    console.error(`[Gemini Error]: ${error.message}`);
    return "Maaf, ada error dari server pusat. Coba lagi nanti bro.";
  }
};