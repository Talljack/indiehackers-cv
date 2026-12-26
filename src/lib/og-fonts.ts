const cjkFontCache = new Map<string, ArrayBuffer>();

export function toAsciiFallback(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchCjkFontFromHost(
  host: string,
  uniqueChars: string,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const cssUrl = `${host}/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`;
  const cssRes = await fetch(cssUrl, {
    signal,
    headers: {
      // Older Safari UA ensures Google Fonts / mirrors serve a .ttf URL compatible with Satori
      "User-Agent":
        "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
    },
  });
  if (!cssRes.ok) throw new Error(`CSS ${cssRes.status}`);
  const css = await cssRes.text();
  const match = css.match(
    /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/
  );
  if (!match?.[1]) throw new Error("No TTF URL");
  const fontUrl = host.includes("loli.net")
    ? match[1].replace("fonts.gstatic.com", "gstatic.loli.net")
    : match[1];
  const fontRes = await fetch(fontUrl, { signal });
  if (!fontRes.ok) throw new Error(`Font ${fontRes.status}`);
  return fontRes.arrayBuffer();
}

const BASE_OG_ASCII =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$.,:/-·+!@#%&*()_? ";

export async function loadCjkFont(text: string): Promise<ArrayBuffer | null> {
  if (!/[^\x00-\x7F]/.test(text)) return null;
  const cjkChars = Array.from(new Set(text.replace(/[\x00-\x7F]/g, "")))
    .sort()
    .join("")
    .slice(0, 260);
  const uniqueChars = `${BASE_OG_ASCII}${cjkChars}`;
  const cached = cjkFontCache.get(uniqueChars);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const buf = await Promise.any([
      fetchCjkFontFromHost(
        "https://fonts.googleapis.com",
        uniqueChars,
        controller.signal
      ),
      fetchCjkFontFromHost(
        "https://fonts.loli.net",
        uniqueChars,
        controller.signal
      ),
    ]);
    if (cjkFontCache.size > 50) {
      const oldest = cjkFontCache.keys().next().value;
      if (oldest) cjkFontCache.delete(oldest);
    }
    cjkFontCache.set(uniqueChars, buf);
    return buf;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
