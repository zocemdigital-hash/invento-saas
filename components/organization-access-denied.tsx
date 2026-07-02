import Link from "next/link";
import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface OrganizationAccessDeniedProps {
  title: string;
  description: string;
  backLabel: string;
}

export function OrganizationAccessDenied({
  title,
  description,
  backLabel,
}: OrganizationAccessDeniedProps) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 lg:px-8">
      <Card>
        <CardHeader className="text-center">
          <span className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full border bg-muted/50">
            <AlertCircle className="size-5 text-muted-foreground" />
          </span>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild variant="outline">
            <Link href="/dashboard">{backLabel}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
