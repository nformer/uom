import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link, useLocation } from "wouter";
import { ArrowLeft, Check, AlertCircle, Clock, History, Save, Send, Plus, Loader2, Copy, Archive, RotateCcw, AlertTriangle, FileText, BarChart3, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useTenant } from "@/lib/tenant-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Offering, OfferingVersion, Category, TaxCategory, RevenueCategory, AuditEvent } from "@shared/schema";

const channels = [
  { value: "web", label: "Web" },
  { value: "pos", label: "POS" },
  { value: "admin", label: "Admin" },
];

const offeringTypeModules: Record<string, string[]> = {
  membership: ["pricing", "time"],
  class: ["time", "people", "location"],
  appointment: ["time", "people", "resource"],
  rental: ["time", "resource", "pricing"],
  retail: ["goods", "pricing"],
  gift_card: ["pricing"],
  package: ["pricing", "goods"],
};

interface ValidationResult {
  valid: boolean;
  blockers: { field: string; message: string; type: string }[];
  warnings: { field: string; message: string; type: string }[];
  hasWarnings: boolean;
}

interface VersionUsage {
  chargesCount: number;
  bookingsCount: number;
}

export default function OfferingDetailPage() {
  const [, params] = useRoute("/offerings/:id");
  const [, navigate] = useLocation();
  const offeringId = params?.id;
  const { currentTenant, locations } = useTenant();
  const { toast } = useToast();
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [publishReason, setPublishReason] = useState("");
  const [warningsAcknowledged, setWarningsAcknowledged] = useState(false);
  const [compareVersionId, setCompareVersionId] = useState<string | null>(null);

  const { data: offering, isLoading: offeringLoading } = useQuery<Offering>({
    queryKey: ["/api/offerings", offeringId],
    enabled: !!offeringId,
  });

  const { data: versions = [] } = useQuery<OfferingVersion[]>({
    queryKey: ["/api/offerings", offeringId, "versions"],
    enabled: !!offeringId,
  });

  const currentVersion = versions.find((v) => v.id === offering?.currentVersionId) || versions[0];
  const lastPublishedVersion = versions.find(v => v.isImmutable && v.id !== currentVersion?.id);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "categories"],
    enabled: !!currentTenant,
  });

  const { data: taxCategories = [] } = useQuery<TaxCategory[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "tax-categories"],
    enabled: !!currentTenant,
  });

  const { data: revenueCategories = [] } = useQuery<RevenueCategory[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "revenue-categories"],
    enabled: !!currentTenant,
  });

  const { data: auditEvents = [] } = useQuery<AuditEvent[]>({
    queryKey: ["/api/audit-events", "offering", offeringId],
    enabled: !!offeringId,
  });

  const { data: versionUsage } = useQuery<VersionUsage>({
    queryKey: ["/api/offering-versions", currentVersion?.id, "usage"],
    enabled: !!currentVersion?.id && currentVersion.isImmutable,
  });

  const [formData, setFormData] = useState<Partial<OfferingVersion> | null>(null);
  const editData = formData || currentVersion;

  const updateVersionMutation = useMutation({
    mutationFn: async (data: Partial<OfferingVersion>) => {
      return apiRequest("PATCH", `/api/offering-versions/${currentVersion?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId, "versions"] });
      setFormData(null);
      toast({ title: "Saved", description: "Changes have been saved." });
    },
  });

  const validateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/offering-versions/${currentVersion?.id}/validate`, {});
      return res.json();
    },
    onSuccess: (data: ValidationResult) => {
      setValidationResult(data);
      if (data.valid && !data.hasWarnings) {
        toast({ title: "Validation Passed", description: "This offering is ready to publish." });
      } else if (data.valid && data.hasWarnings) {
        toast({ title: "Validation Passed with Warnings", description: "Review warnings before publishing." });
      }
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/offering-versions/${currentVersion?.id}/publish`, {
        reason: publishReason,
        warningsAcknowledged: warningsAcknowledged ? validationResult?.warnings.map(w => w.field) : [],
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId] });
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId, "versions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      setValidationResult(null);
      setPublishDialogOpen(false);
      setPublishReason("");
      setWarningsAcknowledged(false);
      toast({ title: "Published", description: "Offering is now live and immutable." });
    },
    onError: (error: any) => {
      toast({ title: "Publish Failed", description: error.message, variant: "destructive" });
    },
  });

  const newDraftMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/offerings/${offeringId}/new-draft`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId] });
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId, "versions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      toast({ title: "Draft Created", description: "A new draft version has been created." });
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/offerings/${offeringId}/duplicate`, {});
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      toast({ title: "Duplicated", description: "Offering has been duplicated." });
      navigate(`/offerings/${data.id}`);
    },
  });

  const retireMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/offerings/${offeringId}/retire`, { reason: "Retired by admin" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      toast({ title: "Retired", description: "Offering has been retired and is no longer available." });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/offerings/${offeringId}/restore`, { reason: "Restored by admin" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      toast({ title: "Restored", description: "Offering has been restored to draft status." });
    },
  });

  useEffect(() => {
    if (currentVersion && !formData) {
      setFormData(null);
    }
  }, [currentVersion?.id]);

  if (offeringLoading || !offering || !currentVersion) {
    return (
      <div className="p-6">
        <Link href="/offerings">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <div className="flex items-center gap-2 mt-4 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading offering details...
        </div>
      </div>
    );
  }

  const isImmutable = currentVersion.isImmutable;
  const isDirty = formData !== null;
  const isRetired = offering.status === "retired";
  const requiredModules = offeringTypeModules[offering.type] || [];
  const compareVersion = compareVersionId ? versions.find(v => v.id === compareVersionId) : null;

  const handleFieldChange = (field: keyof OfferingVersion, value: any) => {
    setFormData((prev) => ({
      ...(prev || currentVersion),
      [field]: value,
    }));
  };

  const handleSave = () => {
    if (!formData) return;
    updateVersionMutation.mutate(formData);
  };

  const handleChannelToggle = (channel: string) => {
    const current = editData?.channelsEnabled || [];
    const updated = current.includes(channel)
      ? current.filter((c) => c !== channel)
      : [...current, channel];
    handleFieldChange("channelsEnabled", updated);
  };

  const handleLocationToggle = (locationId: string) => {
    const current = editData?.locationIds || [];
    const updated = current.includes(locationId)
      ? current.filter((l) => l !== locationId)
      : [...current, locationId];
    handleFieldChange("locationIds", updated);
  };

  const handlePublishClick = async () => {
    await validateMutation.mutateAsync();
    setPublishDialogOpen(true);
  };

  const canPublish = validationResult?.valid && publishReason.trim() !== "" && 
    (!validationResult?.hasWarnings || warningsAcknowledged);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Link href="/offerings">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold">{offering.name}</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant={offering.status === "published" ? "default" : offering.status === "retired" ? "destructive" : "secondary"}>
                {offering.status === "draft" && <Clock className="w-3 h-3 mr-1" />}
                {offering.status === "published" && <Check className="w-3 h-3 mr-1" />}
                {offering.status === "retired" && <Archive className="w-3 h-3 mr-1" />}
                {offering.status}
              </Badge>
              <Badge variant="outline">{offering.type}</Badge>
              <span className="text-sm text-muted-foreground">Version {currentVersion.versionNumber}</span>
              {isImmutable && (
                <Badge variant="outline" className="text-xs">Immutable</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => duplicateMutation.mutate()} disabled={duplicateMutation.isPending} data-testid="button-duplicate">
            <Copy className="w-4 h-4 mr-2" />
            Duplicate
          </Button>
          {isRetired ? (
            <Button variant="outline" onClick={() => restoreMutation.mutate()} disabled={restoreMutation.isPending} data-testid="button-restore">
              <RotateCcw className="w-4 h-4 mr-2" />
              Restore
            </Button>
          ) : (
            <>
              {isImmutable ? (
                <Button onClick={() => newDraftMutation.mutate()} disabled={newDraftMutation.isPending} data-testid="button-new-draft">
                  <Plus className="w-4 h-4 mr-2" />
                  New Draft
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={handleSave} disabled={!isDirty || updateVersionMutation.isPending} data-testid="button-save">
                    {updateVersionMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                    {updateVersionMutation.isPending ? "Saving..." : "Save"}
                  </Button>
                  <Button variant="outline" onClick={() => validateMutation.mutate()} disabled={validateMutation.isPending} data-testid="button-validate">
                    {validateMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                    {validateMutation.isPending ? "Validating..." : "Validate"}
                  </Button>
                  <Button onClick={handlePublishClick} disabled={publishMutation.isPending} data-testid="button-publish">
                    {publishMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                    {publishMutation.isPending ? "Publishing..." : "Publish"}
                  </Button>
                </>
              )}
              {offering.status === "published" && (
                <Button variant="outline" onClick={() => retireMutation.mutate()} disabled={retireMutation.isPending} data-testid="button-retire">
                  <Archive className="w-4 h-4 mr-2" />
                  Retire
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {validationResult && validationResult.blockers.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="w-4 h-4" />
          <AlertTitle>Validation Blockers</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 mt-2">
              {validationResult.blockers.map((err, i) => (
                <li key={i}>{err.field}: {err.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {validationResult && validationResult.warnings.length > 0 && validationResult.blockers.length === 0 && (
        <Alert>
          <AlertTriangle className="w-4 h-4" />
          <AlertTitle>Warnings</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 mt-2">
              {validationResult.warnings.map((warn, i) => (
                <li key={i}>{warn.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="modules">Modules</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6 mt-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <Input
                        value={editData?.name || ""}
                        onChange={(e) => handleFieldChange("name", e.target.value)}
                        disabled={isImmutable || isRetired}
                        data-testid="input-version-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Price</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={editData?.price || "0"}
                        onChange={(e) => handleFieldChange("price", e.target.value)}
                        disabled={isImmutable || isRetired}
                        data-testid="input-version-price"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      value={editData?.description || ""}
                      onChange={(e) => handleFieldChange("description", e.target.value)}
                      disabled={isImmutable || isRetired}
                      data-testid="input-version-description"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Publish Requirements</CardTitle>
                  <CardDescription>Required dimensions for reporting correctness (BR-0004)</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label>Category *</Label>
                      <Select
                        value={editData?.categoryId || ""}
                        onValueChange={(v) => handleFieldChange("categoryId", v)}
                        disabled={isImmutable || isRetired}
                      >
                        <SelectTrigger data-testid="select-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tax Category *</Label>
                      <Select
                        value={editData?.taxCategoryId || ""}
                        onValueChange={(v) => handleFieldChange("taxCategoryId", v)}
                        disabled={isImmutable || isRetired}
                      >
                        <SelectTrigger data-testid="select-tax-category">
                          <SelectValue placeholder="Select tax category" />
                        </SelectTrigger>
                        <SelectContent>
                          {taxCategories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name} ({(parseFloat(cat.rate) * 100).toFixed(2)}%)</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Revenue Category *</Label>
                      <Select
                        value={editData?.revenueCategoryId || ""}
                        onValueChange={(v) => handleFieldChange("revenueCategoryId", v)}
                        disabled={isImmutable || isRetired}
                      >
                        <SelectTrigger data-testid="select-revenue-category">
                          <SelectValue placeholder="Select revenue category" />
                        </SelectTrigger>
                        <SelectContent>
                          {revenueCategories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name} {cat.glCode && `(${cat.glCode})`}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Channel Visibility</CardTitle>
                  <CardDescription>Control where this offering can be sold (BR-0018)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-4">
                    {channels.map((channel) => (
                      <div key={channel.value} className="flex items-center gap-2">
                        <Checkbox
                          id={`channel-${channel.value}`}
                          checked={editData?.channelsEnabled?.includes(channel.value)}
                          onCheckedChange={() => handleChannelToggle(channel.value)}
                          disabled={isImmutable || isRetired}
                          data-testid={`checkbox-channel-${channel.value}`}
                        />
                        <Label htmlFor={`channel-${channel.value}`} className="cursor-pointer">
                          {channel.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Location Availability</CardTitle>
                  <CardDescription>Select locations where this offering is available</CardDescription>
                </CardHeader>
                <CardContent>
                  {locations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No locations available</p>
                  ) : (
                    <div className="flex flex-wrap gap-4">
                      {locations.map((loc) => (
                        <div key={loc.id} className="flex items-center gap-2">
                          <Checkbox
                            id={`loc-${loc.id}`}
                            checked={editData?.locationIds?.includes(loc.id)}
                            onCheckedChange={() => handleLocationToggle(loc.id)}
                            disabled={isImmutable || isRetired}
                            data-testid={`checkbox-location-${loc.id}`}
                          />
                          <Label htmlFor={`loc-${loc.id}`} className="cursor-pointer">
                            {loc.name}
                          </Label>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Version History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {versions.map((v) => (
                      <div
                        key={v.id}
                        className={`p-3 rounded-md border ${v.id === currentVersion.id ? "border-primary bg-primary/5" : "border-border"}`}
                        data-testid={`version-${v.versionNumber}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">v{v.versionNumber}</span>
                          {v.isImmutable ? (
                            <Badge variant="default" className="text-xs">Published</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">Draft</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">${v.price}</p>
                        {v.publishedAt && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Published {new Date(v.publishedAt).toLocaleDateString()}
                          </p>
                        )}
                        {v.publishReason && (
                          <p className="text-xs text-muted-foreground">{v.publishReason}</p>
                        )}
                        {v.id !== currentVersion.id && v.isImmutable && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="mt-2 w-full"
                            onClick={() => setCompareVersionId(v.id)}
                            data-testid={`button-compare-${v.versionNumber}`}
                          >
                            Compare
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {currentVersion.isImmutable && versionUsage && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      Usage
                    </CardTitle>
                    <CardDescription>Transactions referencing this version</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Charges</span>
                        <span className="font-medium">{versionUsage.chargesCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Bookings</span>
                        <span className="font-medium">{versionUsage.bookingsCount}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {currentVersion.isImmutable && (
                <Card>
                  <CardHeader>
                    <CardTitle>OfferingVersion Reference</CardTitle>
                    <CardDescription>Use this ID for "as-sold" tracking (BR-0005)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <code className="text-xs bg-muted p-2 rounded block break-all" data-testid="text-version-id">
                      {currentVersion.id}
                    </code>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="modules" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Module Configuration
              </CardTitle>
              <CardDescription>
                Required modules for {offering.type} offerings: {requiredModules.join(", ")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {requiredModules.map((mod) => (
                  <Card key={mod} className="border-dashed">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm capitalize">{mod} Module</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-muted-foreground">
                        Configure {mod} settings for this offering.
                      </p>
                      <Badge variant="outline" className="mt-2 text-xs">
                        {(editData?.moduleConfig as Record<string, any>)?.[mod] ? "Configured" : "Not configured"}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {requiredModules.length === 0 && (
                <p className="text-sm text-muted-foreground">No module configuration required for this offering type.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Audit History
              </CardTitle>
              <CardDescription>All changes to this offering (BR-0010)</CardDescription>
            </CardHeader>
            <CardContent>
              {auditEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground">No audit events found for this offering.</p>
              ) : (
                <div className="space-y-3">
                  {auditEvents.map((event) => (
                    <div key={event.id} className="p-3 border rounded-md">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{event.eventType}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(event.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {event.reason && (
                        <p className="text-sm mt-2">{event.reason}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish Offering</DialogTitle>
            <DialogDescription>
              This will create an immutable version. Provide a reason for this publish.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {validationResult?.blockers && validationResult.blockers.length > 0 && (
              <Alert variant="destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertTitle>Cannot Publish</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 mt-2">
                    {validationResult.blockers.map((b, i) => (
                      <li key={i}>{b.field}: {b.message}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            {validationResult?.warnings && validationResult.warnings.length > 0 && (
              <Alert>
                <AlertTriangle className="w-4 h-4" />
                <AlertTitle>Warnings</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 mt-2">
                    {validationResult.warnings.map((w, i) => (
                      <li key={i}>{w.message}</li>
                    ))}
                  </ul>
                  <div className="flex items-center gap-2 mt-4">
                    <Checkbox
                      id="ack-warnings"
                      checked={warningsAcknowledged}
                      onCheckedChange={(checked) => setWarningsAcknowledged(!!checked)}
                      data-testid="checkbox-acknowledge-warnings"
                    />
                    <Label htmlFor="ack-warnings" className="cursor-pointer text-sm">
                      I acknowledge these warnings and wish to proceed
                    </Label>
                  </div>
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label>Publish Reason *</Label>
              <Textarea
                value={publishReason}
                onChange={(e) => setPublishReason(e.target.value)}
                placeholder="e.g., Initial release, Price update, Added new locations..."
                data-testid="input-publish-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => publishMutation.mutate()} 
              disabled={!canPublish || publishMutation.isPending}
              data-testid="button-confirm-publish"
            >
              {publishMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!compareVersionId} onOpenChange={(open) => !open && setCompareVersionId(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Version Comparison</DialogTitle>
            <DialogDescription>
              Comparing v{currentVersion.versionNumber} (current) with v{compareVersion?.versionNumber}
            </DialogDescription>
          </DialogHeader>
          {compareVersion && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Current (v{currentVersion.versionNumber})</h4>
                <div className="space-y-2 text-sm">
                  <p><span className="text-muted-foreground">Name:</span> {currentVersion.name}</p>
                  <p><span className="text-muted-foreground">Price:</span> ${currentVersion.price}</p>
                  <p><span className="text-muted-foreground">Channels:</span> {currentVersion.channelsEnabled?.join(", ")}</p>
                  <p><span className="text-muted-foreground">Locations:</span> {currentVersion.locationIds?.length || 0}</p>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Previous (v{compareVersion.versionNumber})</h4>
                <div className="space-y-2 text-sm">
                  <p className={currentVersion.name !== compareVersion.name ? "text-yellow-600 dark:text-yellow-400" : ""}>
                    <span className="text-muted-foreground">Name:</span> {compareVersion.name}
                  </p>
                  <p className={currentVersion.price !== compareVersion.price ? "text-yellow-600 dark:text-yellow-400" : ""}>
                    <span className="text-muted-foreground">Price:</span> ${compareVersion.price}
                  </p>
                  <p><span className="text-muted-foreground">Channels:</span> {compareVersion.channelsEnabled?.join(", ")}</p>
                  <p><span className="text-muted-foreground">Locations:</span> {compareVersion.locationIds?.length || 0}</p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setCompareVersionId(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
