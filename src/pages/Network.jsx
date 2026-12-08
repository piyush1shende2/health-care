import { useState } from "react";
import { Link } from "react-router-dom";
import { Page, Card, Badge, Empty, Note } from "../components/ui.jsx";
import useStore, { stamp } from "../hooks/useStore.js";
import { PEOPLE } from "../data/sample.js";

export default function Network() {
  const [conns, setConns] = useStore("conns", {});
  const [msgs, setMsgs] = useStore("msgs", {});
  const [active, setActive] = useState("");
  const [text, setText] = useState("");

  const state = (id) => conns[id] || "none";
  const accepted = PEOPLE.filter((p) => state(p.id) === "connected");
  const act = accepted.find((p) => p.id === active);

  const send = (e) => {
    e.preventDefault();
    if (!text.trim() || !act) return;
    setMsgs({ ...msgs, [act.id]: [...(msgs[act.id] || []), { me: true, t: text.trim(), at: stamp() }] });
    setText("");
  };

  return (
    <Page eyebrow="HEALTHCARE NETWORK" title="Connect with the people who care for you"
      sub="Connecting lets you message. It never shares your medical records or identity documents.">
      <div className="g2">
        <Card title="People and organisations" right={<Badge tone="amber">SAMPLE</Badge>}>
          {PEOPLE.map((p) => (
            <div className="item row between" key={p.id}>
              <div><b>{p.name}</b><small>{p.role}</small></div>
              {state(p.id) === "none" && <button className="btn sm" onClick={() => setConns({ ...conns, [p.id]: "pending" })}>Connect</button>}
              {state(p.id) === "pending" && (
                <div className="row"><Badge tone="amber">Pending</Badge>
                  <button className="btn ghost sm" onClick={() => setConns({ ...conns, [p.id]: "connected" })}>Simulate accept</button></div>
              )}
              {state(p.id) === "connected" && <div className="row"><Badge tone="green">Connected</Badge>
                <button className="btn ghost sm" onClick={() => setConns({ ...conns, [p.id]: "none" })}>Remove</button></div>}
            </div>
          ))}
          <Note>Records access is separate. Manage it in <Link to="/records" style={{ textDecoration: "underline" }}>Medical Records</Link>.</Note>
        </Card>
        <Card title="Secure messages">
          {accepted.length === 0 ? <Empty>Connect with someone and simulate their acceptance to start a chat.</Empty> : (
            <>
              <div className="chips" style={{ marginTop: 0 }}>
                {accepted.map((p) => <button key={p.id} className={`chip ${active === p.id ? "on" : ""}`} onClick={() => setActive(p.id)}>{p.name}</button>)}
              </div>
              {act && (
                <>
                  <div className="thread">
                    {(msgs[act.id] || []).length === 0 && <Empty>No messages yet.</Empty>}
                    {(msgs[act.id] || []).map((m, i) => <div key={i} className="msg me">{m.t}</div>)}
                  </div>
                  <form className="row" onSubmit={send}>
                    <input style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" aria-label="Message" />
                    <button className="btn">Send</button>
                  </form>
                  <Note>Messages stay on this device. The other side does not reply in this simulation.</Note>
                </>
              )}
            </>
          )}
        </Card>
      </div>
    </Page>
  );
}
