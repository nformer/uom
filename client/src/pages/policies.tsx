import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Shield, Plus, FileText, AlertTriangle, CheckCircle, XCircle, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import type { PolicyPack, PolicyRule, PolicyException, PolicyOutcome } from "@shared/schema";

const ruleTypeLabels: Record<string, string> = {
  cancellation_fee: "Cancellation Fee",
  cancellation_credit: "Cancellation Credit",
  cancellation_refund: "Cancellation Refund",
  no_show_fee: "No-Show Fee",
  late_cancel_fee: "Late Cancel Fee",
  booking_restriction: "Booking Restriction",
  freeze_policy: "Freeze Policy",
};

const outcomeTypeLabels: Record<string, string> = {
  fee_charged: "Fee Charged",
  credit_issued: "Credit Issued", 
  refund_issued: "Refund Issued",
  booking_blocked: "Booking Blocked",
  restriction_applied: "Restriction Applied",
};

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  inactive: "secondary",
  pending: "outline",
  approved: "default",
  denied: "destructive",
  expired: "outline",
};

export default function PoliciesPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [packDialogOpen, setPackDialogOpen] = useState(false);
  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [exceptionDialogOpen, setExceptionDialogOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<PolicyPack | null>(null);

  const { data: policyPacks = [], isLoading: loadingPacks } = useQuery<PolicyPack[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "policy-packs"],
    enabled: !!currentTenant,
  });

  const { data: policyRules = [], isLoading: loadingRules } = useQuery<PolicyRule[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "policy-rules"],
    enabled: !!currentTenant,
  });

  const { data: policyExceptions = [], isLoading: loadingExceptions } = useQuery<PolicyException[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "policy-exceptions"],
    enabled: !!currentTenant,
  });

  const { data: policyOutcomes = [] } = useQuery<PolicyOutcome[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "policy-outcomes"],
    enabled: !!currentTenant,
  });

  const createPackMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/policy-packs`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "policy-packs"] });
      setPackDialogOpen(false);
      toast({ title: "Policy pack created", description: "Policy pack has been created successfully." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create policy pack.", variant: "destructive" });
    },
  });

  const createRuleMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/policy-rules`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "policy-rules"] });
      setRuleDialogOpen(false);
      toast({ title: "Policy rule created" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create policy rule.", variant: "destructive" });
    },
  });

  const createExceptionMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/policy-exceptions`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "policy-exceptions"] });
      setExceptionDialogOpen(false);
      toast({ title: "Exception created" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create exception.", variant: "destructive" });
    },
  });

  const updateExceptionMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return apiRequest("PUT", `/api/policy-exceptions/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "policy-exceptions"] });
      toast({ title: "Exception updated" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  const handleCreatePack = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createPackMutation.mutate({
      name: formData.get("name"),
      description: formData.get("description"),
      scopeType: formData.get("scopeType"),
      isDefault: formData.get("isDefault") === "true",
      status: "active",
    });
  };

  const handleCreateRule = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createRuleMutation.mutate({
      policyPackId: formData.get("policyPackId"),
      ruleType: formData.get("ruleType"),
      name: formData.get("name"),
      description: formData.get("description"),
      conditionJson: JSON.stringify({ hoursBeforeStart: parseInt(formData.get("hoursBeforeStart") as string) || 24 }),
      outcomeJson: JSON.stringify({ feePercent: parseInt(formData.get("feePercent") as string) || 0 }),
      precedence: parseInt(formData.get("precedence") as string) || 100,
      isActive: true,
    });
  };

  const handleCreateException = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createExceptionMutation.mutate({
      policyRuleId: formData.get("policyRuleId") || null,
      exceptionType: formData.get("exceptionType"),
      reasonCode: formData.get("reasonCode"),
      description: formData.get("description"),
      requestedBy: formData.get("requestedBy"),
      status: "pending",
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Policy Management</h1>
          <p className="text-muted-foreground">ED-REQ-009/010/011: Policy engine with precedence-based rules</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={packDialogOpen} onOpenChange={setPackDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-pack">
                <Plus className="w-4 h-4 mr-2" />
                New Policy Pack
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Policy Pack</DialogTitle>
                <DialogDescription>Define a collection of related policies</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreatePack}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input name="name" placeholder="Standard Cancellation Policy" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea name="description" placeholder="Describe the policy pack..." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="scopeType">Scope</Label>
                    <Select name="scopeType" defaultValue="organization">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="organization">Organization-wide</SelectItem>
                        <SelectItem value="location">Location-specific</SelectItem>
                        <SelectItem value="offering">Offering-specific</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" name="isDefault" value="true" id="isDefault" />
                    <Label htmlFor="isDefault">Set as default policy pack</Label>
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createPackMutation.isPending} data-testid="button-submit-pack">
                    Create Pack
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-create-rule">
                <FileText className="w-4 h-4 mr-2" />
                New Rule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Policy Rule</DialogTitle>
                <DialogDescription>Define a specific policy rule</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRule}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="policyPackId">Policy Pack</Label>
                    <Select name="policyPackId" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a pack" />
                      </SelectTrigger>
                      <SelectContent>
                        {policyPacks.map((pack) => (
                          <SelectItem key={pack.id} value={pack.id}>{pack.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ruleType">Rule Type</Label>
                    <Select name="ruleType" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ruleTypeLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Rule Name</Label>
                    <Input name="name" placeholder="24-hour cancellation fee" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea name="description" placeholder="Describe the rule..." />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="hoursBeforeStart">Hours Before Start</Label>
                      <Input type="number" name="hoursBeforeStart" defaultValue="24" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feePercent">Fee Percent</Label>
                      <Input type="number" name="feePercent" defaultValue="50" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="precedence">Precedence (lower = higher priority)</Label>
                    <Input type="number" name="precedence" defaultValue="100" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createRuleMutation.isPending} data-testid="button-submit-rule">
                    Create Rule
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={exceptionDialogOpen} onOpenChange={setExceptionDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" data-testid="button-create-exception">
                <AlertTriangle className="w-4 h-4 mr-2" />
                New Exception
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Policy Exception</DialogTitle>
                <DialogDescription>Request an exception to a policy rule</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateException}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="policyRuleId">Policy Rule (optional)</Label>
                    <Select name="policyRuleId">
                      <SelectTrigger>
                        <SelectValue placeholder="General exception" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">General exception</SelectItem>
                        {policyRules.map((rule) => (
                          <SelectItem key={rule.id} value={rule.id}>{rule.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="exceptionType">Exception Type</Label>
                    <Select name="exceptionType" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="waive_fee">Waive Fee</SelectItem>
                        <SelectItem value="reduce_fee">Reduce Fee</SelectItem>
                        <SelectItem value="extend_deadline">Extend Deadline</SelectItem>
                        <SelectItem value="override_restriction">Override Restriction</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reasonCode">Reason Code</Label>
                    <Select name="reasonCode" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="medical">Medical Emergency</SelectItem>
                        <SelectItem value="bereavement">Bereavement</SelectItem>
                        <SelectItem value="weather">Severe Weather</SelectItem>
                        <SelectItem value="system_error">System Error</SelectItem>
                        <SelectItem value="goodwill">Goodwill Gesture</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea name="description" placeholder="Explain the exception request..." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="requestedBy">Requested By</Label>
                    <Input name="requestedBy" placeholder="Staff member name" required />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createExceptionMutation.isPending} data-testid="button-submit-exception">
                    Submit Exception
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="packs">
        <TabsList>
          <TabsTrigger value="packs" data-testid="tab-packs">
            <Shield className="w-4 h-4 mr-2" />
            Policy Packs ({policyPacks.length})
          </TabsTrigger>
          <TabsTrigger value="rules" data-testid="tab-rules">
            <FileText className="w-4 h-4 mr-2" />
            Rules ({policyRules.length})
          </TabsTrigger>
          <TabsTrigger value="exceptions" data-testid="tab-exceptions">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Exceptions ({policyExceptions.length})
          </TabsTrigger>
          <TabsTrigger value="outcomes" data-testid="tab-outcomes">
            <Settings className="w-4 h-4 mr-2" />
            Outcomes ({policyOutcomes.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="packs" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Policy Packs
              </CardTitle>
              <CardDescription>ED-REQ-009: Precedence model (org → site → template → offering)</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingPacks ? (
                <div className="animate-pulse space-y-2">
                  {[1, 2].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                </div>
              ) : policyPacks.length === 0 ? (
                <div className="text-center py-12">
                  <Shield className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No policy packs yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Create policy packs to organize your business rules.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Rules</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Default</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policyPacks.map((pack) => (
                      <TableRow key={pack.id} data-testid={`row-pack-${pack.id}`}>
                        <TableCell>
                          <p className="font-medium">{pack.name}</p>
                          {pack.description && (
                            <p className="text-xs text-muted-foreground">{pack.description}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          {policyRules.filter(r => r.policyPackId === pack.id).length}
                        </TableCell>
                        <TableCell>
                          <Badge variant={pack.isActive ? "default" : "secondary"}>
                            {pack.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {pack.isDefault && <CheckCircle className="w-4 h-4 text-primary" />}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Policy Rules
              </CardTitle>
              <CardDescription>ED-REQ-010: Individual rules with conditions and outcomes</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingRules ? (
                <div className="animate-pulse space-y-2">
                  {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                </div>
              ) : policyRules.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No policy rules yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Create rules to define specific business policies.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rule</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Precedence</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policyRules.sort((a, b) => (a.priority || 0) - (b.priority || 0)).map((rule) => (
                      <TableRow key={rule.id} data-testid={`row-rule-${rule.id}`}>
                        <TableCell>
                          <p className="font-medium">{rule.name}</p>
                          {rule.description && (
                            <p className="text-xs text-muted-foreground">{rule.description}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {ruleTypeLabels[rule.ruleType || ""] || rule.ruleType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{rule.priority}</Badge>
                        </TableCell>
                        <TableCell>
                          {rule.isActive ? (
                            <CheckCircle className="w-4 h-4 text-primary" />
                          ) : (
                            <XCircle className="w-4 h-4 text-muted-foreground" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exceptions" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Policy Exceptions
              </CardTitle>
              <CardDescription>ED-REQ-011: Admin override for exceptional circumstances</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingExceptions ? (
                <div className="animate-pulse space-y-2">
                  {[1, 2].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
                </div>
              ) : policyExceptions.length === 0 ? (
                <div className="text-center py-12">
                  <AlertTriangle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No policy exceptions yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Exceptions allow overriding policies for special cases.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exception</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policyExceptions.map((exception) => (
                      <TableRow key={exception.id} data-testid={`row-exception-${exception.id}`}>
                        <TableCell>
                          <p className="font-medium">{exception.exceptionType?.replace(/_/g, " ")}</p>
                          {exception.reasonDescription && (
                            <p className="text-xs text-muted-foreground">{exception.reasonDescription}</p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{exception.exceptionType}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{exception.reasonCode}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{exception.requestedBy}</TableCell>
                        <TableCell>
                          <Badge variant={statusColors[exception.status || "pending"]}>
                            {exception.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {exception.status === "pending" && (
                            <div className="flex gap-1">
                              <Button
                                size="sm"
                                onClick={() => updateExceptionMutation.mutate({ id: exception.id, status: "approved" })}
                                disabled={updateExceptionMutation.isPending}
                                data-testid={`button-approve-${exception.id}`}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => updateExceptionMutation.mutate({ id: exception.id, status: "denied" })}
                                disabled={updateExceptionMutation.isPending}
                                data-testid={`button-deny-${exception.id}`}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outcomes" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Policy Outcomes
              </CardTitle>
              <CardDescription>Economic impact records via UCE (charges/adjustments)</CardDescription>
            </CardHeader>
            <CardContent>
              {policyOutcomes.length === 0 ? (
                <div className="text-center py-12">
                  <Settings className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No policy outcomes yet.</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Outcomes are created when policies are applied to bookings/cancellations.
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Outcome Type</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Applied At</TableHead>
                      <TableHead>Applied By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policyOutcomes.map((outcome) => (
                      <TableRow key={outcome.id} data-testid={`row-outcome-${outcome.id}`}>
                        <TableCell>
                          <Badge variant="secondary">
                            {outcomeTypeLabels[outcome.outcomeType || ""] || outcome.outcomeType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {outcome.outcomeAmount ? `$${parseFloat(outcome.outcomeAmount).toFixed(2)}` : outcome.outcomeCredits ? `${outcome.outcomeCredits} credits` : "-"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {outcome.appliedAt ? new Date(outcome.appliedAt).toLocaleString() : "-"}
                        </TableCell>
                        <TableCell className="text-sm">{outcome.waivedBy || "-"}</TableCell>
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
