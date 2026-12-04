// Shared shell for SPK admin surfaces that mount existing runtime services.
// UI-only wrapper — no business logic added.
import { Card, CardContent } from "@/components/ui/card";
import { ReactNode } from "react";

interface Props {
  title: string;
  description: string;
  reuses: string;
  children?: ReactNode;
}

export default function SPKPlaceholderPanel({ description, children }: Props) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-2 pt-6">
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
      {children}
    </div>
  );
}