import { Page, Card, Badge, Empty, Note } from "../components/ui.jsx";
import useStore, { stamp } from "../hooks/useStore.js";
import { VEHICLES } from "../data/sample.js";

export default function Ambulance() {
  const [vehicles, setVehicles] = useStore("vehicles", VEHICLES);
  const [incidents, setIncidents] = useStore("incidents", []);

  const setStatus = (id, status) => setVehicles(vehicles.map((v) => (v.id === id ? { ...v, status } : v)));

  function accept(inc, vid) {
    if (!vid) return;
    const v = vehicles.find((x) => x.id === vid);
    setIncidents(incidents.map((i) => i.id === inc.id
      ? { ...i, status: "Accepted (simulated)", vehicle: v.name, timeline: [...i.timeline, { t: stamp(), s: `Simulated: ${v.name} accepted` }] } : i));
    setStatus(vid, "Busy");
  }
  function complete(inc) {
    setIncidents(incidents.map((i) => i.id === inc.id
      ? { ...i, status: "Completed (simulated)", timeline: [...i.timeline, { t: stamp(), s: "Simulated: incident closed" }] } : i));
    const v = vehicles.find((x) => x.name === inc.vehicle);
    if (v) setStatus(v.id, "Available");
  }

  const tone = { Available: "green", Busy: "amber", Offline: "grey" };
  const open = incidents.filter((i) => i.status !== "Completed (simulated)");

  return (
    <Page eyebrow="AMBULANCE PROVIDER VIEW" title="Vehicles and incident assignments"
      sub="A training view of what a participating provider would see. A vehicle only counts as dispatched after the provider accepts.">
      <div className="g2">
        <Card title="Vehicles" right={<Badge tone="amber">SAMPLE DATA</Badge>}>
          {vehicles.map((v) => (
            <div className="item row between" key={v.id}>
              <div><b>{v.name} · {v.kind}</b><small>{v.crew}</small></div>
              <div className="row">
                <Badge tone={tone[v.status]}>{v.status}</Badge>
                <select style={{ width: 120 }} value={v.status} onChange={(e) => setStatus(v.id, e.target.value)} aria-label="Change status">
                  <option>Available</option><option>Busy</option><option>Offline</option>
                </select>
              </div>
            </div>
          ))}
        </Card>
        <Card title="Incoming incidents (from the Emergency page)">
          {open.length === 0 && <Empty>No open incidents. Save a simulated report on the Emergency page and it appears here.</Empty>}
          {open.map((i) => (
            <div className="item" key={i.id}>
              <div className="row between"><b>{i.cat} · {i.id}</b><Badge tone={i.status === "Reported" ? "amber" : "green"}>{i.status}</Badge></div>
              <small>{i.place || i.geo}</small>
              {i.status === "Reported" ? (
                <select defaultValue="" onChange={(e) => accept(i, e.target.value)} style={{ marginTop: 8 }} aria-label="Assign vehicle">
                  <option value="">Accept with vehicle…</option>
                  {vehicles.filter((v) => v.status === "Available").map((v) => <option key={v.id} value={v.id}>{v.name} ({v.kind})</option>)}
                </select>
              ) : <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => complete(i)}>Mark completed</button>}
            </div>
          ))}
          <Note>The requester only sees "accepted" because you accepted it here. Real dispatch needs formal agreements with agencies.</Note>
        </Card>
      </div>
    </Page>
  );
}
