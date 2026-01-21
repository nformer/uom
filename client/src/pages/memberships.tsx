import { useQuery, useMutation } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Users, Loader2, Pause, X, Play } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Membership } from "@shared/schema";

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  past_due: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  frozen: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function MembershipsPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [selectedMembership, setSelectedMembership] = useState<Membership | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [reason, setReason] = useState("");

  const { data: memberships, isLoading } = useQuery<Membership[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "memberships"],
    enabled: !!currentTenant?.id,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason: string }) => {
      return apiRequest("PATCH", `/api/memberships/${id}`, { status, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "memberships"] });
      toast({ title: "Membership updated", description: `Status changed to ${newStatus}` });
      setDialogOpen(false);
      setSelectedMembership(null);
      setNewStatus("");
      setReason("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update membership", variant: "destructive" });
    },
  });

  const handleStatusChange = () => {
    if (!selectedMembership || !newStatus || !reason) return;
    updateMutation.mutate({ id: selectedMembership.id, status: newStatus, reason });
  };

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to view memberships
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Memberships</h1>
        </div>
        <Badge variant="outline">{memberships?.length || 0} total</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Member Subscriptions</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : memberships?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No memberships yet. Sell a membership offering in POS to create one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberships?.map((m) => (
                  <TableRow key={m.id} data-testid={`row-membership-${m.id}`}>
                    <TableCell className="font-medium">{m.customerName}</TableCell>
                    <TableCell>{m.customerEmail}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[m.status] || ""} data-testid={`badge-status-${m.id}`}>
                        {m.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>{new Date(m.startDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Dialog open={dialogOpen && selectedMembership?.id === m.id} onOpenChange={(open) => {
                        setDialogOpen(open);
                        if (!open) {
                          setSelectedMembership(null);
                          setNewStatus("");
                          setReason("");
                        }
                      }}>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedMembership(m)}
                            data-testid={`button-manage-${m.id}`}
                          >
                            Manage
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Manage Membership</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            <div>
                              <p className="text-sm font-medium">{m.customerName}</p>
                              <p className="text-sm text-muted-foreground">{m.customerEmail}</p>
                              <Badge className={statusColors[m.status] || ""} variant="outline">
                                Current: {m.status.replace("_", " ")}
                              </Badge>
                            </div>
                            
                            <div className="space-y-2">
                              <Label>Change Status To</Label>
                              <Select value={newStatus} onValueChange={setNewStatus}>
                                <SelectTrigger data-testid="select-new-status">
                                  <SelectValue placeholder="Select new status" />
                                </SelectTrigger>
                                <SelectContent>
                                  {m.status !== "active" && (
                                    <SelectItem value="active">
                                      <div className="flex items-center gap-2">
                                        <Play className="w-3 h-3" /> Activate
                                      </div>
                                    </SelectItem>
                                  )}
                                  {m.status !== "frozen" && (
                                    <SelectItem value="frozen">
                                      <div className="flex items-center gap-2">
                                        <Pause className="w-3 h-3" /> Freeze
                                      </div>
                                    </SelectItem>
                                  )}
                                  {m.status !== "cancelled" && (
                                    <SelectItem value="cancelled">
                                      <div className="flex items-center gap-2">
                                        <X className="w-3 h-3" /> Cancel
                                      </div>
                                    </SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-2">
                              <Label>Reason (required)</Label>
                              <Textarea 
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Enter reason for status change..."
                                data-testid="input-reason"
                              />
                            </div>

                            <Button 
                              onClick={handleStatusChange}
                              disabled={!newStatus || !reason || updateMutation.isPending}
                              className="w-full"
                              data-testid="button-confirm-status"
                            >
                              {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                              Confirm Status Change
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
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
