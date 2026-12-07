import { useEffect, useState } from "react";
import api from "../api";
import Layout from "../components/Layout";

export default function CustomerDashboard() {
  const [discounts, setDiscounts] = useState([]);
  const [orderValues, setOrderValues] = useState({});
  const [messages, setMessages] = useState({});
  const [busy, setBusy] = useState({});
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [offers, past] = await Promise.all([api.get("/discounts"), api.get("/discounts/history/me")]);
      setDiscounts(offers.data.discounts);
      setHistory(past.data.applications);
    } catch (e) { setError(e.response?.data?.message || "Could not load dashboard"); }
  }
  useEffect(() => { load(); }, []);

  async function action(id, type) {
    setBusy(p => ({ ...p, [id]: true }));
    setMessages(p => ({ ...p, [id]: null }));
    try {
      const orderValue = Number(orderValues[id]);
      const { data } = await api.post(`/discounts/${id}/${type}`, { orderValue });
      setMessages(p => ({ ...p, [id]: { ok: true, text: type === "check"
        ? "Eligible! All configured rules passed."
        : `Applied successfully. Discount: ₹${data.application.discountAmount}. Final amount: ₹${data.application.finalAmount}.` } }));
      if (type === "apply") await load();
    } catch (e) {
      const data = e.response?.data;
      setMessages(p => ({ ...p, [id]: { ok: false, text: [data?.message, ...(data?.reasons || [])].filter(Boolean).join(": ") || "Request failed" } }));
    } finally { setBusy(p => ({ ...p, [id]: false })); }
  }

  return <Layout>
    <div className="page-heading"><div><p className="eyebrow">CUSTOMER PORTAL</p><h1>Available discounts</h1><p className="muted">Enter your order value, check eligibility, and apply an offer.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    <div className="card-grid">
      {discounts.map(d => <section className="panel offer" key={d._id}>
        <div className="offer-top"><span className="pill">{d.code}</span><span className="muted">{d.discountType === "PERCENTAGE" ? `${d.discountValue}% OFF` : `₹${d.discountValue} OFF`}</span></div>
        <h2>{d.name}</h2><p className="muted">{d.description || "Special discount offer"}</p>
        <div className="conditions">
          <p>Minimum order: <b>₹{d.conditions?.minOrderValue || 0}</b></p>
          <p>Usage: <b>{d.usageCount}{d.usageLimit ? ` / ${d.usageLimit}` : " / Unlimited"}</b></p>
          <p>Categories: <b>{d.conditions?.allowedCategories?.length ? d.conditions.allowedCategories.join(", ") : "All"}</b></p>
        </div>
        <label>Order value (₹)<input type="number" min="0.01" step="0.01" value={orderValues[d._id] || ""} onChange={e => setOrderValues(p => ({ ...p, [d._id]: e.target.value }))} placeholder="e.g. 2500" /></label>
        <div className="actions">
          <button className="button secondary" disabled={busy[d._id]} onClick={() => action(d._id, "check")}>Check eligibility</button>
          <button className="button" disabled={busy[d._id]} onClick={() => action(d._id, "apply")}>Apply discount</button>
        </div>
        {messages[d._id] && <div className={`alert ${messages[d._id].ok ? "success" : "error"}`}>{messages[d._id].text}</div>}
      </section>)}
      {!discounts.length && <div className="panel"><p>No active discounts are available right now.</p></div>}
    </div>
    <section className="panel section-gap">
      <h2>Your applied discounts</h2>
      {history.length ? <div className="table-wrap"><table><thead><tr><th>Offer</th><th>Order</th><th>Saved</th><th>Final amount</th><th>Date</th></tr></thead>
        <tbody>{history.map(x => <tr key={x._id}><td>{x.discount?.code || "Offer"}</td><td>₹{x.orderValue}</td><td>₹{x.discountAmount}</td><td>₹{x.finalAmount}</td><td>{new Date(x.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="muted">No discounts applied yet.</p>}
    </section>
  </Layout>;
}
