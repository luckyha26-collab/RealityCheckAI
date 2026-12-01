import { Outlet } from "react-router-dom";

import AdminSidebar from "../components/admin/AdminSidebar";

// Layout used by every admin page: admin sidebar on the left,
// the page content on the right.
const AdminLayout = () => {
  return (
    <div className="flex min-h-screen bg-[#08111F]">
      <AdminSidebar />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;