import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Pencil,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  deleteUser,
  getErrorMessage,
  listUsers,
  updateUser,
} from "../../services/adminService.ts";
import type { AdminUser } from "../../services/adminService.ts";
import { useAuth } from "../Login/AuthContext.tsx"; // adjust path if needed
import {
  Badge,
  Modal,
  Pagination,
  formatDateTime,
  iconButton,
  inputClass,
} from "./AdminUi.tsx";

const PAGE_SIZE = 20;

const AdminUsers = () => {
  const { user: me } = useAuth();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Wait a moment after typing before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setOffset(0);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await listUsers({
        search: debouncedSearch || undefined,
        limit: PAGE_SIZE,
        offset,
      });

      setUsers(data.users);
      setTotal(data.total);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load users."));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, offset]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, reloadKey]);

  const replaceUser = (updated: AdminUser) =>
    setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));

  // ---- quick toggles ----

  const toggleActive = async (u: AdminUser) => {
    try {
      replaceUser(await updateUser(u.id, { is_active: !u.is_active }));
      toast.success(u.is_active ? "User blocked." : "User unblocked.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the user."));
    }
  };

  const toggleAdmin = async (u: AdminUser) => {
    try {
      replaceUser(await updateUser(u.id, { is_admin: !u.is_admin }));
      toast.success(u.is_admin ? "Admin access removed." : "User is now an admin.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the user."));
    }
  };

  // ---- edit ----

  const openEdit = (u: AdminUser) => {
    setEditing(u);
    setEditName(u.full_name ?? "");
    setEditEmail(u.email);
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();

    if (!editing) return;

    setSaving(true);

    try {
      replaceUser(
        await updateUser(editing.id, {
          full_name: editName,
          email: editEmail,
        })
      );

      toast.success("User updated.");
      setEditing(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the user."));
    } finally {
      setSaving(false);
    }
  };

  // ---- delete ----

  const confirmDelete = async () => {
    if (!deleting) return;

    setDeletingBusy(true);

    try {
      await deleteUser(deleting.id);

      toast.success("User deleted.");
      setDeleting(null);

      // Go back a page if the last row of a page was deleted
      if (users.length === 1 && offset > 0) {
        setOffset(Math.max(0, offset - PAGE_SIZE));
      } else {
        setReloadKey((k) => k + 1);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the user."));
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold text-purple-50">
          User Management
        </h1>

        <p className="mt-2 text-purple-200/60">
          View, edit, block or delete accounts. Total users: {total}
        </p>
      </div>

      {/* Search */}

      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7A806D]"
        />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email"
          className={`${inputClass} pl-11`}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Table */}

      <div className="overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A]/70">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#334155] text-xs uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Analyses</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#94A3B8]">
                    Loading users...
                  </td>
                </tr>
              )}

              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#94A3B8]">
                    No users found.
                  </td>
                </tr>
              )}

              {!loading &&
                users.map((u) => {
                  const isMe = u.id === me?.id;

                  return (
                    <tr
                      key={u.id}
                      className="border-b border-[#334155]/60 last:border-0"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-100">
                          {u.full_name || "No name"}
                          {isMe && (
                            <span className="ml-2 text-xs font-normal text-[#A78BFA]">
                              (you)
                            </span>
                          )}
                        </p>

                        <p className="text-xs text-[#94A3B8]">{u.email}</p>
                      </td>

                      <td className="px-4 py-3">
                        <Badge tone={u.is_admin ? "purple" : "slate"}>
                          {u.is_admin ? "Admin" : "User"}
                        </Badge>
                      </td>

                      <td className="px-4 py-3">
                        <Badge tone={u.is_active ? "green" : "red"}>
                          {u.is_active ? "Active" : "Blocked"}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 text-slate-100">
                        {u.analysis_count}
                      </td>

                      <td className="px-4 py-3 text-[#94A3B8]">
                        {formatDateTime(u.created_at)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => openEdit(u)}
                            className={iconButton}
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            title={u.is_admin ? "Remove admin" : "Make admin"}
                            disabled={isMe}
                            onClick={() => toggleAdmin(u)}
                            className={iconButton}
                          >
                            {u.is_admin ? (
                              <ShieldOff size={15} />
                            ) : (
                              <ShieldCheck size={15} />
                            )}
                          </button>

                          <button
                            type="button"
                            title={u.is_active ? "Block" : "Unblock"}
                            disabled={isMe}
                            onClick={() => toggleActive(u)}
                            className={iconButton}
                          >
                            {u.is_active ? (
                              <UserX size={15} />
                            ) : (
                              <UserCheck size={15} />
                            )}
                          </button>

                          <button
                            type="button"
                            title="Delete"
                            disabled={isMe}
                            onClick={() => setDeleting(u)}
                            className={`${iconButton} hover:!border-red-500/50 hover:!text-red-300`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <Pagination
          offset={offset}
          limit={PAGE_SIZE}
          total={total}
          onChange={setOffset}
        />
      </div>

      {/* Edit modal */}

      {editing && (
        <Modal title="Edit user" onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
                Full name
              </label>

              <input
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#94A3B8]">
                Email
              </label>

              <input
                type="email"
                required
                value={editEmail}
                onChange={(event) => setEditEmail(event.target.value)}
                maxLength={254}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-[#334155] px-4 py-2.5 text-sm text-[#94A3B8] transition hover:text-slate-100"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A78BFA] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirmation */}

      {deleting && (
        <Modal title="Delete user?" onClose={() => setDeleting(null)}>
          <p className="text-sm leading-6 text-[#CBD5E1]">
            This permanently deletes{" "}
            <span className="font-semibold text-slate-100">
              {deleting.email}
            </span>{" "}
            and all {deleting.analysis_count} of their saved analyses,
            including uploaded files. This cannot be undone.
          </p>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleting(null)}
              className="rounded-xl border border-[#334155] px-4 py-2.5 text-sm text-[#94A3B8] transition hover:text-slate-100"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={deletingBusy}
              onClick={confirmDelete}
              className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
            >
              {deletingBusy ? "Deleting..." : "Delete user"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminUsers;