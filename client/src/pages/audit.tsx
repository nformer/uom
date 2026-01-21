import { useQuery } from "@tanstack/react-query";
import { History, Search, Filter } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTenant } from "@/lib/tenant-context";
import type { AuditEvent } from "@shared/schema";

const eventTypeColors: Record<string, string> = {
  "offering.created": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "offering.updated": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  "offering.version_published": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  "offering.draft_created": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  "charge.committed": "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  "refund.issued": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  "adjustment.applied": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  "category.created": "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  "tax_category.created": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  "revenue_category.created": "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
  "booking.created": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
};

export default function AuditPage() {
  const { currentTenant } = useTenant();
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const { data: auditEvents = [], isLoading } = useQuery<AuditEvent[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "audit-events"],
    enabled: !!currentTenant,
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  const filteredEvents = auditEvents.filter((event) => {
    const matchesSearch = !searchTerm || 
      event.eventType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.entityId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.reason?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !typeFilter || event.eventType.includes(typeFilter);
    return matchesSearch && matchesType;
  });

  const eventTypes = [...new Set(auditEvents.map((e) => e.eventType.split(".")[0]))];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Audit Log</h1>
          <p className="text-muted-foreground">Append-only evidence-grade audit trail (BR-0010)</p>
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search events..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-audit-search"
          />
        </div>
        <div className="flex gap-2">
          <Badge
            variant={typeFilter === "" ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => setTypeFilter("")}
          >
            All
          </Badge>
          {eventTypes.map((type) => (
            <Badge
              key={type}
              variant={typeFilter === type ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => setTypeFilter(type)}
            >
              {type}
            </Badge>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            Audit Events
          </CardTitle>
          <CardDescription>
            {filteredEvents.length} events shown
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
            </div>
          ) : filteredEvents.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No audit events found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvents.map((event) => (
                  <TableRow key={event.id} data-testid={`row-audit-${event.id}`}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {new Date(event.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge className={eventTypeColors[event.eventType] || "bg-gray-100 text-gray-800"}>
                        {event.eventType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{event.entityType}</p>
                        <p className="text-xs text-muted-foreground font-mono">{event.entityId.slice(0, 8)}...</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {event.actorEmail || event.actorId || "system"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                      {event.reason || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
