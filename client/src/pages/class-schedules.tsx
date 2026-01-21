import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Calendar, Clock, Users, Plus, Play, Pause, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTenant } from "@/lib/tenant-context";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ClassSchedule, SessionInstance, Offering } from "@shared/schema";

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  paused: "secondary", 
  ended: "outline",
  scheduled: "default",
  in_progress: "secondary",
  completed: "default",
  cancelled: "destructive",
};

export default function ClassSchedulesPage() {
  const { currentTenant, currentLocation } = useTenant();
  const { toast } = useToast();
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [instanceDialogOpen, setInstanceDialogOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<ClassSchedule | null>(null);

  const { data: schedules = [], isLoading: loadingSchedules } = useQuery<ClassSchedule[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "class-schedules"],
    enabled: !!currentTenant,
  });

  const { data: instances = [], isLoading: loadingInstances } = useQuery<SessionInstance[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "session-instances"],
    enabled: !!currentTenant,
  });

  const { data: offerings = [] } = useQuery<Offering[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "offerings"],
    enabled: !!currentTenant,
  });

  const classOfferings = offerings.filter(o => o.type === "class" && o.status === "published");

  const createScheduleMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/class-schedules`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "class-schedules"] });
      setScheduleDialogOpen(false);
      toast({ title: "Schedule created", description: "Class schedule has been created successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create schedule.", variant: "destructive" });
    },
  });

  const createInstanceMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/session-instances`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "session-instances"] });
      setInstanceDialogOpen(false);
      toast({ title: "Session created", description: "Session instance has been created." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create session.", variant: "destructive" });
    },
  });

  const updateInstanceMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; status: string }) => {
      return apiRequest("PUT", `/api/session-instances/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "session-instances"] });
      toast({ title: "Session updated" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  const handleCreateSchedule = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createScheduleMutation.mutate({
      offeringId: formData.get("offeringId"),
      locationId: currentLocation?.id || null,
      instructorUserId: null,
      recurrencePattern: formData.get("recurrencePattern"),
      dayOfWeek: parseInt(formData.get("dayOfWeek") as string),
      startTime: formData.get("startTime"),
      durationMinutes: parseInt(formData.get("durationMinutes") as string),
      capacity: parseInt(formData.get("capacity") as string),
      startDate: formData.get("startDate"),
      status: "active",
    });
  };

  const handleCreateInstance = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const scheduledAt = new Date(formData.get("scheduledAt") as string);
    const durationMinutes = parseInt(formData.get("durationMinutes") as string) || 60;
    const endAt = new Date(scheduledAt.getTime() + durationMinutes * 60000);
    
    createInstanceMutation.mutate({
      classScheduleId: formData.get("classScheduleId") || null,
      offeringVersionId: formData.get("offeringVersionId") || null,
      locationId: currentLocation?.id || null,
      instructorUserId: null,
      scheduledAt: scheduledAt.toISOString(),
      endAt: endAt.toISOString(),
      capacity: parseInt(formData.get("capacity") as string),
      enrolledCount: 0,
      status: "scheduled",
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Class Schedules</h1>
          <p className="text-muted-foreground">ED-REQ-001/002: Recurring schedules and session instances</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-schedule">
                <Plus className="w-4 h-4 mr-2" />
                New Schedule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Class Schedule</DialogTitle>
                <DialogDescription>Set up a recurring class schedule</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateSchedule}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="offeringId">Class Offering</Label>
                    <Select name="offeringId" required>
                      <SelectTrigger data-testid="select-offering">
                        <SelectValue placeholder="Select a class" />
                      </SelectTrigger>
                      <SelectContent>
                        {classOfferings.map((o) => (
                          <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="recurrencePattern">Pattern</Label>
                      <Select name="recurrencePattern" defaultValue="weekly">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Biweekly</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dayOfWeek">Day</Label>
                      <Select name="dayOfWeek" defaultValue="1">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {dayNames.map((day, i) => (
                            <SelectItem key={i} value={String(i)}>{day}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Start Time</Label>
                      <Input type="time" name="startTime" defaultValue="09:00" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="durationMinutes">Duration (min)</Label>
                      <Input type="number" name="durationMinutes" defaultValue="60" required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="capacity">Capacity</Label>
                      <Input type="number" name="capacity" defaultValue="20" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date</Label>
                      <Input type="date" name="startDate" required />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createScheduleMutation.isPending} data-testid="button-submit-schedule">
                    Create Schedule
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={instanceDialogOpen} onOpenChange={setInstanceDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-create-session">
                <Calendar className="w-4 h-4 mr-2" />
                New Session
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Session Instance</DialogTitle>
                <DialogDescription>Create a one-off or scheduled session</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateInstance}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="classScheduleId">From Schedule (optional)</Label>
                    <Select name="classScheduleId">
                      <SelectTrigger>
                        <SelectValue placeholder="One-off session" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">One-off session</SelectItem>
                        {schedules.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.daysOfWeek?.map(d => dayNames[d]).join(", ") || "Daily"} @ {s.startTime}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="scheduledAt">Date & Time</Label>
                    <Input type="datetime-local" name="scheduledAt" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="durationMinutes">Duration (min)</Label>
                      <Input type="number" name="durationMinutes" defaultValue="60" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="capacity">Capacity</Label>
                      <Input type="number" name="capacity" defaultValue="20" required />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createInstanceMutation.isPending} data-testid="button-submit-session">
                    Create Session
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="schedules">
        <TabsList>
          <TabsTrigger value="schedules" data-testid="tab-schedules">
            <Clock className="w-4 h-4 mr-2" />
            Recurring Schedules
          </TabsTrigger>
          <TabsTrigger value="instances" data-testid="tab-instances">
            <Calendar className="w-4 h-4 mr-2" />
            Session Instances
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Class Schedules
              </CardTitle>
              <CardDescription>Recurring class templates (ED-REQ-001)</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingSchedules ? (
                <div className="animate-pulse space-y-2">
                  {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                </div>
              ) : schedules.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No class schedules yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Create recurring schedules for your classes.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Day & Time</TableHead>
                      <TableHead>Pattern</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Capacity</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedules.map((schedule) => (
                      <TableRow key={schedule.id} data-testid={`row-schedule-${schedule.id}`}>
                        <TableCell>
                          <p className="font-medium">{schedule.daysOfWeek?.map(d => dayNames[d]).join(", ") || "Daily"}</p>
                          <p className="text-sm text-muted-foreground">{schedule.startTime}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{schedule.recurrenceType}</Badge>
                        </TableCell>
                        <TableCell>{schedule.durationMinutes} min</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {schedule.capacity}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={schedule.isActive ? "default" : "secondary"}>
                            {schedule.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setSelectedSchedule(schedule)}
                            data-testid={`button-view-schedule-${schedule.id}`}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="instances" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Session Instances
              </CardTitle>
              <CardDescription>Individual class sessions with capacity tracking (ED-REQ-002)</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingInstances ? (
                <div className="animate-pulse space-y-2">
                  {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                </div>
              ) : instances.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No session instances yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Sessions are materialized from schedules or created as one-offs.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Scheduled</TableHead>
                      <TableHead>Enrollment</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {instances.map((instance) => (
                      <TableRow key={instance.id} data-testid={`row-instance-${instance.id}`}>
                        <TableCell>
                          <p className="font-medium">
                            {new Date(instance.scheduledAt).toLocaleDateString()}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(instance.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {instance.endAt && ` - ${new Date(instance.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          </p>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            <span className={(instance.bookedCount || 0) >= (instance.capacity || 0) ? "text-destructive font-medium" : ""}>
                              {instance.bookedCount || 0}/{instance.capacity}
                            </span>
                            {(instance.bookedCount || 0) >= (instance.capacity || 0) && (
                              <Badge variant="destructive" className="text-xs">Full</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusColors[instance.status || "scheduled"]}>
                            {instance.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {instance.status === "scheduled" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => updateInstanceMutation.mutate({ id: instance.id, status: "in_progress" })}
                                title="Start Session"
                                data-testid={`button-start-${instance.id}`}
                              >
                                <Play className="w-4 h-4" />
                              </Button>
                            )}
                            {instance.status === "in_progress" && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => updateInstanceMutation.mutate({ id: instance.id, status: "completed" })}
                                title="Complete Session"
                                data-testid={`button-complete-${instance.id}`}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                            )}
                            {(instance.status === "scheduled" || instance.status === "in_progress") && (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => updateInstanceMutation.mutate({ id: instance.id, status: "cancelled" })}
                                title="Cancel Session"
                                data-testid={`button-cancel-${instance.id}`}
                              >
                                <Pause className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
