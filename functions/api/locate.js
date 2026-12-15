function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    },
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

function extractCoordsFromText(text) {
  if (!text) return null;
  const s = String(text).trim();
  const patterns = [
    /^(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})$/,
    /!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/,
    /@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
    /[?&](?:q|query|ll)=(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/,
  ];
  for (const rx of patterns) {
    const m = s.match(rx);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

function buildAddressCandidates(address, district) {
  const parts = String(address || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const stripAdmin = (txt) =>
    txt.replace(/\b(Số|Phường|Xã|Thị trấn|Quận|Huyện|Thành phố|Tỉnh|TP\.?)\s+/gi, "").trim();

  const rawList = [];
  if (parts.length > 0) {
    const full = parts.join(", ");
    rawList.push(full, stripAdmin(full));
    if (parts.length >= 2) {
      const last2 = parts.slice(-2).join(", ");
      rawList.push(last2, stripAdmin(last2));
    }
    const last1 = parts[parts.length - 1];
    rawList.push(last1, stripAdmin(last1));
  }
  if (district && String(district).trim()) {
    rawList.push(String(district).trim());
  }
  return Array.from(new Set(rawList.filter((q) => q.length >= 2)));
}

export async function onRequestPost(context) {
  try {
    const body = (await context.request.json().catch(() => ({}))) || {};
    const rawInput = String(body.rawInput || "").trim();
    const address = String(body.address || "").trim();
    const district = String(body.district || "").trim();

    const direct = extractCoordsFromText(rawInput);
    if (direct) {
      const coord = `${direct.lat.toFixed(6)}, ${direct.lng.toFixed(6)}`;
      return jsonResponse({ success: true, coord, ...direct, source: "LINK", sourceLabel: "từ tọa độ đã nhập" });
    }

    if (/^https?:\/\//i.test(rawInput)) {
      try {
        const res = await fetch(rawInput, { redirect: "follow" });
        const fromUrl = extractCoordsFromText(res.url);
        if (fromUrl) {
          const coord = `${fromUrl.lat.toFixed(6)}, ${fromUrl.lng.toFixed(6)}`;
          return jsonResponse({ success: true, coord, ...fromUrl, source: "LINK", sourceLabel: "từ link Google Maps" });
        }
        const html = await res.text().catch(() => "");
        const fromHtml = extractCoordsFromText(html.slice(0, 65000));
        if (fromHtml) {
          const coord = `${fromHtml.lat.toFixed(6)}, ${fromHtml.lng.toFixed(6)}`;
          return jsonResponse({ success: true, coord, ...fromHtml, source: "LINK", sourceLabel: "từ link Google Maps" });
        }
      } catch {
        // continue to geocode fallback
      }
    }

    for (const q of buildAddressCandidates(address, district)) {
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(q)}`,
          { headers: { "User-Agent": "PMVN-OmoHub/1.0 (https://omoshop.live)" } }
        );
        const arr = await r.json().catch(() => []);
        if (Array.isArray(arr) && arr[0]?.lat && arr[0]?.lon) {
          const lat = Number(arr[0].lat);
          const lng = Number(arr[0].lon);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return jsonResponse({
              success: true,
              coord: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
              lat,
              lng,
              source: "ADDRESS",
              sourceLabel: `theo địa chỉ "${q}"`,
            });
          }
        }
      } catch {
        // try next
      }
    }

    const cf = context.request.cf;
    if (cf?.latitude && cf?.longitude) {
      const lat = Number(cf.latitude);
      const lng = Number(cf.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return jsonResponse({
          success: true,
          coord: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
          lat,
          lng,
          source: "NETWORK",
          sourceLabel: cf.city ? `theo vị trí mạng (${cf.city})` : "theo vị trí mạng",
        });
      }
    }

    return jsonResponse({ success: false, message: "Không tìm thấy tọa độ tự động." }, 404);
  } catch {
    return jsonResponse({ success: false, message: "Lỗi xử lý định vị." }, 500);
  }
}
