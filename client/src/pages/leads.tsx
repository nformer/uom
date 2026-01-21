import { useQuery, useMutation } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, Loader2, Phone, Mail, ArrowRight, CheckCircle } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Lead, Location } from "@shared/schema";

const stageColors: Record<string, string> = {
  new: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  contacted: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  qualified: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  converted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  lost: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const stages = ["new", "contacted", "qualified", "converted", "lost"];

export default function LeadsPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newLead, setNewLead] = useState({ name: "", email: "", phone: "", source: "walk_in", locationId: "" });

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "leads"],
    enabled: !!currentTenant?.id,
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "locations"],
    enabled: !!currentTenant?.id,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newLead) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/leads`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "leads"] });
      toast({ title: "Lead created", description: "New lead has been added to the pipeline" });
      setCreateDialogOpen(false);
      setNewLead({ name: "", email: "", phone: "", source: "walk_in", locationId: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create lead", variant: "destructive" });
    },
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      return apiRequest("PUT", `/api/leads/${id}`, { stage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "leads"] });
      toast({ title: "Lead updated", description: "Stage has been changed" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update lead", variant: "destructive" });
    },
  });

  const convertMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("POST", `/api/leads/${id}/convert`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "leads"] });
      toast({ title: "Lead converted", description: "Lead has been converted to a customer" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to convert lead", variant: "destructive" });
    },
  });

  const handleCreateLead = () => {
    if (!newLead.name || !newLead.locationId) {
      toast({ title: "Error", description: "Name and location are required", variant: "destructive" });
      return;
    }
    createMutation.mutate(newLead);
  };

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to view leads
          </CardContent>
        </Card>
      </div>
    );
  }

  const leadsByStage = stages.reduce((acc, stage) => {
    acc[stage] = leads?.filter(l => l.stage === stage) || [];
    return acc;
  }, {} as Record<string, Lead[]>);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <UserPlus className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Leads &amp; CRM</h1>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{leads?.length || 0} total</Badge>
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-lead">
                <UserPlus className="w-4 h-4 mr-2" />
                Add Lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Lead</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input
                    data-testid="input-lead-name"
                    placeholder="Full name"
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input
                    data-testid="input-lead-email"
                    type="email"
                    placeholder="email@example.com"
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    data-testid="input-lead-phone"
                    placeholder="(555) 123-4567"
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Source</Label>
                  <Select
                    value={newLead.source}
                    onValueChange={(v) => setNewLead({ ...newLead, source: v })}
                  >
                    <SelectTrigger data-testid="select-lead-source">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="walk_in">Walk-in</SelectItem>
                      <SelectItem value="web">Website</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="social">Social Media</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Location *</Label>
                  <Select
                    value={newLead.locationId}
                    onValueChange={(v) => setNewLead({ ...newLead, locationId: v })}
                  >
                    <SelectTrigger data-testid="select-lead-location">
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      {locations?.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id}>
                          {loc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="w-full"
                  onClick={handleCreateLead}
                  disabled={createMutation.isPending}
                  data-testid="button-submit-lead"
                >
                  {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Lead
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {stages.map((stage) => (
          <Card key={stage} className="min-h-[200px]">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between gap-1 text-sm">
                <span className="capitalize">{stage}</span>
                <Badge variant="secondary" className="text-xs">{leadsByStage[stage].length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isLoading ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
              ) : leadsByStage[stage].length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No leads</p>
              ) : (
                leadsByStage[stage].map((lead) => (
                  <div
                    key={lead.id}
                    className="p-3 rounded-md border bg-card space-y-2"
                    data-testid={`card-lead-${lead.id}`}
                  >
                    <div className="font-medium text-sm">{lead.name}</div>
                    {lead.email && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Mail className="w-3 h-3" />
                        {lead.email}
                      </div>
                    )}
                    {lead.phone && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        {lead.phone}
                      </div>
                    )}
                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">{lead.source}</Badge>
                    </div>
                    {stage !== "converted" && stage !== "lost" && (
                      <div className="flex gap-1 pt-1">
                        {stage !== "qualified" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs"
                            onClick={() => {
                              const nextStage = stages[stages.indexOf(stage) + 1];
                              if (nextStage && nextStage !== "converted" && nextStage !== "lost") {
                                updateStageMutation.mutate({ id: lead.id, stage: nextStage });
                              }
                            }}
                            data-testid={`button-advance-${lead.id}`}
                          >
                            <ArrowRight className="w-3 h-3 mr-1" />
                            Next
                          </Button>
                        )}
                        {stage === "qualified" && (
                          <Button
                            size="sm"
                            variant="default"
                            className="h-7 text-xs"
                            onClick={() => convertMutation.mutate(lead.id)}
                            disabled={convertMutation.isPending}
                            data-testid={`button-convert-${lead.id}`}
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Convert
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Leads</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : leads?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No leads yet. Click "Add Lead" to create your first lead.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leads?.map((lead) => (
                  <TableRow key={lead.id} data-testid={`row-lead-${lead.id}`}>
                    <TableCell className="font-medium">{lead.name}</TableCell>
                    <TableCell>{lead.email || "-"}</TableCell>
                    <TableCell>{lead.phone || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">{lead.source}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={stageColors[lead.stage || "new"]}>
                        {lead.stage || "new"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : "-"}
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
