"use client";

import React, { useState } from "react";

const GAMES = [
  {
    id: "pubg",
    name: "ببجي موبايل (PUBG Mobile)",
    requiresServer: false,
    packages: [
      { id: 1, name: "باقة 60 شدة", label: "60 UC", price: 1.0 },
      { id: 2, name: "باقة 325 شدة", label: "325 UC", price: 5.1 },
      { id: 3, name: "باقة 660 شدة", label: "660 UC", price: 9.9 },
    ],
  },
  {
    id: "ff",
    name: "فري فاير (Free Fire)",
    requiresServer: false,
    packages: [
      { id: 4, name: "باقة 100 جوهرة", label: "100 Diamonds", price: 1.15 },
      { id: 5, name: "باقة 310 جواهر", label: "310 Diamonds", price: 3.4 },
      { id: 6, name: "باقة 520 جوهرة", label: "520 Diamonds", price: 5.5 },
    ],
  },
  {
    id: "mlbb",
    name: "موبايل ليجندز (Mobile Legends)",
    requiresServer: true,
    packages: [
      { id: 9, name: "باقة 86 جوهرة", label: "86 Diamonds", price: 1.5 },
      { id: 10, name: "باقة 172 جوهرة", label: "172 Diamonds", price: 2.95 },
    ],
  },
];

