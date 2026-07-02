"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { OrganizationMember } from "@/services/organization-members.service";

interface UsersSettingsProps {
  members: OrganizationMember[];
  labels: {
    name: string;
    email: string;
    role: string;
    joined: string;
    empty: string;
    note: string;
    roles: {
      OWNER: string;
      MANAGER: string;
      EMPLOYEE: string;
    };
  };
}

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function UsersSettings({ members, labels }: UsersSettingsProps) {
  if (members.length === 0) {
    return <p className="text-sm text-muted-foreground">{labels.empty}</p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{labels.note}</p>
      <div className="rounded-xl border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.name}</TableHead>
              <TableHead>{labels.email}</TableHead>
              <TableHead>{labels.role}</TableHead>
              <TableHead>{labels.joined}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="font-medium">{member.displayName}</TableCell>
                <TableCell className="text-muted-foreground">
                  {member.email ?? "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={member.role === "OWNER" ? "default" : "secondary"}>
                    {labels.roles[member.role as keyof typeof labels.roles] ??
                      member.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(member.joinedAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
