import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import ProtectedRoute from "./components/auth/ProtectedRoute";
import Landing from "./pages/Landing/index";
import Dashboard from "./pages/Dashboard/index";
import NewsDetection from "./pages/NewsDetection/index";
import URLDetection from "./pages/URLDetection/index";
import EmailDetection from "./pages/EmailDetection/index";
import DeepfakeDetection from "./pages/DeepfakeDetection/index";
import History from "./pages/History/index";
import Reports from "./pages/Reports/index";
import SavedResults from "./pages/SavedResults/index";
import Analytics from "./pages/Analytics/index";
import API from "./pages/API/index";
import Settings from "./pages/Settings/index";
import Help from "./pages/Help/index";
import Login from "./pages/Login/index";
import FakeJobs from "./pages/FakeJobs/index";
import Register from "./pages/Register/index";
import Profile from "./pages/Profile/index";
import HistoryDetail from "./pages/History/HistoryDetail";
import DashboardLayout from "./layouts/DashboardLayout";
import AdminLayout from "./layouts/AdminLayout";

// Admin side
import AdminRoute from "./pages/Admin/AdminRoute";
import AdminUsers from "./pages/Admin/AdminUsers";
import AdminAnalyses from "./pages/Admin/AdminAnalyses";

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0F172A",
            color: "#F8FAFC",
            border: "1px solid #334155",
          },
        }}
      />
      <Routes>

      {/* Public Pages */}

      <Route
        path="/"
        element={<Landing />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      {/* Application (protected) */}

      <Route element={<ProtectedRoute />}>

        <Route element={<DashboardLayout />}>

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/news"
          element={<NewsDetection />}
        />

        <Route
          path="/url"
          element={<URLDetection />}
        />

        <Route
          path="/email"
          element={<EmailDetection />}
        />

        <Route
          path="/jobs"
          element={<FakeJobs />}
        />

        <Route
          path="/deepfake"
          element={<DeepfakeDetection />}
        />

        <Route
          path="/history"
          element={<History />}
        />
        <Route
          path="/history/:id"
          element={<HistoryDetail />}
        />
        <Route
          path="/reports"
          element={<Reports />}
        />

        <Route
          path="/saved"
          element={<SavedResults />}
        />

        <Route
          path="/analytics"
          element={<Analytics />}
        />

        <Route
          path="/api"
          element={<API />}
        />

        <Route
          path="/settings"
          element={<Settings />}
        />

        <Route
          path="/help"
          element={<Help />}
        />

        <Route
          path="/profile"
          element={<Profile />}
        />

        </Route>

      </Route>

      {/* Admin side: own sidebar, only for users with is_admin = true */}

      <Route element={<AdminRoute />}>

        <Route element={<AdminLayout />}>

          <Route
            path="/admin"
            element={<Navigate to="/admin/users" replace />}
          />

          <Route
            path="/admin/users"
            element={<AdminUsers />}
          />

          <Route
            path="/admin/analyses"
            element={<AdminAnalyses />}
          />

        </Route>

      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
    </>
  );
}

export default App;