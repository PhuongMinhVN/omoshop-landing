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

export async function onRequestPost(context) {
  try {
    const data = await context.request.json().catch(() => null);
    if (!data || typeof data !== "object") {
      return jsonResponse({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
    }

    const businessName = String(data.businessName || data.hotelName || "").trim().slice(0, 120);
    const phone = String(data.phone || "").trim().slice(0, 40);
    const scale = String(data.scale || data.roomCount || "").trim().slice(0, 100);
    const product = String(data.product || data.plan || "PMVN Ecosystem").trim().slice(0, 100);
    const note = String(data.note || "").trim().slice(0, 500);

    if (!businessName || !phone) {
      return jsonResponse(
        { success: false, message: "Vui lòng nhập tên cơ sở và số điện thoại." },
        400
      );
    }

    const entry = {
      businessName,
      phone,
      scale,
      product,
      note,
      source: "omoshop.live",
      createdAt: new Date().toISOString(),
    };

    console.log(JSON.stringify({ event: "OMOSHOP_LEAD", ...entry }));

    const webhook = context.env?.PMVN_CONTACT_WEBHOOK_URL;
    if (webhook && typeof webhook === "string") {
      try {
        await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(entry),
        });
      } catch {
        // Non-fatal webhook forward error
      }
    }

    return jsonResponse({
      success: true,
      message: "Đã tiếp nhận yêu cầu! Kỹ sư Chu Trung sẽ liên hệ Zalo/SĐT của bạn.",
    });
  } catch {
    return jsonResponse({ success: false, message: "Không thể xử lý yêu cầu." }, 400);
  }
}
