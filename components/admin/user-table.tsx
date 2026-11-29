"use client";

import { deleteUserAction, setUserRoleAction } from "@/lib/actions/users";
import type { UserListItem } from "@/lib/data/users";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function UserTable({ users, currentUserId }: { users: UserListItem[]; currentUserId: number }) {
  if (users.length === 0) {
    return <div className="p-8 text-center text-sm text-muted-foreground">No users found.</div>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead className="hidden md:table-cell">Semester</TableHead>
          <TableHead className="hidden md:table-cell">Joined</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((u) => (
          <TableRow key={u.id}>
            <TableCell className="max-w-48 truncate md:max-w-none">{u.email}</TableCell>
            <TableCell>
              <Badge variant={u.role === "admin" ? "default" : "secondary"} className="uppercase">
                {u.role}
              </Badge>
            </TableCell>
            <TableCell className="hidden md:table-cell">{u.semester}</TableCell>
            <TableCell className="hidden md:table-cell">{formatDate(u.createdAt)}</TableCell>
            <TableCell>
              {u.id === currentUserId ? (
                <span className="text-sm text-muted-foreground">You</span>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <ConfirmDeleteButton
                    variant="outline"
                    pendingText="Saving…"
                    confirmText={
                      u.role === "admin"
                        ? `Make ${u.email} a student? They lose access to the admin panel.`
                        : `Make ${u.email} an admin? They can upload and delete notes, moderate posts and manage users.`
                    }
                    action={() => setUserRoleAction(String(u.id), u.role === "admin" ? "student" : "admin")}
                  >
                    {u.role === "admin" ? "Make student" : "Make admin"}
                  </ConfirmDeleteButton>
                  <ConfirmDeleteButton
                    confirmText={`Delete ${u.email} and everything they posted: their comments, threads and replies, including other people's replies under their threads? This can't be undone.`}
                    action={() => deleteUserAction(String(u.id))}
                  />
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
