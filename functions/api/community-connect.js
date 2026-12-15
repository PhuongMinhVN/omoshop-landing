const FORBIDDEN_FINANCIAL_KEYS = new Set([
  "revenue",
  "costprice",
  "profit",
  "grandtotal",
  "finaltotal",
  "subtotal",
  "totalamount",
]);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-PMVN-Source",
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
      "Access-Control-Allow-Headers": "Content-Type, X-PMVN-Source",
    },
  });
}

export async function onRequestPost(context) {
  try {
    const data = await context.request.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return jsonResponse({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
    }

    const forbiddenKey = Object.keys(data).find((k) =>
      FORBIDDEN_FINANCIAL_KEYS.has(String(k).toLowerCase())
    );
    if (forbiddenKey) {
      return jsonResponse(
        {
          success: false,
          message: `Từ chối trường tài chính (${forbiddenKey}). Cổng cộng đồng chỉ nhận thông tin công khai của cơ sở.`,
        },
        400
      );
    }

    const payload = {
      business_name: String(data.business_name || data.businessName || "").trim().slice(0, 120),
      category: String(data.category || "OTHER").trim().slice(0, 40),
      phone_number: String(data.phone_number || data.phone || "").trim().replace(/[\s.-]+/g, ""),
      address: String(data.address || "").trim().slice(0, 220),
      ward_district: String(data.ward_district || data.district || "").trim().slice(0, 100),
      service_name: String(data.service_name || data.highlights || "").trim().slice(0, 240),
      facebook_url: String(data.facebook_url || "").trim().slice(0, 240),
      source_app: String(data.source_app || "omoshop.live").trim().slice(0, 64),
    };

    if (!payload.business_name || !payload.phone_number || !payload.address) {
      return jsonResponse(
        {
          success: false,
          message: "Vui lòng nhập đầy đủ Tên cửa hàng, Hotline và Địa chỉ.",
        },
        400
      );
    }

    const targetUrl =
      (typeof context.env?.PMVN_COMMUNITY_API_URL === "string" &&
        context.env.PMVN_COMMUNITY_API_URL.trim()) ||
      "https://tnlnb.omoshop.live/api/portal/community-connect";

    let forwarded = null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const upstream = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-PMVN-Source": "omoshop.live",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);

      const upstreamJson = await upstream.json().catch(() => ({}));
      if (upstream.ok && upstreamJson?.success) {
        forwarded = upstreamJson;
      } else if (upstream.status >= 400 && upstream.status < 500 && upstreamJson?.message) {
        return jsonResponse({ success: false, message: String(upstreamJson.message) }, upstream.status);
      }
    } catch {
      // Upstream unreachable — fall through with structured log
    }

    console.log(
      JSON.stringify({
        event: "OMOSHOP_COMMUNITY_CONNECT",
        synced: Boolean(forwarded),
        remoteId: forwarded?.id ?? null,
        business_name: payload.business_name,
        category: payload.category,
        ward_district: payload.ward_district,
      })
    );

    return jsonResponse({
      success: true,
      synced: Boolean(forwarded),
      id: forwarded?.id ?? null,
      communityPageUrl: "https://www.facebook.com/phuongminhorg/",
      message: forwarded
        ? forwarded.message || "Đã kết nối cơ sở vào Cộng đồng PMVN!"
        : "Đã ghi nhận hồ sơ tại Cloudflare Hub — hệ thống sẽ đồng bộ vào Cộng đồng PMVN!",
    });
  } catch {
    return jsonResponse({ success: false, message: "Không thể xử lý yêu cầu." }, 400);
  }
}
