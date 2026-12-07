import { useEffect, useState } from "react";
import api from "../api";
import Layout from "../components/Layout";

const initial = {
  name: "", code: "", description: "", discountType: "PERCENTAGE",
  discountValue: "", minOrderValue: "0", usageLimit: "0",
  allowedCategories: [], allowedRoles: []
};

export default function AdminDashboard() {
  const [form, setForm] = useState(initial);
  const [report, setReport] = useState({ discounts: [], totalApplications: 0, recentApplications: [] });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try { const { data } = await api.get("/discounts/reports/usage"); setReport(data); }
    catch (e) { setError(e.response?.data?.message || "Could not load reports"); }
  }
  useEffect(() => { load(); }, []);

  const change = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const toggle = (field, value) => setForm(p => ({
    ...p, [field]: p[field].includes(value) ? p[field].filter(x => x !== value) : [...p[field], value]
  }));

  async function create(e) {
    e.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      await api.post("/discounts", {
        ...form, discountValue: Number(form.discountValue),
        minOrderValue: Number(form.minOrderValue), usageLimit: Number(form.usageLimit)
      });
      setNotice("Discount rule created and saved to MongoDB.");
      setForm(initial); await load();
    } catch (e) { setError(e.response?.data?.message || "Could not create discount"); }
    finally { setBusy(false); }
  }

  async function deactivate(id) {
    if (!window.confirm("Deactivate this discount?")) return;
    try { await api.delete(`/discounts/${id}`); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not deactivate discount"); }
  }

  return <Layout>
    <div className="page-heading"><div><p className="eyebrow">ADMIN CONSOLE</p><h1>Discount management</h1><p className="muted">Create configurable rules and monitor discount usage.</p></div></div>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    <div className="stats">
      <div className="panel stat"><span className="muted">Total offers</span><strong>{report.discounts.length}</strong></div>
      <div className="panel stat"><span className="muted">Total applications</span><strong>{report.totalApplications}</strong></div>
      <div className="panel stat"><span className="muted">Active offers</span><strong>{report.discounts.filter(d => d.isActive).length}</strong></div>
    </div>
    <div className="admin-grid">
      <form className="panel" onSubmit={create}>
        <h2>Create discount rule</h2>
        <label>Offer name<input name="name" value={form.name} onChange={change} required /></label>
        <label>Discount code<input name="code" value={form.code} onChange={change} required /></label>
        <label>Description<textarea name="description" value={form.description} onChange={change} rows="2" /></label>
        <div className="two-col">
          <label>Discount type<select name="discountType" value={form.discountType} onChange={change}><option value="PERCENTAGE">Percentage</option><option value="FIXED">Fixed amount</option></select></label>
          <label>Discount value<input name="discountValue" type="number" min="0.01" step="0.01" value={form.discountValue} onChange={change} required /></label>
        </div>
        <div className="two-col">
          <label>Minimum order (₹)<input name="minOrderValue" type="number" min="0" value={form.minOrderValue} onChange={change} /></label>
          <label>Usage limit (0 = unlimited)<input name="usageLimit" type="number" min="0" value={form.usageLimit} onChange={change} /></label>
        </div>
        <fieldset><legend>Eligible customer categories (none = all)</legend>
          {["REGULAR", "SILVER", "GOLD", "PLATINUM"].map(x => <label className="check" key={x}><input type="checkbox" checked={form.allowedCategories.includes(x)} onChange={() => toggle("allowedCategories", x)} />{x}</label>)}
        </fieldset>
        <fieldset><legend>Eligible roles (none = all)</legend>
          {["CUSTOMER", "ADMIN"].map(x => <label className="check" key={x}><input type="checkbox" checked={form.allowedRoles.includes(x)} onChange={() => toggle("allowedRoles", x)} />{x}</label>)}
        </fieldset>
        <button className="button full" disabled={busy}>{busy ? "Saving..." : "Create rule"}</button>
      </form>
      <section className="panel">
        <h2>Manage discount rules</h2>
        {report.discounts.map(d => <div className="rule-row" key={d._id}>
          <div><b>{d.name}</b><p className="muted">{d.code} · {d.discountType === "PERCENTAGE" ? `${d.discountValue}%` : `₹${d.discountValue}`} · Used {d.usageCount}{d.usageLimit ? `/${d.usageLimit}` : " times"}</p></div>
          <div className="rule-actions"><span className={`status ${d.isActive ? "active" : "inactive"}`}>{d.isActive ? "Active" : "Inactive"}</span>
          {d.isActive && <button className="button danger small" onClick={() => deactivate(d._id)}>Deactivate</button>}</div>
        </div>)}
        {!report.discounts.length && <p className="muted">No discount rules created yet.</p>}
      </section>
    </div>
    <section className="panel section-gap">
      <h2>Recent discount usage</h2>
      {report.recentApplications.length ? <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Discount</th><th>Order</th><th>Saved</th><th>Final amount</th><th>Date</th></tr></thead>
        <tbody>{report.recentApplications.map(a => <tr key={a._id}><td>{a.user?.name || "Unknown"}</td><td>{a.discount?.code || "Offer"}</td><td>₹{a.orderValue}</td><td>₹{a.discountAmount}</td><td>₹{a.finalAmount}</td><td>{new Date(a.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <p className="muted">No applications recorded yet.</p>}
    </section>
  </Layout>;
}