export default function HomePage() {
  const [selectedGame, setSelectedGame] = useState(GAMES[0]);
  const [selectedPkg, setSelectedPkg] = useState(GAMES[0].packages[0]);
  const [playerId, setPlayerId] = useState("");
  const [serverId, setServerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"SHAMCASH" | "USDT" | "USDC">("USDT");
  const [network, setNetwork] = useState("BEP20");
  const [txReference, setTxReference] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerId.trim() || !txReference.trim()) {
      setStatusMsg("يرجى إدخال معرف اللاعب (ID) ورقم عملية التحويل.");
      return;
    }

    setLoading(true);
    setStatusMsg("جاري تسجيل الطلب والتحقق من الدفع...");

    try {
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPkg.id,
          playerId: playerId.trim(),
          serverId: selectedGame.requiresServer ? serverId.trim() : null,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "تعذر إنشاء الطلب");
      }

      const payRes = await fetch("/api/payments/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderData.orderNumber,
          paymentMethod,
          network: paymentMethod === "SHAMCASH" ? null : network,
          txReference: txReference.trim(),
        }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) {
        throw new Error(payData.error || "تعذر تأكيد الدفع");
      }

      setStatusMsg(`تم استلام طلبك بنجاح! رقم الطلب: ${orderData.orderNumber} — الحالة: ${payData.status || "قيد التنفيذ"}`);
    } catch (err: any) {
      setStatusMsg(err.message || "حدث خطأ أثناء الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 680, margin: "0 auto", padding: "24px 16px" }}>
      <header style={{ textAlign: "center", marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, color: "#facc15", marginBottom: 6 }}>👑 EDLBE STORE</h1>
        <p style={{ color: "#94a3b8", margin: 0 }}>منصة شحن الألعاب الفوري عبر شام كاش والعملات الرقمية</p>
      </header>

      <form onSubmit={handleSubmit} style={{ background: "#111827", padding: 20, borderRadius: 16, border: "1px solid #1f2937" }}>
        <label style={{ display: "block", marginBottom: 8, fontWeight: "bold" }}>1. اختر اللعبة</label>
        <select
          value={selectedGame.id}
          onChange={(e) => {
            const g = GAMES.find((item) => item.id === e.target.value) || GAMES[0];
            setSelectedGame(g);
            setSelectedPkg(g.packages[0]);
          }}
          style={{ width: "100%", padding: 12, borderRadius: 10, marginBottom: 16, background: "#1f2937", color: "#fff", border: "1px solid #374151" }}
        >
          {GAMES.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>

        <label style={{ display: "block", marginBottom: 8, fontWeight: "bold" }}>2. اختر الباقة</label>
        <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          {selectedGame.packages.map((pkg) => (
            <button
              type="button"
              key={pkg.id}
              onClick={() => setSelectedPkg(pkg)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: 12,
                borderRadius: 10,
                border: selectedPkg.id === pkg.id ? "2px solid #facc15" : "1px solid #374151",
                background: selectedPkg.id === pkg.id ? "#1e293b" : "#0f172a",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              <span>{pkg.name} ({pkg.label})</span>
              <strong style={{ color: "#facc15" }}>{pkg.price} USDT</strong>
            </button>
          ))}
        </div>

        <label style={{ display: "block", marginBottom: 8, fontWeight: "bold" }}>3. بيانات حساب اللاعب</label>
        <input
          type="text"
          placeholder="أدخل ID اللاعب هنا"
          value={playerId}
          onChange={(e) => setPlayerId(e.target.value)}
          style={{ width: "100%", padding: 12, borderRadius: 10, marginBottom: 12, background: "#1f2937", color: "#fff", border: "1px solid #374151", boxSizing: "border-box" }}
        />

        {selectedGame.requiresServer && (
          <input
            type="text"
            placeholder="أدخل Server ID"
            value={serverId}
            onChange={(e) => setServerId(e.target.value)}
            style={{ width: "100%", padding: 12, borderRadius: 10, marginBottom: 12, background: "#1f2937", color: "#fff", border: "1px solid #374151", boxSizing: "border-box" }}
          />
        )}

        <label style={{ display: "block", marginBottom: 8, fontWeight: "bold" }}>4. طريقة الدفع</label>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {(["SHAMCASH", "USDT", "USDC"] as const).map((method) => (
            <button
              type="button"
              key={method}
              onClick={() => setPaymentMethod(method)}
              style={{
                flex: 1,
                padding: 10,
                borderRadius: 10,
                border: paymentMethod === method ? "2px solid #facc15" : "1px solid #374151",
                background: paymentMethod === method ? "#1e293b" : "#0f172a",
                color: "#fff",
                cursor: "pointer",
              }}
            >
              {method === "SHAMCASH" ? "شام كاش" : method}
            </button>
          ))}
        </div>

        {paymentMethod !== "SHAMCASH" ? (
          <div style={{ background: "#0f172a", padding: 12, borderRadius: 10, marginBottom: 12, fontSize: 14 }}>
            <div style={{ marginBottom: 8 }}>
              الشبكة:
              <select
                value={network}
                onChange={(e) => setNetwork(e.target.value)}
                style={{ marginRight: 8, padding: 6, borderRadius: 6, background: "#1f2937", color: "#fff" }}
              >
                <option value="BEP20">BEP20 (BSC)</option>
                <option value="TRC20">TRC20 (TRON)</option>
                <option value="POLYGON">Polygon</option>
              </select>
            </div>
            <div>عنوان المحفظة: <code>{network === "TRC20" ? "TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL" : "0x742d35Cc6634C0532925a3b844Bc454e4438f44e"}</code></div>
          </div>
        ) : (
          <div style={{ background: "#0f172a", padding: 12, borderRadius: 10, marginBottom: 12, fontSize: 14 }}>
            حساب شام كاش للتحويل: <code>SHC-9088123</code>
          </div>
        )}

        <input
          type="text"
          placeholder="أدخل رقم العملية أو TxHash بعد التحويل"
          value={txReference}
          onChange={(e) => setTxReference(e.target.value)}
          style={{ width: "100%", padding: 12, borderRadius: 10, marginBottom: 16, background: "#1f2937", color: "#fff", border: "1px solid #374151", boxSizing: "border-box" }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: 14, borderRadius: 12, background: "#facc15", color: "#000", fontWeight: "bold", fontSize: 16, border: "none", cursor: "pointer" }}
        >
          {loading ? "جاري الإرسال..." : `تأكيد الدفع والشحن (${selectedPkg.price} USDT)`}
        </button>

        {statusMsg && (
          <p style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "#1e293b", color: "#38bdf8", textAlign: "center" }}>
            {statusMsg}
          </p>
        )}
      </form>
    </main>
  );
        }
      
