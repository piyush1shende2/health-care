import { Link } from "react-router-dom";
import { Page } from "../components/ui.jsx";

export default function NotFound() {
  return (
    <Page video="bonus" title="Page not found" sub="That page does not exist.">
      <Link className="btn" to="/">Back to home</Link>
    </Page>
  );
}
