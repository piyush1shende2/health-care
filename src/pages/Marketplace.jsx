import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { PRODUCTS } from "../data/sample.js";

export default function Marketplace() {
  const [kind, setKind] = useState("All");
  const [cart, setCart] = useState([]);
  const [rx, setRx] = useState("");
  const [err, setErr] = useState("");
  const [orders, setOrders] = useStore("orders", []);

  const kinds = ["All", ...new Set(PRODUCTS.map((p) => p.kind))];
  const list = PRODUCTS.filter((p) => kind === "All" || p.kind === kind);
  const total = cart.reduce((s, p) => s + p.price, 0);
  const needsRx = cart.some((p) => p.rx);

  function place() {
    if (!cart.length) return setErr("Your cart is empty.");
    if (needsRx && !rx.trim()) return setErr("A prescription reference is required for prescription-only items.");
    setErr("");
    setOrders([{ id: uid("ORD"), items: cart.map((p) => p.name), total, rx: needsRx ? rx.trim() : "", status: needsRx ? "Awaiting pharmacist verification (simulated)" : "Placed (simulated)", at: stamp() }, ...orders]);
    setCart([]); setRx("");
  }

  return (
    <Page eyebrow="MEDICINE & EQUIPMENT" title="Medicines, equipment and rentals"
      sub="Prescription-only items need a valid prescription verified by a licensed pharmacist before dispatch.">
      <div className="g2">
        <Card title="Catalogue" right={<Badge tone="amber">SAMPLE PRODUCTS</Badge>}>
          <div className="chips" style={{ marginTop: 0, marginBottom: 12 }}>{kinds.map((k) => <button key={k} className={`chip ${kind === k ? "on" : ""}`} onClick={() => setKind(k)}>{k}</button>)}</div>
          {list.map((p) => (
            <div className="item row between" key={p.id}>
              <div><b>{p.name}</b><small>{p.vendor} · ₹{p.price}</small>{p.rx && <Badge tone="red">Prescription required</Badge>}</div>
              <button className="btn sm" onClick={() => setCart([...cart, p])}>Add</button>
            </div>
          ))}
        </Card>
        <div className="stack">
          <Card title={`Cart · ₹${total}`}>
            {cart.length === 0 && <Empty>Nothing added yet.</Empty>}
            {cart.map((p, i) => (
              <div className="item row between" key={i}><span>{p.name}</span><button className="btn ghost sm" onClick={() => setCart(cart.filter((_, k) => k !== i))}>Remove</button></div>
            ))}
            {needsRx && <Field label="Prescription reference number"><input value={rx} onChange={(e) => setRx(e.target.value)} /></Field>}
            {err && <p className="err" style={{ marginTop: 8 }}>{err}</p>}
            <button className="btn" style={{ marginTop: 12 }} onClick={place}>Place order (no payment taken)</button>
            <Note>No payment gateway is connected. Orders only appear in the list below.</Note>
          </Card>
          <Card title="My orders">
            {orders.length === 0 && <Empty>No orders yet.</Empty>}
            {orders.map((o) => <div className="item" key={o.id}><b>{o.id} · ₹{o.total}</b><small>{o.items.join(", ")}</small><Badge tone="amber">{o.status}</Badge></div>)}
          </Card>
        </div>
      </div>
    </Page>
  );
}
