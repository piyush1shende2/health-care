import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Find from "./pages/Find.jsx";
import Emergency from "./pages/Emergency.jsx";
import Ambulance from "./pages/Ambulance.jsx";
import Rural from "./pages/Rural.jsx";
import Documents from "./pages/Documents.jsx";
import Marketplace from "./pages/Marketplace.jsx";
import Records from "./pages/Records.jsx";
import Blood from "./pages/Blood.jsx";
import Community from "./pages/Community.jsx";
import Careers from "./pages/Careers.jsx";
import Business from "./pages/Business.jsx";
import Network from "./pages/Network.jsx";
import Helplines from "./pages/Helplines.jsx";
import Fitness from "./pages/Fitness.jsx";
import Donation from "./pages/Donation.jsx";
import Funeral from "./pages/Funeral.jsx";
import Login from "./pages/account/Login.jsx";
import Register from "./pages/account/Register.jsx";
import Dashboard from "./pages/account/Dashboard.jsx";
import { ForgotPassword, ResetPassword, VerifyEmail } from "./pages/account/Recovery.jsx";
import AdminLogin from "./pages/admin/AdminLogin.jsx";
import AdminSetup from "./pages/admin/AdminSetup.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="admin/login" element={<AdminLogin />} />
      <Route path="admin" element={<AdminApp />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="find" element={<Find />} />
        <Route path="admin/setup" element={<AdminSetup />} />
        <Route path="emergency" element={<Emergency />} />
        <Route path="ambulance" element={<Ambulance />} />
        <Route path="rural" element={<Rural />} />
        <Route path="documents" element={<Documents />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="records" element={<Records />} />
        <Route path="blood" element={<Blood />} />
        <Route path="community" element={<Community />} />
        <Route path="careers" element={<Careers />} />
        <Route path="business" element={<Business />} />
        <Route path="network" element={<Network />} />
        <Route path="helplines" element={<Helplines />} />
        <Route path="fitness" element={<Fitness />} />
        <Route path="donation" element={<Donation />} />
        <Route path="funeral" element={<Funeral />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="account" element={<Dashboard />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="verify-email" element={<VerifyEmail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
