import "dotenv/config";
import express from "express";
import path from "path";
import crypto from "crypto";
import fs from "fs";

export async function createExpressApp() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests with 50mb payload limit
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Route - Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  const ADMIN_EMAIL = "adriangabionza1990@gmail.com";
  const PUBLIC_CONFIG_KEYS = [
    "admin_console_link",
    "custom_projects",
    "custom_anime",
    "custom_games",
    "shadow_master_tutorials",
    "custom_tools",
    "deleted_item_ids",
  ];

  const GOOGLE_X509_CERTS_URL =
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
  let cachedFirebaseCerts: Record<string, string> | null = null;
  let cachedCertsExpiresAt = 0;
  let cachedFirebaseProjectId: string | null = null;

  function getFirebaseProjectId(): string | null {
    if (cachedFirebaseProjectId) return cachedFirebaseProjectId;
    try {
      const configPath = path.join(process.cwd(), "firebase-applet-config.json");
      if (fs.existsSync(configPath)) {
        const cfg = JSON.parse(fs.readFileSync(configPath, "utf-8"));
        if (cfg.projectId && !String(cfg.projectId).startsWith("remixed-")) {
          cachedFirebaseProjectId = String(cfg.projectId);
          return cachedFirebaseProjectId;
        }
      }
    } catch (err) {
      console.warn("[FIREBASE AUTH] Config read notice:", err);
    }
    return null;
  }

  async function getFirebasePublicCerts(): Promise<Record<string, string>> {
    const now = Date.now();
    if (cachedFirebaseCerts && now < cachedCertsExpiresAt) {
      return cachedFirebaseCerts;
    }
    const resp = await fetch(GOOGLE_X509_CERTS_URL);
    if (!resp.ok) {
      throw new Error(`Failed to fetch Google Firebase certs (${resp.status})`);
    }
    const certs = (await resp.json()) as Record<string, string>;
    const cc = resp.headers.get("cache-control") || "";
    const maxAgeMatch = cc.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
    cachedFirebaseCerts = certs;
    cachedCertsExpiresAt = now + maxAgeSec * 1000;
    return certs;
  }

  async function verifyFirebaseIdToken(idToken: string, projectId: string) {
    const parts = idToken.split(".");
    if (parts.length !== 3) throw new Error("Malformed JWT");

    const decodeB64Url = (s: string) =>
      Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");

    const header = JSON.parse(decodeB64Url(parts[0]).toString("utf8"));
    const payload = JSON.parse(decodeB64Url(parts[1]).toString("utf8"));
    if (header.alg !== "RS256" || typeof header.kid !== "string") {
      throw new Error("Invalid JWT algorithm or kid");
    }

    const certs = await getFirebasePublicCerts();
    const pemCert = certs[header.kid];
    if (!pemCert) throw new Error("Unknown JWT signing key");

    const verifier = crypto.createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    const validSig = verifier.verify(pemCert, decodeB64Url(parts[2]));
    if (!validSig) throw new Error("Invalid JWT signature");

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= nowSec - 60) {
      throw new Error("Expired token");
    }
    if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
      throw new Error("Invalid token iat");
    }
    if (typeof payload.auth_time !== "number" || payload.auth_time > nowSec + 300) {
      throw new Error("Invalid token auth_time");
    }
    if (payload.aud !== projectId) {
      throw new Error("Invalid token audience");
    }
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
      throw new Error("Invalid token issuer");
    }
    if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 128) {
      throw new Error("Invalid token subject");
    }
    return payload as { email?: string; email_verified?: boolean; sub: string };
  }

  async function verifyFirebaseAdminRequest(req: express.Request): Promise<{ ok: boolean; status: number; email?: string; error?: string }> {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return { ok: false, status: 403, error: "Forbidden: Verified admin Firebase token required" };
    }
    const idToken = authHeader.slice("Bearer ".length).trim();
    if (!idToken) {
      return { ok: false, status: 403, error: "Forbidden: Empty Bearer token" };
    }
    const projectId = getFirebaseProjectId();
    if (!projectId) {
      return { ok: false, status: 500, error: "Firebase Auth verifier not configured" };
    }
    try {
      const decoded = await verifyFirebaseIdToken(idToken, projectId);
      if (!decoded.email_verified || decoded.email?.toLowerCase() !== ADMIN_EMAIL) {
        return { ok: false, status: 403, error: "Forbidden: Admin privileges required" };
      }
      return { ok: true, status: 200, email: decoded.email };
    } catch {
      return { ok: false, status: 403, error: "Forbidden: Invalid or expired Firebase ID token" };
    }
  }

  function filterPublicConfig(config: any) {
    const publicOnly: Record<string, any> = {};
    for (const key of PUBLIC_CONFIG_KEYS) {
      if (config && config[key] !== undefined) {
        publicOnly[key] = config[key];
      }
    }
    return publicOnly;
  }

  function sanitizeConfig(config: any) {
    if (!config) return config;

    // Strict constraint: Filter out any mock/fake/automated suggestions
    if (Array.isArray(config.user_suggestions)) {
      const prevLength = config.user_suggestions.length;
      config.user_suggestions = config.user_suggestions.filter((item: any) => {
        if (!item || !item.text) return false;
        const t = item.text.toLowerCase();
        if (t.includes("shadow driver updater") || 
            t.includes("fallback mirror link") || 
            t.includes("sound bite rate") || 
            t.includes("live tv/anime") ||
            t.includes("automatic shadow driver") ||
            t.includes("heavy usage limit") ||
            t.includes("audio channel")) {
          return false;
        }
        return true;
      });
      if (config.user_suggestions.length !== prevLength) {
        console.log(`[SANITIZER] Purged ${prevLength - config.user_suggestions.length} mock suggestions as mandated by user intent safety guidelines.`);
      }
    }

    // Strict constraint: Filter out any mock/fake/automated appointments
    if (Array.isArray(config.user_appointments)) {
      const prevLength = config.user_appointments.length;
      config.user_appointments = config.user_appointments.filter((item: any) => {
        if (!item) return false;
        const name = (item.name || '').toLowerCase();
        const contact = (item.contact || item.email || '').toLowerCase();
        const id = (item.id || '').toLowerCase();

        // Only filter out obvious test/mock data from character names
        if (name === "cid kagenou" || name === "sherry barnett" || name === "alpha" || name === "cid") {
          return false;
        }
        if (contact.includes("shadow-garden.org") || contact === "cid@academic.net") {
          return false;
        }
        if (id === "ap-1" || id === "ap-2" || id === "ap-dummy" || id.includes("mock") || id.includes("test")) {
          return false;
        }
        return true;
      });
      if (config.user_appointments.length !== prevLength) {
        console.log(`[SANITIZER] Purged ${prevLength - config.user_appointments.length} mock appointments as mandated by user intent safety guidelines.`);
      }
    }

    // Strict constraint: Filter out any mock/fake/automated shoutout or guestbook entries
    if (Array.isArray(config.user_shout_outs)) {
      const prevLength = config.user_shout_outs.length;
      config.user_shout_outs = config.user_shout_outs.filter((item: any) => {
        if (!item || !item.text) return false;
        const t = item.text.toLowerCase();
        const sender = (item.sender || '').toLowerCase();
        if (t.includes("test message") || t.includes("auto-generated") || sender.includes("bot") || sender.includes("system")) {
          return false;
        }
        return true;
      });
      if (config.user_shout_outs.length !== prevLength) {
        console.log(`[SANITIZER] Purged ${prevLength - config.user_shout_outs.length} mock shoutouts as mandated by user intent safety guidelines.`);
      }
    }

    return config;
  }

  async function getDurableConfig() {
    const localPath = path.join(process.cwd(), "public/custom_configs.json");
    const { promises: fsPromises } = await import("fs");

    let currentLocal: any = {};
    try {
      const localData = await fsPromises.readFile(localPath, "utf-8");
      currentLocal = JSON.parse(localData);
    } catch (e) {
      currentLocal = {
        admin_console_link: "https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing",
        custom_projects: [],
        custom_anime: [],
        custom_games: [],
        shadow_master_tutorials: [],
        custom_tools: [],
        deleted_item_ids: [],
        user_suggestions: [],
        user_appointments: [],
        user_shout_outs: [],
        user_activity_logs: [],
        chatbot_passcodes: []
      };
    }

    const sanitized = sanitizeConfig(currentLocal);
    const rawClean = JSON.stringify(sanitized);
    const rawIncoming = JSON.stringify(currentLocal);
    if (rawClean !== rawIncoming) {
      saveDurableConfig(sanitized).catch(() => {});
    }

    return sanitized;
  }

  async function saveDurableConfig(newConfig: any) {
    const localPath = path.join(process.cwd(), "public/custom_configs.json");
    const sanitizedConfig = sanitizeConfig(newConfig);

    try {
      fs.writeFileSync(localPath, JSON.stringify(sanitizedConfig, null, 2), "utf-8");
    } catch (err) {
      console.warn("[CONFIG] Failed to save config to local fallback file:", err);
    }
  }

  // Helper to persist generated passcodes
  async function savePasscodesToConfig(codes: string[]) {
    try {
      const config = await getDurableConfig();

      if (!config.chatbot_passcodes) {
        config.chatbot_passcodes = [];
      }

      let updated = false;
      codes.forEach(code => {
        if (code && typeof code === 'string') {
          const cleanCode = code.trim();
          if (cleanCode && !config.chatbot_passcodes.includes(cleanCode)) {
            config.chatbot_passcodes.push(cleanCode);
            updated = true;
          }
        }
      });

      if (updated) {
        saveDurableConfig(config).catch(() => {});
      }
    } catch (err) {
      console.warn("Failed to persist passcodes:", err);
    }
  }

  // API Route - Validate Passcode globally (works outside the studio across tabs and browsers)
  app.post("/api/validate-passcode", async (req, res) => {
    const { passcode } = req.body;
    if (!passcode) {
      return res.json({ valid: false });
    }
    const entered = passcode.trim();
    const enteredLower = entered.toLowerCase();

    try {
      const config = await getDurableConfig();
      const passcodesList: string[] = config.chatbot_passcodes || [];
      const found = passcodesList.find(c => 
        c && (entered === c || enteredLower === c.toLowerCase())
      );

      if (found) {
        return res.json({ valid: true, matchedCode: found });
      }
    } catch (err) {
      console.warn("Error reading passcode validation:", err);
    }

    return res.json({ valid: false });
  });

  // API Route - Register Passcode globally (Admin only)
  app.post("/api/register-passcode", async (req, res) => {
    const authCheck = await verifyFirebaseAdminRequest(req);
    if (!authCheck.ok) {
      return res.status(authCheck.status).json({ success: false, error: authCheck.error });
    }
    const { passcode } = req.body;
    if (passcode && typeof passcode === 'string') {
      await savePasscodesToConfig([passcode]);
      return res.json({ success: true });
    }
    return res.json({ success: false });
  });

  // Helper to fetch with manual redirects, preserving all custom headers (User-Agent, Cookie, Range) and managing Cookie jars
  async function fetchWithManualRedirect(
    url: string,
    headers: Record<string, string>,
    maxRedirects = 8
  ): Promise<{ response: Response; finalUrl: string; cookies: string }> {
    let currentUrl = url;
    let currentHeaders = { ...headers };
    let redirectCount = 0;

    // Cookie map to preserve session state
    const cookieMap: Record<string, string> = {};

    // Seed cookie map with any input Cookie headers
    const inputCookie = currentHeaders["Cookie"] || currentHeaders["cookie"];
    if (inputCookie) {
      inputCookie.split(";").forEach(c => {
        const parts = c.trim().split("=");
        if (parts.length >= 2) {
          cookieMap[parts[0]] = parts.slice(1).join("=");
        }
      });
    }

    while (redirectCount < maxRedirects) {
      // Re-compile Current Cookie Header
      const cookieStr = Object.entries(cookieMap)
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
      if (cookieStr) {
        currentHeaders["Cookie"] = cookieStr;
      }

      const res = await fetch(currentUrl, {
        headers: currentHeaders,
        redirect: "manual"
      });

      // Extract and save cookies from set-cookie headers
      let setCookies: string[] = [];
      if (typeof res.headers.getSetCookie === "function") {
        setCookies = res.headers.getSetCookie();
      } else {
        const raw = res.headers.get("set-cookie");
        if (raw) {
          setCookies = [raw];
        }
      }

      for (const rawCookie of setCookies) {
        const firstPart = rawCookie.split(";")[0];
        const match = firstPart.trim().split("=");
        if (match.length >= 2) {
          cookieMap[match[0]] = match.slice(1).join("=");
        }
      }

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) {
          return { 
            response: res, 
            finalUrl: currentUrl, 
            cookies: Object.entries(cookieMap).map(([k, v]) => `${k}=${v}`).join("; ") 
          };
        }

        if (location.startsWith("/")) {
          const urlObj = new URL(currentUrl);
          currentUrl = `${urlObj.protocol}//${urlObj.host}${location}`;
        } else {
          currentUrl = location;
        }

        redirectCount++;
        continue;
      }

      return { 
        response: res, 
        finalUrl: currentUrl, 
        cookies: Object.entries(cookieMap).map(([k, v]) => `${k}=${v}`).join("; ") 
      };
    }

    throw new Error("Max redirects exceeded inside video server proxy");
  }

  // API Route - Google Drive Native Video Streaming Proxy
  app.get("/api/video-proxy", async (req, res) => {
    const fileId = req.query.id as string;
    if (!fileId) {
      return res.status(400).send("File ID is required");
    }

    try {
      const initialUrl = `https://docs.google.com/uc?export=download&id=${fileId}`;
      const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

      // 1. Fetch initial head or page to see if there's a virus warning or confirm is required
      let { response, finalUrl, cookies } = await fetchWithManualRedirect(initialUrl, {
        "User-Agent": userAgent
      });

      let targetUrl = finalUrl;
      const headersToSend: Record<string, string> = {
        "User-Agent": userAgent
      };
      if (cookies) {
        headersToSend["Cookie"] = cookies;
      }

      const contentType = response.headers.get("content-type") || "";

      // If Google Drive returns an HTML sheet instead of a direct file flow, extract confirmation token and uuid code
      if (contentType.includes("html")) {
        const htmlText = await response.text();
        let confirmToken = "";
        let uuidToken = "";

        console.log(`[Video Proxy] HTML warning response received, size: ${htmlText.length}. Parsing tokens for fileId: ${fileId}...`);

        const confirmMatch = htmlText.match(/name=["']confirm["']\s+value=["']([^"']+)["']/i) || 
                             htmlText.match(/value=["']([^"']+)["']\s+name=["']confirm["']/i) ||
                             htmlText.match(/id=["']confirm["']\s+value=["']([^"']+)["']/i) ||
                             htmlText.match(/confirm=([^&'"\s>]+)/i);
        if (confirmMatch) {
          confirmToken = confirmMatch[1];
          console.log(`[Video Proxy] Extracted focus confirm token: "${confirmToken}"`);
        }

        const uuidMatch = htmlText.match(/name=["']uuid["']\s+value=["']([^"']+)["']/i) || 
                          htmlText.match(/value=["']([^"']+)["']\s+name=["']uuid["']/i);
        if (uuidMatch) {
          uuidToken = uuidMatch[1];
        }

        if (!confirmToken) {
          // Extensive array of extraction attempts for robust token parsing
          const extractionRegexes: [string, RegExp][] = [
            ["url-query", /confirm=([^&'"\s>]+)/],
            ["href-attrs-double", /href="[^"]*?confirm=([^&"]+)/],
            ["href-attrs-single", /href='[^']*?confirm=([^&']+)/],
            ["action-attrs-double", /action="[^"]*?confirm=([^&"]+)/],
            ["action-attrs-single", /action='[^']*?confirm=([^&']+)/],
            ["js-var-confirm_token", /confirm_token\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-confirm", /confirm\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-_confirm_token", /_confirm_token\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-confirmToken", /confirmToken\s*=\s*['"]([^'"]+)['"]/i],
            ["js-object-confirm", /['"]?confirm['"]?\s*:\s*['"]([^'"]+)['"]/i],
            ["js-array-confirm", /['"]?confirm['"]?\s*,\s*['"]([^'"]+)['"]/i]
          ];

          for (const [label, reg] of extractionRegexes) {
            const match = htmlText.match(reg);
            if (match && match[1]) {
              confirmToken = match[1];
              console.log(`[Video Proxy] SUCCESS: Extracted confirm token fallback using regex [${label}]: "${confirmToken}"`);
              break;
            }
          }
        }

        if (confirmToken) {
          targetUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=${confirmToken}`;
          if (uuidToken) {
            targetUrl += `&uuid=${uuidToken}`;
          }
          const downloadWarningCookie = `download_warning_${fileId}=${confirmToken}`;
          
          let setCookies: string[] = [];
          if (typeof response.headers.getSetCookie === "function") {
            setCookies = response.headers.getSetCookie();
          } else {
            const raw = response.headers.get("set-cookie");
            if (raw) setCookies = [raw];
          }
          const additionalCookies = setCookies.map(c => c.split(";")[0]).join("; ");
          let finalCookies = cookies || "";
          if (additionalCookies) {
            finalCookies = finalCookies ? `${finalCookies}; ${additionalCookies}` : additionalCookies;
          }
          finalCookies = finalCookies ? `${finalCookies}; ${downloadWarningCookie}` : downloadWarningCookie;
          headersToSend["Cookie"] = finalCookies;
        }
      }

      // 2. Add client's Range header so browsers can seek seamlessly through the video
      if (req.headers.range) {
        headersToSend["Range"] = req.headers.range;
      }

      // 3. Initiate the final redirect stream fetch
      const { response: streamResponse } = await fetchWithManualRedirect(targetUrl, headersToSend);

      // Forward headers and status code cleanly to the client
      res.status(streamResponse.status);
      res.setHeader("accept-ranges", "bytes");

      const copyHeaders = ["content-type", "content-length", "content-range", "cache-control", "content-disposition"];
      for (const h of copyHeaders) {
        const val = streamResponse.headers.get(h);
        if (val) {
          if (h === "content-type" && val === "application/octet-stream") {
            // Force browser native video engine to recognize video container streams rather than standard binaries
            res.setHeader(h, "video/mp4");
          } else {
            res.setHeader(h, val);
          }
        }
      }

      // 4. Transform Web Stream to Node readable stream and pipe directly to our recipient client response
      if (streamResponse.body) {
        const { Readable } = await import("stream");
        Readable.fromWeb(streamResponse.body as any).pipe(res);
      } else {
        res.status(404).send("Failed to retrieve file stream");
      }
    } catch (err: any) {
      console.error("Error in video proxy:", err);
      res.status(500).send("Video proxy error: " + err.message);
    }
  });

  // API Route - Google Drive Direct Download Proxy
  app.get("/api/download-proxy", async (req, res) => {
    const fileId = req.query.id as string;
    const fileName = req.query.name as string || "downloaded-file";

    if (!fileId) {
      return res.status(400).send("File ID is required");
    }

    try {
      const initialUrl = `https://docs.google.com/uc?export=download&id=${fileId}`;
      const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

      let { response, finalUrl, cookies } = await fetchWithManualRedirect(initialUrl, {
        "User-Agent": userAgent
      });

      let targetUrl = finalUrl;
      const headersToSend: Record<string, string> = {
        "User-Agent": userAgent
      };
      if (cookies) {
        headersToSend["Cookie"] = cookies;
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("html")) {
        const htmlText = await response.text();
        let confirmToken = "";
        let uuidToken = "";

        console.log(`[Proxy] HTML response received, size: ${htmlText.length}. Parsing tokens for fileId: ${fileId}...`);

        const confirmMatch = htmlText.match(/name=["']confirm["']\s+value=["']([^"']+)["']/i) || 
                             htmlText.match(/value=["']([^"']+)["']\s+name=["']confirm["']/i) ||
                             htmlText.match(/id=["']confirm["']\s+value=["']([^"']+)["']/i) ||
                             htmlText.match(/confirm=([^&'"\s>]+)/i);
        if (confirmMatch) {
          confirmToken = confirmMatch[1];
        }

        const uuidMatch = htmlText.match(/name=["']uuid["']\s+value=["']([^"']+)["']/i) || 
                          htmlText.match(/value=["']([^"']+)["']\s+name=["']uuid["']/i);
        if (uuidMatch) {
          uuidToken = uuidMatch[1];
        }

        if (!confirmToken) {
          // Extensive array of extraction attempts for robust token parsing
          const extractionRegexes: [string, RegExp][] = [
            ["url-query", /confirm=([^&'"\s>]+)/],
            ["href-attrs-double", /href="[^"]*?confirm=([^&"]+)/],
            ["href-attrs-single", /href='[^']*?confirm=([^&']+)/],
            ["action-attrs-double", /action="[^"]*?confirm=([^&"]+)/],
            ["action-attrs-single", /action='[^']*?confirm=([^&']+)/],
            ["js-var-confirm_token", /confirm_token\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-confirm", /confirm\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-_confirm_token", /_confirm_token\s*=\s*['"]([^'"]+)['"]/i],
            ["js-var-confirmToken", /confirmToken\s*=\s*['"]([^'"]+)['"]/i],
            ["js-object-confirm", /['"]?confirm['"]?\s*:\s*['"]([^'"]+)['"]/i],
            ["js-array-confirm", /['"]?confirm['"]?\s*,\s*['"]([^'"]+)['"]/i]
          ];

          for (const [label, reg] of extractionRegexes) {
            const match = htmlText.match(reg);
            if (match && match[1]) {
              confirmToken = match[1];
              console.log(`[Proxy] SUCCESS: Extracted confirm token fallback using regex [${label}]: "${confirmToken}"`);
              break;
            }
          }
        }

        if (!confirmToken) {
          console.warn(`[Proxy] WARNING: No confirm token extracted for fileId: ${fileId}. HTML Snippet:`);
          const lines = htmlText.split("\n");
          let loggedCount = 0;
          for (const line of lines) {
            const lowerLine = line.toLowerCase();
            if (lowerLine.includes("confirm") || lowerLine.includes("warning") || lowerLine.includes("download") || lowerLine.includes("form") || lowerLine.includes("captcha")) {
              console.warn(`  Line ${loggedCount + 1}: ${line.trim().substring(0, 300)}`);
              loggedCount++;
              if (loggedCount > 25) break;
            }
          }
        }

        if (confirmToken) {
          targetUrl = `https://docs.google.com/uc?export=download&confirm=${confirmToken}&id=${fileId}`;
          if (uuidToken) {
            targetUrl += `&uuid=${uuidToken}`;
          }
          const downloadWarningCookie = `download_warning_${fileId}=${confirmToken}`;
          
          let setCookies: string[] = [];
          if (typeof response.headers.getSetCookie === "function") {
            setCookies = response.headers.getSetCookie();
          } else {
            const raw = response.headers.get("set-cookie");
            if (raw) setCookies = [raw];
          }
          const additionalCookies = setCookies.map(c => c.split(";")[0]).join("; ");
          let finalCookies = cookies || "";
          if (additionalCookies) {
            finalCookies = finalCookies ? `${finalCookies}; ${additionalCookies}` : additionalCookies;
          }
          finalCookies = finalCookies ? `${finalCookies}; ${downloadWarningCookie}` : downloadWarningCookie;
          headersToSend["Cookie"] = finalCookies;

          console.log(`[Proxy] Configured warning bypass target URL: ${targetUrl}`);
        } else {
          console.warn(`[Proxy] Token extraction failed. Redirecting directly to native Google warning page.`);
          try {
            const fs = await import("fs");
            fs.appendFileSync(path.join(process.cwd(), "download_logs.txt"), `[${new Date().toISOString()}] [File ${fileId}] Token extraction failed. Redirected to download page.\n`);
          } catch (e) {}
          return res.redirect(`https://docs.google.com/uc?export=download&id=${fileId}`);
        }
      }

      console.log(`[Proxy] Fetching final target stream url: ${targetUrl}`);
      const { response: streamResponse } = await fetchWithManualRedirect(targetUrl, headersToSend);

      const finalContentType = streamResponse.headers.get("content-type") || "";
      if (finalContentType.toLowerCase().includes("html")) {
        console.warn(`[Proxy] Stream response is HTML instead of file. Redirecting directly to native Google warning page.`);
        try {
          const fs = await import("fs");
          fs.appendFileSync(path.join(process.cwd(), "download_logs.txt"), `[${new Date().toISOString()}] [File ${fileId}] Stream is still HTML. Redirected to download page.\n`);
        } catch (e) {}
        return res.redirect(`https://docs.google.com/uc?export=download&id=${fileId}`);
      }

      try {
        const fs = await import("fs");
        fs.appendFileSync(path.join(process.cwd(), "download_logs.txt"), `[${new Date().toISOString()}] [File ${fileId}] SUCCESS: Streamed genuine file content: ${fileName}\n`);
      } catch (e) {}

      res.status(streamResponse.status);
      
      // Copy over headers
      const copyHeaders = ["content-type", "content-length", "cache-control"];
      for (const h of copyHeaders) {
        const val = streamResponse.headers.get(h);
        if (val) {
          res.setHeader(h, val);
        }
      }

      // Explicitly set content-disposition to trigger browser-native download
      res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(fileName)}"`);

      if (streamResponse.body) {
        const { Readable } = await import("stream");
        Readable.fromWeb(streamResponse.body as any).pipe(res);
      } else {
        res.status(404).send("Failed to retrieve file stream");
      }
    } catch (err: any) {
      console.error("Error in download proxy:", err);
      res.status(500).send("Download proxy error: " + err.message);
    }
  });

  // Google Drive API Token Memory Cache (in-memory only; never persisted to disk or Firestore)
  let serverDriveToken: string | null = null;
  try {
    const legacyTokenPath = path.join(process.cwd(), "shadow_gdrive_config.json");
    if (fs.existsSync(legacyTokenPath)) {
      fs.unlinkSync(legacyTokenPath);
    }
  } catch (_) {}

  const getServerDriveToken = async (): Promise<string | null> => {
    return serverDriveToken;
  };

  const persistServerDriveToken = (token: string) => {
    if (!token) return;
    serverDriveToken = token;
  };

  // API Route - Google Drive Files & Audio Scanner Proxy
  app.get("/api/drive/files", async (req, res) => {
    const accessToken = (req.headers.authorization || "").replace("Bearer ", "").trim() || (req.query.accessToken as string);
    if (accessToken) {
      persistServerDriveToken(accessToken);
    }

    if (!accessToken && !serverDriveToken) {
      return res.status(401).json({ error: "Missing Google OAuth access token" });
    }

    const tokenToUse = accessToken || serverDriveToken;

    try {
      const folderId = req.query.folderId as string;
      const search = req.query.search as string;
      const pageToken = req.query.pageToken as string;
      const pageSize = req.query.pageSize || "100";

      let queryConditions: string[] = ["trashed = false"];

      let targetFolderId = folderId;

      // If no folderId was specified, try to find a folder named "Music" / "music" / "Music Folder" / "My Music"
      if (!targetFolderId && !search) {
        try {
          const findUrl = new URL("https://www.googleapis.com/drive/v3/files");
          findUrl.searchParams.set("q", "(name = 'Music' or name = 'music' or name = 'Music Folder' or name = 'MY MUSIC' or name = 'My Music') and mimeType = 'application/vnd.google-apps.folder' and trashed = false");
          findUrl.searchParams.set("pageSize", "5");
          findUrl.searchParams.set("fields", "files(id, name)");
          const findRes = await fetch(findUrl.toString(), {
            headers: { Authorization: `Bearer ${tokenToUse}` }
          });
          if (findRes.ok) {
            const findData = await findRes.json();
            if (findData.files && findData.files.length > 0) {
              targetFolderId = findData.files[0].id;
              console.log(`[Drive API] Auto-targeted Music folder: "${findData.files[0].name}" (${targetFolderId})`);
            }
          }
        } catch (e) {
          console.warn("[Drive API] Error finding Music folder:", e);
        }
      }

      if (targetFolderId) {
        queryConditions.push(`'${targetFolderId}' in parents`);
      }

      // ALWAYS enforce audio files + subfolders condition to filter out photos, zip files, videos, docs!
      queryConditions.push("(mimeType contains 'audio' or mimeType = 'application/vnd.google-apps.folder' or name contains '.mp3' or name contains '.m4a' or name contains '.flac' or name contains '.wav' or name contains '.ogg' or name contains '.aac' or name contains '.wma' or name contains '.opus' or name contains '.aiff')");

      if (search) {
        queryConditions.push(`name contains '${search.replace(/'/g, "\\'")}'`);
      }

      const q = queryConditions.join(" and ");
      const url = new URL("https://www.googleapis.com/drive/v3/files");
      url.searchParams.set("q", q);
      url.searchParams.set("pageSize", pageSize.toString());
      url.searchParams.set("fields", "nextPageToken, files(id, name, mimeType, size, createdTime, webViewLink, webContentLink, thumbnailLink, parents)");
      url.searchParams.set("orderBy", "folder,name");
      if (pageToken) {
        url.searchParams.set("pageToken", pageToken);
      }

      const gRes = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${tokenToUse}`
        }
      });

      if (!gRes.ok) {
        const errText = await gRes.text();
        return res.status(gRes.status).send(errText);
      }

      const data = await gRes.json();
      return res.json(data);
    } catch (err: any) {
      console.error("[Drive API Proxy] Error listing files:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  // Helper to fetch Google Drive File metadata
  async function fetchDriveFileInfo(fileId: string, customToken?: string): Promise<{ fileId: string; name: string }> {
    const tokenToUse = customToken || (await getServerDriveToken()) || "";

    if (tokenToUse) {
      try {
        const apiUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,mimeType`;
        const gRes = await fetch(apiUrl, {
          headers: { Authorization: `Bearer ${tokenToUse}` }
        });
        if (gRes.ok) {
          const gData = await gRes.json();
          if (gData && gData.name) {
            return { fileId, name: gData.name.trim() };
          }
        }
      } catch (e) {
        console.warn(`[Drive v3 API File Info] Error for ${fileId}:`, e);
      }
    }

    try {
      const fileUrl = `https://drive.google.com/file/d/${fileId}/view`;
      const res = await fetch(fileUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9"
        }
      });

      if (res.ok) {
        const html = await res.text();

        // 1. Check og:title meta tag
        const ogMatch = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i) ||
                        html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:title["']/i);
        if (ogMatch && ogMatch[1]) {
          let title = ogMatch[1].trim();
          if (title && !title.toLowerCase().includes("google drive")) {
            return { fileId, name: title };
          }
        }

        // 2. Check <title> tag: "Song Name.mp3 - Google Drive"
        const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
        if (titleMatch && titleMatch[1]) {
          let t = titleMatch[1].replace(/\s*-\s*Google\s*Drive\s*$/i, "").trim();
          if (t && !t.toLowerCase().includes("google drive") && t !== "Google Drive") {
            return { fileId, name: t };
          }
        }

        // 3. Match JS item payloads
        const jsMatch = html.match(new RegExp(`"${fileId}"\\s*,\\s*"([^"]+)"`, "i")) ||
                        html.match(/"name"\s*:\s*"([^"]+\.(?:mp3|m4a|flac|wav|ogg|aac|wma|opus))"/i);
        if (jsMatch && jsMatch[1]) {
          return { fileId, name: jsMatch[1].trim() };
        }
      }
    } catch (e) {
      console.warn(`[Drive File Info] Error fetching info for ${fileId}:`, e);
    }

    return { fileId, name: `Audio Track ${fileId.substring(0, 6)}` };
  }

  // API Route - Get File Info for single Drive file
  app.get("/api/drive/file-info", async (req, res) => {
    const fileId = (req.query.fileId as string || "").trim();
    if (!fileId) return res.status(400).json({ error: "fileId required" });
    const tokenToUse = (req.headers.authorization || "").replace("Bearer ", "").trim() || (await getServerDriveToken()) || "";
    const info = await fetchDriveFileInfo(fileId, tokenToUse);
    return res.json(info);
  });

  // API Route - Direct Music Sync from Google Drive (including subfolders as playlists)
  app.get("/api/drive/sync-music", async (req, res) => {
    const accessToken = (req.headers.authorization || "").replace("Bearer ", "").trim() || (req.query.accessToken as string) || (await getServerDriveToken()) || "";

    if (!accessToken) {
      return res.status(401).json({ error: "Missing Google Drive access token. Please sign in with Google." });
    }
    persistServerDriveToken(accessToken);

    try {
      const fetchDriveQuery = async (q: string) => {
        const items: any[] = [];
        let pageToken: string | undefined = undefined;
        let pages = 0;
        while (pages < 25) {
          pages++;
          const url = new URL("https://www.googleapis.com/drive/v3/files");
          url.searchParams.set("q", q);
          url.searchParams.set("pageSize", "200");
          url.searchParams.set("fields", "nextPageToken, files(id, name, mimeType, size, parents, webViewLink, webContentLink)");
          url.searchParams.set("orderBy", "folder,name");
          if (pageToken) url.searchParams.set("pageToken", pageToken);

          const gRes = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${accessToken}` }
          });
          if (!gRes.ok) {
            const errText = await gRes.text();
            const err: any = new Error(errText);
            err.status = gRes.status;
            throw err;
          }
          const data = await gRes.json();
          if (Array.isArray(data.files)) items.push(...data.files);
          pageToken = data.nextPageToken;
          if (!pageToken || !data.files?.length) break;
        }
        return items;
      };

      // 1. Search for a folder named "Music" / "music" / "My Music" / "Music Folder"
      const candidateFolders = await fetchDriveQuery(
        "(name = 'Music' or name = 'music' or name = 'MY MUSIC' or name = 'My Music' or name = 'Music Folder') and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
      );
      const targetFolderId: string | null = candidateFolders.length > 0 ? candidateFolders[0].id : null;

      const audioCondition = "(mimeType contains 'audio' or name contains '.mp3' or name contains '.m4a' or name contains '.flac' or name contains '.wav' or name contains '.ogg' or name contains '.aac' or name contains '.wma' or name contains '.opus')";
      const folderPlaylists: string[] = [];
      const collectedFiles: Array<{ fileId: string; name: string; size?: string; mimeType?: string; playlists: string[]; webViewLink?: string; webContentLink?: string }> = [];
      const seenFileIds = new Set<string>();

      const addAudioFile = (f: any, playlistName?: string) => {
        if (!f || !f.id || f.mimeType === "application/vnd.google-apps.folder") return;
        if (seenFileIds.has(f.id)) {
          if (playlistName) {
            const existing = collectedFiles.find(x => x.fileId === f.id);
            if (existing && !existing.playlists.includes(playlistName)) {
              existing.playlists.push(playlistName);
            }
          }
          return;
        }
        seenFileIds.add(f.id);
        collectedFiles.push({
          fileId: f.id,
          name: f.name,
          size: f.size,
          mimeType: f.mimeType,
          webViewLink: f.webViewLink,
          webContentLink: f.webContentLink,
          playlists: playlistName ? [playlistName] : []
        });
      };

      if (targetFolderId) {
        // 2a. Get audio files directly inside the root Music folder
        const rootFiles = await fetchDriveQuery(`'${targetFolderId}' in parents and trashed = false and ${audioCondition}`);
        for (const f of rootFiles) addAudioFile(f);

        // 2b. Get subfolders inside Music folder -> each subfolder becomes a playlist
        const subfolders = await fetchDriveQuery(`'${targetFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
        for (const sub of subfolders) {
          if (!sub.name) continue;
          if (!folderPlaylists.includes(sub.name)) {
            folderPlaylists.push(sub.name);
          }
          const subFiles = await fetchDriveQuery(`'${sub.id}' in parents and trashed = false and ${audioCondition}`);
          for (const f of subFiles) {
            addAudioFile(f, sub.name);
          }
        }
      }

      // 3. Fallback: if Music folder had 0 files or doesn't exist, scan all audio files across Drive and group by parent folder
      if (collectedFiles.length === 0) {
        const allAudio = await fetchDriveQuery(`trashed = false and ${audioCondition}`);
        const parentIds = Array.from(new Set(allAudio.flatMap(f => Array.isArray(f.parents) ? f.parents : []).filter(Boolean)));
        const parentNameMap = new Map<string, string>();
        for (const pid of parentIds.slice(0, 30)) {
          try {
            const pRes = await fetch(`https://www.googleapis.com/drive/v3/files/${pid}?fields=id,name`, {
              headers: { Authorization: `Bearer ${accessToken}` }
            });
            if (pRes.ok) {
              const pData = await pRes.json();
              if (pData?.name && pData.name.toLowerCase() !== "my drive") {
                parentNameMap.set(pid, pData.name);
                if (!folderPlaylists.includes(pData.name)) {
                  folderPlaylists.push(pData.name);
                }
              }
            }
          } catch (_) {}
        }

        for (const f of allAudio) {
          const firstParent = Array.isArray(f.parents) ? f.parents[0] : undefined;
          const pName = firstParent ? parentNameMap.get(firstParent) : undefined;
          addAudioFile(f, pName);
        }
      }

      return res.json({
        folderId: targetFolderId,
        playlists: ["All", ...folderPlaylists],
        count: collectedFiles.length,
        files: collectedFiles
      });
    } catch (err: any) {
      console.error("[Drive Sync Music] Error:", err);
      const status = err?.status && typeof err.status === "number" ? err.status : 500;
      return res.status(status).json({ error: err.message });
    }
  });

  // API Route - Google Drive Folder Scanner
  app.get("/api/drive/scan-folder", async (req, res) => {
    const folderId = (req.query.folderId as string || "").trim();
    if (!folderId) {
      return res.status(400).json({ error: "Folder ID required" });
    }

    const tokenToUse = (req.headers.authorization || "").replace("Bearer ", "").trim() || (await getServerDriveToken()) || "";

    const tracksFound: Array<{ fileId: string; name: string }> = [];

    // 1. Try Google Drive API v3 with OAuth Token if token exists
    if (tokenToUse) {
      try {
        const q = `'${folderId}' in parents and trashed = false and (mimeType contains 'audio' or name contains '.mp3' or name contains '.m4a' or name contains '.flac' or name contains '.wav' or name contains '.ogg' or name contains '.aac' or name contains '.wma' or name contains '.opus')`;
        const url = new URL("https://www.googleapis.com/drive/v3/files");
        url.searchParams.set("q", q);
        url.searchParams.set("pageSize", "500");
        url.searchParams.set("fields", "files(id, name, mimeType, size)");

        const gRes = await fetch(url.toString(), {
          headers: { Authorization: `Bearer ${tokenToUse}` }
        });

        if (gRes.ok) {
          const data = await gRes.json();
          if (data.files && Array.isArray(data.files)) {
            for (const f of data.files) {
              tracksFound.push({ fileId: f.id, name: f.name });
            }
          }
        }
      } catch (e) {
        console.warn("[Drive Folder Scan] OAuth API query failed:", e);
      }
    }

    // 2. Fallback: If no token or no tracks found, fetch embedded folder view for public shared folders
    if (tracksFound.length === 0) {
      try {
        const publicUrls = [
          `https://drive.google.com/embeddedfolderview?id=${folderId}`,
          `https://drive.google.com/drive/folders/${folderId}`
        ];

        for (const pUrl of publicUrls) {
          if (tracksFound.length > 0) break;

          const pRes = await fetch(pUrl, {
            headers: {
              "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              "Accept-Language": "en-US,en;q=0.9"
            }
          });

          if (pRes.ok) {
            const html = await pRes.text();
            
            // Regex match file entries in public folder HTML
            const idMatches = html.match(/\/file\/d\/([a-zA-Z0-9_-]{20,50})/g) || [];
            const uniqueIds = Array.from(new Set(idMatches.map(m => m.replace("/file/d/", ""))));

            for (const fid of uniqueIds) {
              let name = "";
              
              // Try multiple regex patterns on folder HTML
              const r1 = new RegExp(`"${fid}"\\s*,\\s*"([^"]+)"`, "i");
              const r2 = new RegExp(`"\\[\\s*"${fid}"\\s*,\\s*"([^"]+)"`, "i");
              const r3 = new RegExp(`"${fid}"[^\\]]*?"([^"]+\\.(?:mp3|m4a|flac|wav|ogg|aac|wma|opus))"`, "i");

              const m1 = html.match(r1) || html.match(r2) || html.match(r3);
              if (m1 && m1[1] && !m1[1].startsWith("http")) {
                name = m1[1].trim();
              }

              tracksFound.push({ fileId: fid, name: name || `Audio Track ${fid.substring(0, 6)}` });
            }
          }
        }
      } catch (e) {
        console.warn("[Drive Folder Scan] Public folder fetch failed:", e);
      }
    }

    // 3. For any track where the name wasn't found or starts with "Audio Track", resolve exact name concurrently
    const unresolved = tracksFound.filter(t => !t.name || t.name.startsWith("Audio Track "));
    if (unresolved.length > 0) {
      console.log(`[Drive Folder Scan] Fetching exact file info for ${unresolved.length} unresolved tracks...`);
      
      // Batch fetch in chunks of 10 to avoid overwhelming network
      const chunkSize = 10;
      for (let i = 0; i < unresolved.length; i += chunkSize) {
        const chunk = unresolved.slice(i, i + chunkSize);
        const resolvedResults = await Promise.all(
          chunk.map(item => fetchDriveFileInfo(item.fileId))
        );

        for (const res of resolvedResults) {
          const match = tracksFound.find(t => t.fileId === res.fileId);
          if (match && res.name && !res.name.startsWith("Audio Track ")) {
            match.name = res.name;
          }
        }
      }
    }

    return res.json({ folderId, count: tracksFound.length, files: tracksFound });
  });

  // API Route to register/refresh Google Drive Access Token
  app.post("/api/drive/token", (req, res) => {
    const { token } = req.body || {};
    if (token && typeof token === "string") {
      persistServerDriveToken(token);
      return res.json({ success: true, message: "Token registered successfully" });
    }
    return res.status(400).json({ error: "Token string required" });
  });

  // API Route - Check Google Drive Auth Status
  app.get("/api/drive/status", async (req, res) => {
    const token = await getServerDriveToken();
    return res.json({ authenticated: !!token });
  });

  // API Route - Google Drive Audio Stream Proxy with Byte-Range support
  app.get("/api/drive/audio-stream", async (req, res) => {
    const fileId = (req.query.fileId || req.query.id) as string;
    let token = (req.query.token as string) || (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!token) {
      token = (await getServerDriveToken()) || "";
    }

    if (!fileId) {
      return res.status(400).send("File ID required");
    }

    try {
      const rangeHeader = req.headers.range;
      const headersToSend: Record<string, string> = {};
      if (rangeHeader) {
        headersToSend["Range"] = rangeHeader;
      }

      let gRes: Response | null = null;
      let tokenExpired = false;

      // 1. Try official Google Drive API v3 with OAuth token (if token available)
      if (token) {
        try {
          const driveStreamUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
          gRes = await fetch(driveStreamUrl, {
            headers: { ...headersToSend, "Authorization": `Bearer ${token}` }
          });
          const contentType = gRes.headers.get("content-type") || "";
          if (gRes.status === 401 || gRes.status === 403) {
            tokenExpired = true;
            gRes = null;
          } else if (!gRes.ok || contentType.includes("html") || contentType.includes("json")) {
            gRes = null;
          }
        } catch (e) {
          gRes = null;
        }
      }

      // 2. Try direct Google Drive Usercontent endpoint (works for shared/public files)
      if (!gRes) {
        try {
          const usercontentUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`;
          gRes = await fetch(usercontentUrl, {
            headers: headersToSend,
            redirect: 'follow'
          });
          const contentType = gRes.headers.get("content-type") || "";
          if (!gRes.ok || contentType.includes("html")) {
            gRes = null;
          }
        } catch (e) {
          gRes = null;
        }
      }

      // 3. Try LH3 direct Google media CDN endpoint
      if (!gRes) {
        try {
          const lh3Url = `https://lh3.googleusercontent.com/d/${fileId}`;
          gRes = await fetch(lh3Url, {
            headers: headersToSend,
            redirect: 'follow'
          });
          const contentType = gRes.headers.get("content-type") || "";
          if (!gRes.ok || contentType.includes("html")) {
            gRes = null;
          }
        } catch (e) {
          gRes = null;
        }
      }

      // 4. Try export=download fallback with confirm parameter
      if (!gRes) {
        try {
          const fallbackUrl = `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
          gRes = await fetch(fallbackUrl, {
            headers: headersToSend,
            redirect: 'follow'
          });
          const contentType = gRes.headers.get("content-type") || "";
          if (!gRes.ok || contentType.includes("html")) {
            gRes = null;
          }
        } catch (e) {
          gRes = null;
        }
      }

      // 5. Try docs.google.com direct export URL
      if (!gRes) {
        try {
          const docsUrl = `https://docs.google.com/uc?export=download&id=${fileId}`;
          gRes = await fetch(docsUrl, {
            headers: headersToSend,
            redirect: 'follow'
          });
          const contentType = gRes.headers.get("content-type") || "";
          if (!gRes.ok || contentType.includes("html")) {
            gRes = null;
          }
        } catch (e) {
          gRes = null;
        }
      }

      if (!gRes || !gRes.ok) {
        return res.status(404).json({
          error: "stream_unavailable",
          message: "Audio stream unavailable or file restricted."
        });
      }

      res.status(gRes.status);

      const passHeaders = ["content-type", "content-length", "content-range", "accept-ranges", "cache-control"];
      for (const h of passHeaders) {
        const val = gRes.headers.get(h);
        if (val) {
          res.setHeader(h, val);
        }
      }

      if (!gRes.headers.get("content-type") || gRes.headers.get("content-type")?.includes("html")) {
        res.setHeader("Content-Type", "audio/mpeg");
      }

      if (gRes.body) {
        try {
          const { Readable } = await import("stream");
          // @ts-ignore
          const nodeStream = Readable.fromWeb(gRes.body);
          nodeStream.on("error", (e: any) => {
            console.warn("[Audio Stream Proxy] Stream error:", e?.message);
          });
          nodeStream.pipe(res);
        } catch (pipeErr) {
          console.warn("[Audio Stream Proxy] Readable.fromWeb failed, using arrayBuffer fallback");
          const arrayBuffer = await gRes.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          res.setHeader("Content-Length", buffer.length.toString());
          res.end(buffer);
        }
      } else {
        res.status(404).send("Audio stream empty");
      }
    } catch (err: any) {
      console.error("[Audio Stream Proxy] Error streaming audio:", err);
      res.status(500).send("Stream error: " + err.message);
    }
  });

  // Server-side Google Drive Music Auto-Sync Engine
  const fetchAndSaveDriveMusicToServer = async () => {
    const token = await getServerDriveToken();
    if (!token) return [];
    try {
      console.log("[Music Auto-Sync] Auto-fetching Google Drive music files using server token...");
      let allFiles: any[] = [];
      let pageToken: string | undefined = undefined;
      let pageCount = 0;

      const q = "trashed = false and (mimeType contains 'audio' or mimeType = 'application/vnd.google-apps.folder' or name contains '.mp3' or name contains '.m4a' or name contains '.flac' or name contains '.wav' or name contains '.ogg' or name contains '.aac')";

      while (pageCount < 50) {
        pageCount++;
        const url = new URL("https://www.googleapis.com/drive/v3/files");
        url.searchParams.set("q", q);
        url.searchParams.set("pageSize", "100");
        url.searchParams.set("fields", "nextPageToken, files(id, name, mimeType, size, createdTime, webViewLink, webContentLink)");
        url.searchParams.set("orderBy", "folder,name");
        if (pageToken) url.searchParams.set("pageToken", pageToken);

        const gRes = await fetch(url.toString(), {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!gRes.ok) break;
        const data = await gRes.json();
        const files = data.files || [];
        allFiles = [...allFiles, ...files];
        pageToken = data.nextPageToken;
        if (!pageToken || files.length === 0) break;
      }

      const fallbackImages = [
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=80"
      ];

      const tracks = allFiles
        .filter(item => item.mimeType !== "application/vnd.google-apps.folder" && (item.name.match(/\.(mp3|m4a|flac|wav|ogg|aac|wma|opus)$/i) || item.mimeType?.includes("audio")))
        .map((item, idx) => {
          let name = item.name.replace(/\.[^/.]+$/, "");
          let title = name;
          let artist = "Google Drive Audio";

          if (title.includes(" - ")) {
            const parts = title.split(" - ");
            if (parts.length >= 2) {
              artist = parts[0].trim();
              title = parts.slice(1).join(" - ").trim();
            }
          } else if (title.includes("_")) {
            const parts = title.split("_").filter(Boolean);
            if (parts.length === 2) {
              artist = parts[0].trim();
              title = parts[1].trim();
            }
          }

          const streamUrl = `/api/drive/audio-stream?fileId=${item.id}`;

          return {
            id: `gdrive-${item.id}`,
            fileId: item.id,
            title: title || item.name,
            artist: artist || "Google Drive Audio",
            duration: "03:45",
            quality: "FLAC [LOSSLESS]",
            size: item.size ? `${(parseInt(item.size) / (1024 * 1024)).toFixed(1)} MB` : "38.4 MB",
            link: item.webContentLink || item.webViewLink || streamUrl,
            streamUrl,
            image: fallbackImages[idx % fallbackImages.length],
            protocol: "GDRIVE_STREAM",
            isDrive: true,
            mimeType: item.mimeType || "audio/mpeg"
          };
        });

      if (tracks.length > 0) {
        const payload = {
          tracks,
          syncedAt: new Date().toISOString(),
          totalCount: tracks.length
        };

        const musicFilePath = path.join(process.cwd(), "shadow_music_library.json");
        fs.writeFileSync(musicFilePath, JSON.stringify(payload, null, 2));
        console.log(`[Music Auto-Sync] Automatically synced and saved ${tracks.length} Google Drive songs to server library!`);
        return tracks;
      }
    } catch (e: any) {
      console.warn("[Music Auto-Sync] Server auto-fetch error:", e?.message);
    }
    return [];
  };

  // Run initial server background sync disabled to allow user clean state
  // if (serverDriveToken) { fetchAndSaveDriveMusicToServer().catch(() => {}); }

  // API Route - Get Persisted Music Library from local server fallback
  app.get("/api/music/library", async (req, res) => {
    try {

      // Fallback to local storage file if Firestore empty or unavailable
      const musicFilePath = path.join(process.cwd(), "shadow_music_library.json");
      if (fs.existsSync(musicFilePath)) {
        const content = fs.readFileSync(musicFilePath, "utf-8");
        const parsed = JSON.parse(content);
        const fileTracks = parsed.tracks || parsed;
        if (Array.isArray(fileTracks) && fileTracks.length > 0) {
          return res.json({
            tracks: fileTracks,
            playlists: parsed.playlists || ['All'],
            syncedAt: parsed.syncedAt
          });
        }
      }

      // If empty, auto-sync songs from Google Drive using saved token
      const autoTracks = await fetchAndSaveDriveMusicToServer();
      if (autoTracks && autoTracks.length > 0) {
        return res.json({ tracks: autoTracks, syncedAt: new Date().toISOString() });
      }

      const defaultTracks = [
        {
          id: 'default-track-1',
          fileId: '1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT',
          title: 'HIGHEST (Official Theme)',
          artist: 'OxT / Shadow Garden',
          duration: '03:45',
          quality: 'FLAC [LOSSLESS]',
          size: '12.4 MB',
          link: 'https://drive.google.com/file/d/1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT/view',
          streamUrl: '/api/drive/audio-stream?fileId=1zUW4zza5mVJYG2DETaSEHVPUq26mLPqT',
          image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
          protocol: 'GDRIVE_STREAM',
          isDrive: true
        },
        {
          id: 'default-track-2',
          fileId: '1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY',
          title: 'School Life (OST Theme)',
          artist: 'Eminence in Shadow',
          duration: '02:50',
          quality: 'MP3 [320KBPS]',
          size: '8.1 MB',
          link: 'https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view',
          streamUrl: '/api/drive/audio-stream?fileId=1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY',
          image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
          protocol: 'GDRIVE_STREAM',
          isDrive: true
        },
        {
          id: 'default-track-3',
          fileId: '1-eZazHgsDtT0xAW94L2woWfK4sbFPC71',
          title: 'Xado Theme Orchestral',
          artist: 'Shadow Symphony',
          duration: '04:12',
          quality: 'FLAC [LOSSLESS]',
          size: '15.6 MB',
          link: 'https://drive.google.com/file/d/1-eZazHgsDtT0xAW94L2woWfK4sbFPC71/view',
          streamUrl: '/api/drive/audio-stream?fileId=1-eZazHgsDtT0xAW94L2woWfK4sbFPC71',
          image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=80',
          protocol: 'GDRIVE_STREAM',
          isDrive: true
        },
        {
          id: 'default-track-4',
          fileId: '1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv',
          title: 'Shadow Garden Lofi Chill',
          artist: 'Lo-fi Music Suite',
          duration: '03:18',
          quality: 'MP3 [320KBPS]',
          size: '9.2 MB',
          link: 'https://drive.google.com/file/d/1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv/view',
          streamUrl: '/api/drive/audio-stream?fileId=1JOkYke7BPH_i8A6biBkw3hclsnAwFrOv',
          image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80',
          protocol: 'GDRIVE_STREAM',
          isDrive: true
        }
      ];

      return res.json({ tracks: defaultTracks });
    } catch (err: any) {
      console.error("[Music API] Error fetching music library:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  // API Route - Save/Update Persisted Music Library (Admin-only)
  app.post("/api/music/library", async (req, res) => {
    try {
      const authCheck = await verifyFirebaseAdminRequest(req);
      if (!authCheck.ok) {
        return res.status(authCheck.status).json({ error: authCheck.error });
      }

      const { tracks, playlists } = req.body || {};
      if (!Array.isArray(tracks)) {
        return res.status(400).json({ error: "Invalid payload: 'tracks' array required" });
      }

      const payload = {
        tracks,
        playlists: Array.isArray(playlists) ? playlists : undefined,
        syncedAt: new Date().toISOString(),
        totalCount: tracks.length
      };

      const musicFilePath = path.join(process.cwd(), "shadow_music_library.json");
      fs.writeFileSync(musicFilePath, JSON.stringify(payload, null, 2));

      return res.json({ success: true, count: tracks.length });
    } catch (err: any) {
      console.error("[Music API] Error saving music library:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  // API Route - Clear Persisted Music Library (Admin-only)
  app.delete("/api/music/library", async (req, res) => {
    try {
      const authCheck = await verifyFirebaseAdminRequest(req);
      if (!authCheck.ok) {
        return res.status(authCheck.status).json({ error: authCheck.error });
      }

      const payload = { tracks: [], syncedAt: new Date().toISOString(), totalCount: 0 };
      const musicFilePath = path.join(process.cwd(), "shadow_music_library.json");
      if (fs.existsSync(musicFilePath)) {
        fs.writeFileSync(musicFilePath, JSON.stringify(payload, null, 2));
      }

      return res.json({ success: true, message: "Music library cleared" });
    } catch (err: any) {
      console.error("[Music API] Error clearing music library:", err);
      return res.status(500).json({ error: err.message });
    }
  });

  // Helper to parse/derive partner container URL based on host header
  function getCounterpartUrl(hostHeader: string | undefined): string | null {
    if (!hostHeader) return null;
    const lowercaseHost = hostHeader.toLowerCase();
    if (lowercaseHost.includes("ais-dev-")) {
      const preHost = lowercaseHost.replace("ais-dev-", "ais-pre-");
      return `https://${preHost}/api/configs`;
    } else if (lowercaseHost.includes("ais-pre-")) {
      const devHost = lowercaseHost.replace("ais-pre-", "ais-dev-");
      return `https://${devHost}/api/configs`;
    }
    return null;
  }

  // Deep merge utility to combine items across servers cleanly
  function mergeConfigs(configA: any, configB: any) {
    const merged = { ...configA };
    const mergeArrayById = (key: string, idField: string = "id") => {
      const listA = Array.isArray(configA[key]) ? configA[key] : [];
      const listB = Array.isArray(configB[key]) ? configB[key] : [];
      const map = new Map();
      listA.forEach((item: any) => {
        if (item) {
          const idKey = item[idField] !== undefined ? item[idField] : item.name;
          if (idKey !== undefined) map.set(idKey, item);
        }
      });
      listB.forEach((item: any) => {
        if (item) {
          const idKey = item[idField] !== undefined ? item[idField] : item.name;
          if (idKey !== undefined) map.set(idKey, item);
        }
      });
      merged[key] = Array.from(map.values());
    };

    mergeArrayById("custom_projects", "id");
    mergeArrayById("custom_anime", "id");
    mergeArrayById("custom_games", "id");
    mergeArrayById("shadow_master_tutorials", "id");
    mergeArrayById("custom_tools", "id");
    mergeArrayById("user_suggestions", "id");
    mergeArrayById("user_appointments", "id");
    mergeArrayById("user_shout_outs", "id");
    mergeArrayById("user_activity_logs", "id");

    const deletedA = Array.isArray(configA.deleted_item_ids) ? configA.deleted_item_ids : [];
    const deletedB = Array.isArray(configB.deleted_item_ids) ? configB.deleted_item_ids : [];
    merged.deleted_item_ids = Array.from(new Set([...deletedA, ...deletedB]));

    const defaultConsole = "https://drive.google.com/file/d/1JPS3xKOMEzrKTg0Ux0JZDe3TJoHtnBxY/view?usp=sharing";
    if (configB.admin_console_link && configB.admin_console_link !== defaultConsole) {
      merged.admin_console_link = configB.admin_console_link;
    } else {
      merged.admin_console_link = configA.admin_console_link || defaultConsole;
    }
    return merged;
  }

  // API Route - Get Configs (unauthenticated receives non-PII public catalog only; verified admin receives full config)
  app.get("/api/configs", async (req, res) => {
    try {
      const config = await getDurableConfig();
      const authCheck = await verifyFirebaseAdminRequest(req);
      if (authCheck.ok) {
        return res.json(config);
      }
      return res.json(filterPublicConfig(config));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API Route - Update Configs (Strict verified Admin only)
  app.post("/api/configs", async (req, res) => {
    try {
      const authCheck = await verifyFirebaseAdminRequest(req);
      if (!authCheck.ok) {
        return res.status(authCheck.status).json({ error: authCheck.error });
      }

      const newConfig = req.body && typeof req.body === "object" ? req.body : {};
      const currentConfig = await getDurableConfig();
      const updatedConfig = { ...currentConfig, ...newConfig };
      await saveDurableConfig(updatedConfig);
      return res.json({ success: true, config: updatedConfig });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API Route - Public Appointment Submission (validated, deduplicated, persisted)
  app.post("/api/appointments", async (req, res) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const name = String(body.name || "").trim().slice(0, 120);
      const contact = String(body.contact || "").trim().slice(0, 120);
      const preferredDate = String(body.preferredDate || "").trim().slice(0, 32);
      const preferredTime = String(body.preferredTime || "").trim().slice(0, 32);
      const specs = String(
        body.specs ||
          (preferredDate && preferredTime ? `${preferredDate} at ${preferredTime}` : "Remote / Online Support")
      )
        .trim()
        .slice(0, 160);
      const problem = String(body.problem || "Online Support Session").trim().slice(0, 120);
      const description = String(body.description || "").trim().slice(0, 2000);
      const submittedDate = String(body.date || new Date().toISOString().substring(0, 10)).trim().slice(0, 32);

      if (name.length < 2) {
        return res.status(400).json({ error: "Please enter your full name." });
      }
      if (contact.length < 3) {
        return res.status(400).json({ error: "Please enter a valid contact number." });
      }
      if (description.length < 3 && !(preferredDate && preferredTime)) {
        return res.status(400).json({ error: "Please describe your reason for booking." });
      }

      let sanitizedAttachment: { name: string; size: number; type: string; dataUrl?: string } | undefined;
      if (body.attachment && typeof body.attachment === "object") {
        const rawSize = Number(body.attachment.size) || 0;
        if (rawSize > 20 * 1024 * 1024) {
          return res.status(400).json({ error: "Attachment exceeds the 20 MB maximum size." });
        }
        const attName = String(body.attachment.name || "attachment").trim().slice(0, 180);
        const attType = String(body.attachment.type || "application/octet-stream").trim().slice(0, 120);
        const rawDataUrl = typeof body.attachment.dataUrl === "string" ? body.attachment.dataUrl : "";
        sanitizedAttachment = {
          name: attName,
          size: rawSize,
          type: attType,
          ...(rawDataUrl.length > 0 && rawDataUrl.length <= 262144 ? { dataUrl: rawDataUrl } : {}),
        };
      }

      const currentConfig = await getDurableConfig();
      const existingAppointments = Array.isArray(currentConfig.user_appointments)
        ? currentConfig.user_appointments
        : [];

      const duplicate = existingAppointments.find((item: any) =>
        item &&
        String(item.name || "").trim().toLowerCase() === name.toLowerCase() &&
        String(item.contact || "").trim().toLowerCase() === contact.toLowerCase() &&
        String(item.description || "").trim().toLowerCase() === (description || "No additional notes provided.").toLowerCase() &&
        String(item.status || "PENDING").toUpperCase() === "PENDING"
      );

      if (duplicate) {
        return res.status(409).json({
          error: "An appointment with these exact details has already been submitted.",
          duplicate: true,
          appointment: duplicate,
        });
      }

      const safeIdRaw = String(body.id || `ap-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
      const newAppointment = {
        id: safeIdRaw || `ap-${Date.now()}`,
        name,
        contact,
        preferredDate,
        preferredTime,
        specs,
        problem,
        description: description || "No additional notes provided.",
        ...(sanitizedAttachment ? { attachment: sanitizedAttachment } : {}),
        date: submittedDate,
        status: "PENDING",
      };

      const updatedAppointments = [newAppointment, ...existingAppointments].slice(0, 200);
      const updatedConfig = {
        ...currentConfig,
        user_appointments: updatedAppointments,
      };
      await saveDurableConfig(updatedConfig);

      return res.status(201).json({ success: true, appointment: newAppointment });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || "Failed to process appointment submission." });
    }
  });

  // Unmatched /api/* routes should return 404 JSON instead of HTML
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  // Serve static assets from public directory (short cache so replaced artwork refreshes promptly)
  app.use(
    express.static(path.join(process.cwd(), "public"), {
      maxAge: "5m",
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        }
      },
    })
  );

  // Any missing /assets/aistudio/* file wasn't in public/ -> return 404 rather than HTML
  app.get(/^\/assets\/aistudio\/.+/, (_req, res) => {
    res.status(404).type("text/plain").send("Asset not found");
  });

  const serveProductionDist = () => {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
          } else if (
            filePath.includes(`${path.sep}assets${path.sep}`) &&
            !filePath.includes(`${path.sep}aistudio${path.sep}`)
          ) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else {
            res.setHeader("Cache-Control", "public, max-age=300, must-revalidate");
          }
        },
      })
    );
    app.get(/^\/assets\/.+/, (_req, res) => {
      res.status(404).type("text/plain").send("Asset not found");
    });
    app.get("*", (req, res) => {
      if (/\.(png|jpe?g|webp|gif|svg|ico|css|js|mjs|map|woff2?|ttf|mp3|mp4|json)$/i.test(req.path)) {
        return res.status(404).type("text/plain").send("Not found");
      }
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      return res.sendFile(path.join(distPath, "index.html"));
    });
  };

  // Vite middleware for development vs static serve for production (with graceful fallback if Vite isn't installed)
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    try {
      const vitePkg = "vite";
      const { createServer: createViteServer } = await import(vitePkg);
      const vite = await createViteServer({
        server: { middlewareMode: true, hmr: false },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch {
      serveProductionDist();
    }
  } else {
    serveProductionDist();
  }

  return app;
}

if (!process.env.VERCEL) {
  createExpressApp().then((app) => {
    app.listen(3000, "0.0.0.0", () => {
      console.log(`Server running on port 3000`);
    });
  });
}
