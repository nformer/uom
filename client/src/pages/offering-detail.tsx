import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Check, AlertCircle, Clock, History, Save, Send, Plus, Loader2 } from "lucide-react";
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
import { useTenant } from "@/lib/tenant-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Offering, OfferingVersion, Category, TaxCategory, RevenueCategory } from "@shared/schema";

const channels = [
  { value: "web", label: "Web" },
  { value: "pos", label: "POS" },
  { value: "admin", label: "Admin" },
];

export default function OfferingDetailPage() {
  const [, params] = useRoute("/offerings/:id");
  const offeringId = params?.id;
  const { currentTenant, locations } = useTenant();
  const { toast } = useToast();
  const [validationErrors, setValidationErrors] = useState<{ field: string; message: string }[]>([]);

  const { data: offering } = useQuery<Offering>({
    queryKey: ["/api/offerings", offeringId],
    enabled: !!offeringId,
  });

  const { data: versions = [] } = useQuery<OfferingVersion[]>({
    queryKey: ["/api/offerings", offeringId, "versions"],
    enabled: !!offeringId,
  });

  const currentVersion = versions.find((v) => v.id === offering?.currentVersionId) || versions[0];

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
    onSuccess: (data) => {
      if (data.valid) {
        setValidationErrors([]);
        toast({ title: "Validation Passed", description: "This offering is ready to publish." });
      } else {
        setValidationErrors(data.blockers || []);
      }
    },
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/offering-versions/${currentVersion?.id}/publish`, {
        reason: "Published via admin",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId] });
      queryClient.invalidateQueries({ queryKey: ["/api/offerings", offeringId, "versions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      setValidationErrors([]);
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

  useEffect(() => {
    if (currentVersion && !formData) {
      setFormData(null);
    }
  }, [currentVersion?.id]);

  if (!offering || !currentVersion) {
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

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/offerings">
            <Button variant="ghost" size="sm" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold">{offering.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={offering.status === "published" ? "default" : "secondary"}>
                {offering.status === "draft" && <Clock className="w-3 h-3 mr-1" />}
                {offering.status === "published" && <Check className="w-3 h-3 mr-1" />}
                {offering.status}
              </Badge>
              <span className="text-sm text-muted-foreground">Version {currentVersion.versionNumber}</span>
              {isImmutable && (
                <Badge variant="outline" className="text-xs">Immutable</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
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
              <Button onClick={() => publishMutation.mutate()} disabled={publishMutation.isPending || validationErrors.length > 0} data-testid="button-publish">
                {publishMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                {publishMutation.isPending ? "Publishing..." : "Publish"}
              </Button>
            </>
          )}
        </div>
      </div>

      {validationErrors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="w-4 h-4" />
          <AlertTitle>Validation Failed</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 mt-2">
              {validationErrors.map((err, i) => (
                <li key={i}>{err.field}: {err.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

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
                    disabled={isImmutable}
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
                    disabled={isImmutable}
                    data-testid="input-version-price"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={editData?.description || ""}
                  onChange={(e) => handleFieldChange("description", e.target.value)}
                  disabled={isImmutable}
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
                    disabled={isImmutable}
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
                    disabled={isImmutable}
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
                    disabled={isImmutable}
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
                      disabled={isImmutable}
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
                        disabled={isImmutable}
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
                    {v.publishedAt && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Published {new Date(v.publishedAt).toLocaleDateString()}
                      </p>
                    )}
                    {v.publishReason && (
                      <p className="text-xs text-muted-foreground">{v.publishReason}</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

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
    </div>
  );
}
