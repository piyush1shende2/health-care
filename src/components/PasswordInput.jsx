import { useState } from "react";

// Password box with a show/hide eye button. Accepts the same props as <input>.
export default function PasswordInput({ style, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "block", ...style }}>
      <input {...props} type={show ? "text" : "password"} style={{ paddingRight: 44 }} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
        style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "none", border: 0, cursor: "pointer", fontSize: 18, padding: 6, lineHeight: 1 }}>
        {show ? "🙈" : "👁️"}
      </button>
    </span>
  );
}
