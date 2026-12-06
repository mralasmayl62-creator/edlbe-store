const express = require("express");
const crypto = require("crypto");
const pool = require("./db");

const router = express.Router();

async function triggerFoxReload(order, pkg) {
  const apiUrl = process.env.FOXRELOAD_API_URL;
  const apiKey = process.env.FOXRELOAD_API_KEY;

  const payload = {
    productCode: pkg.fox_product_code,
    playerId: order.player_id,
    serverId: order.server_id || null,
    orderNumber: order.order_number,
  };

  if (!apiUrl || !apiKey) {
    await pool.query(
      `INSERT INTO fulfillment_logs (order_id, provider, request_payload, response_payload, status)
       VALUES ($1, 'FOXRELOAD', $2::jsonb, $3::jsonb, 'QUEUED_NO_API_KEY')`,
      [order.id, JSON.stringify(payload), JSON.stringify({ note: "Awaiting FOXRELOAD_API_URL / FOXRELOAD_API_KEY" })]
    );
    return "PROCESSING";
  }

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  const ok = res.ok && (data.success !== false);

  await pool.query(
    `INSERT INTO fulfillment_logs (order_id, provider, request_payload, response_payload, status)
     VALUES ($1, 'FOXRELOAD', $2::jsonb, $3::jsonb, $4)`,
    [order.id, JSON.stringify(payload), JSON.stringify(data), ok ? "COMPLETED" : "FAILED"]
  );

  return ok ? "COMPLETED" : "FAILED";
}

router.get("/games", async (_req, res) => {
  try {
    const gamesRes = await pool.query("SELECT * FROM games WHERE is_active = TRUE ORDER BY id ASC");
    const pkgsRes = await pool.query("SELECT * FROM packages WHERE is_active = TRUE ORDER BY id ASC");

    const games = gamesRes.rows.map((g) => ({
      ...g,
      packages: pkgsRes.rows.filter((p) => p.game_id === g.id),
    }));

    res.json({ games });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/orders", async (req, res) => {
  try {
    const { packageId, playerId, serverId } = req.body;
    if (!packageId || !playerId) {
      return res.status(400).json({ error: "packageId و playerId مطلوبان" });
    }

    const pkgRes = await pool.query("SELECT * FROM packages WHERE id = $1 AND is_active = TRUE", [packageId]);
    if (pkgRes.rows.length === 0) {
      return res.status(404).json({ error: "الباقة غير موجودة" });
    }

    const pkg = pkgRes.rows[0];
    const orderNumber = "EDL-" + crypto.randomBytes(3).toString("hex").toUpperCase();

    const orderRes = await pool.query(
      `INSERT INTO orders (order_number, package_id, player_id, server_id, amount_usd, status)
       VALUES ($1, $2, $3, $4, $5, 'PENDING_PAYMENT')
       RETURNING *`,
      [orderNumber, pkg.id, String(playerId).trim(), serverId ? String(serverId).trim() : null, pkg.price_usd]
    );

    res.status(201).json({
      orderNumber: orderRes.rows[0].order_number,
      amountUsd: orderRes.rows[0].amount_usd,
      status: orderRes.rows[0].status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/payments/confirm", async (req, res) => {
  try {
    const { orderNumber, paymentMethod, network, txReference } = req.body;
    if (!orderNumber || !paymentMethod || !txReference) {
      return res.status(400).json({ error: "بيانات الدفع غير مكتملة" });
    }

    const methodUpper = String(paymentMethod).toUpperCase();
    if (!["SHAMCASH", "USDT", "USDC"].includes(methodUpper)) {
      return res.status(400).json({ error: "طريقة دفع غير مدعومة" });
    }

    const orderRes = await pool.query("SELECT * FROM orders WHERE order_number = $1", [orderNumber]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ error: "الطلب غير موجود" });
    }

    const order = orderRes.rows[0];
    const pkgRes = await pool.query("SELECT * FROM packages WHERE id = $1", [order.package_id]);
    const pkg = pkgRes.rows[0];

    await pool.query(
      `INSERT INTO payments (order_id, method, network, tx_reference, amount_usd, status, verified_at)
       VALUES ($1, $2, $3, $4, $5, 'VERIFIED', NOW())
       ON CONFLICT (tx_reference) DO NOTHING`,
      [order.id, methodUpper, network || null, String(txReference).trim(), order.amount_usd]
    );

    await pool.query(
      `UPDATE orders SET status = 'PAID', updated_at = NOW() WHERE id = $1`,
      [order.id]
    );

    const finalStatus = await triggerFoxReload(order, pkg);

    await pool.query(
      `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2`,
      [finalStatus, order.id]
    );

    res.json({
      orderNumber: order.order_number,
      paymentMethod: methodUpper,
      status: finalStatus,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
                          
