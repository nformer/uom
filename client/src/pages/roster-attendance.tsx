import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Users, CheckCircle, XCircle, Clock, UserCheck, UserX, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTenant } from "@/lib/tenant-context";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { SessionInstance, AttendanceRecord, WaitlistEntry } from "@shared/schema";

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  booked: "default",
  checked_in: "default",
  no_show: "destructive",
  late_cancel: "secondary",
  cancelled: "outline",
  waiting: "secondary",
  offered: "default",
  expired: "outline",
  converted: "default",
};

const statusIcons: Record<string, typeof CheckCircle> = {
  booked: Clock,
  checked_in: CheckCircle,
  no_show: XCircle,
  late_cancel: AlertCircle,
  cancelled: XCircle,
};

export default function RosterAttendancePage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [selectedInstance, setSelectedInstance] = useState<string>("");

  const { data: instances = [], isLoading: loadingInstances } = useQuery<SessionInstance[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "session-instances"],
    enabled: !!currentTenant,
  });

  const { data: attendance = [], isLoading: loadingAttendance } = useQuery<AttendanceRecord[]>({
    queryKey: ["/api/session-instances", selectedInstance, "attendance"],
    enabled: !!selectedInstance,
  });

  const { data: waitlist = [], isLoading: loadingWaitlist } = useQuery<WaitlistEntry[]>({
    queryKey: ["/api/session-instances", selectedInstance, "waitlist"],
    enabled: !!selectedInstance,
  });

  const updateAttendanceMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; status: string; checkedInAt?: string; markedNoShowAt?: string; markedNoShowBy?: string }) => {
      return apiRequest("PUT", `/api/attendance-records/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/session-instances", selectedInstance, "attendance"] });
      toast({ title: "Attendance updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update attendance.", variant: "destructive" });
    },
  });

  const updateWaitlistMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; status: string }) => {
      return apiRequest("PUT", `/api/waitlist-entries/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/session-instances", selectedInstance, "waitlist"] });
      toast({ title: "Waitlist updated" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  const currentInstance = instances.find(i => i.id === selectedInstance);
  const upcomingInstances = instances.filter(i => i.status === "scheduled" || i.status === "in_progress");

  const handleCheckIn = (record: AttendanceRecord) => {
    updateAttendanceMutation.mutate({
      id: record.id,
      status: "checked_in",
      checkedInAt: new Date().toISOString(),
    });
  };

  const handleNoShow = (record: AttendanceRecord) => {
    updateAttendanceMutation.mutate({
      id: record.id,
      status: "no_show",
      markedNoShowAt: new Date().toISOString(),
      markedNoShowBy: "staff",
    });
  };

  const handleOfferSpot = (entry: WaitlistEntry) => {
    updateWaitlistMutation.mutate({
      id: entry.id,
      status: "offered",
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Roster & Attendance</h1>
        <p className="text-muted-foreground">ED-REQ-003/004/008: Check-in, no-show marking, and waitlist management</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Select Session
          </CardTitle>
          <CardDescription>Choose a session to manage roster and attendance</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedInstance} onValueChange={setSelectedInstance}>
            <SelectTrigger className="w-full max-w-md" data-testid="select-session">
              <SelectValue placeholder="Select a session..." />
            </SelectTrigger>
            <SelectContent>
              {upcomingInstances.map((instance) => (
                <SelectItem key={instance.id} value={instance.id}>
                  {new Date(instance.scheduledAt).toLocaleString()} 
                  ({instance.bookedCount || 0}/{instance.capacity})
                  {instance.status === "in_progress" && " - In Progress"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedInstance && currentInstance && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5" />
                    Roster
                  </div>
                  <Badge variant={currentInstance.status === "in_progress" ? "default" : "secondary"}>
                    {currentInstance.status}
                  </Badge>
                </CardTitle>
                <CardDescription>
                  {new Date(currentInstance.scheduledAt).toLocaleString()}
                  {" - "}
                  {attendance.length} enrolled, {attendance.filter(a => a.status === "checked_in").length} checked in
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingAttendance ? (
                  <div className="animate-pulse space-y-2">
                    {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                  </div>
                ) : attendance.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No attendees enrolled yet.</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Attendees appear here when they book this session.
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Customer</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Check-in Time</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendance.map((record) => {
                        const StatusIcon = statusIcons[record.status || "booked"] || Clock;
                        return (
                          <TableRow key={record.id} data-testid={`row-attendance-${record.id}`}>
                            <TableCell>
                              <p className="font-medium">{record.customerName}</p>
                              {record.customerEmail && (
                                <p className="text-xs text-muted-foreground">{record.customerEmail}</p>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusColors[record.status || "booked"]}>
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {record.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {record.checkedInAt ? (
                                <span className="text-sm">
                                  {new Date(record.checkedInAt).toLocaleTimeString()}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {record.status === "booked" && (
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    onClick={() => handleCheckIn(record)}
                                    disabled={updateAttendanceMutation.isPending}
                                    data-testid={`button-checkin-${record.id}`}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Check In
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleNoShow(record)}
                                    disabled={updateAttendanceMutation.isPending}
                                    data-testid={`button-noshow-${record.id}`}
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    No Show
                                  </Button>
                                </div>
                              )}
                              {record.status === "checked_in" && (
                                <span className="text-sm text-muted-foreground">Checked in</span>
                              )}
                              {record.status === "no_show" && (
                                <span className="text-sm text-destructive">Marked no-show</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Waitlist
                </CardTitle>
                <CardDescription>ED-REQ-008: Queue for full sessions</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingWaitlist ? (
                  <div className="animate-pulse space-y-2">
                    {[1, 2].map((i) => <div key={i} className="h-10 bg-muted rounded" />)}
                  </div>
                ) : waitlist.length === 0 ? (
                  <div className="text-center py-8">
                    <Clock className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">No waitlist entries</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {waitlist.sort((a, b) => a.position - b.position).map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between p-3 rounded-md border"
                        data-testid={`waitlist-entry-${entry.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                            {entry.position}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{entry.customerName}</p>
                            <Badge variant={statusColors[entry.status || "waiting"]} className="text-xs">
                              {entry.status}
                            </Badge>
                          </div>
                        </div>
                        {entry.status === "waiting" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOfferSpot(entry)}
                            disabled={updateWaitlistMutation.isPending}
                            data-testid={`button-offer-${entry.id}`}
                          >
                            Offer Spot
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Session Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Capacity</span>
                  <span className="font-medium">{currentInstance.capacity}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Booked</span>
                  <span className="font-medium">{currentInstance.bookedCount || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Available</span>
                  <span className="font-medium">{(currentInstance.capacity || 0) - (currentInstance.bookedCount || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Checked In</span>
                  <span className="font-medium">{attendance.filter(a => a.status === "checked_in").length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">No Shows</span>
                  <span className="font-medium text-destructive">{attendance.filter(a => a.status === "no_show").length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Waitlist</span>
                  <span className="font-medium">{waitlist.filter(w => w.status === "waiting").length}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
