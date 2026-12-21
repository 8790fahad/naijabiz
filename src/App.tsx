import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Directory from "./pages/Directory";
import BusinessProfile from "./pages/BusinessProfile";
import Discovery from "./pages/Discovery";
import Jobs from "./pages/Jobs";
import Sources from "./pages/Sources";
import Duplicates from "./pages/Duplicates";
import Verification from "./pages/Verification";
import Exports from "./pages/Exports";
import Users from "./pages/Users";
import Categories from "./pages/Categories";
import Audit from "./pages/Audit";
import Settings from "./pages/Settings";

function Guard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-10 text-sm text-slate-500">Loading session…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/"
        element={
          <Guard>
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="directory" element={<Directory />} />
        <Route path="directory/:id" element={<BusinessProfile />} />
        <Route path="discovery" element={<Discovery />} />
        <Route path="jobs" element={<Jobs />} />
        <Route path="sources" element={<Sources />} />
        <Route path="duplicates" element={<Duplicates />} />
        <Route path="verification" element={<Verification />} />
        <Route path="exports" element={<Exports />} />
        <Route path="users" element={<Users />} />
        <Route path="categories" element={<Categories />} />
        <Route path="audit" element={<Audit />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
