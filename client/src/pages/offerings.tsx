import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, ChevronRight, Check, X, Clock, FileEdit, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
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
import { useTenant } from "@/lib/tenant-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Offering } from "@shared/schema";

const offeringTypes = [
  { value: "membership", label: "Membership" },
  { value: "class", label: "Class" },
  { value: "appointment", label: "Appointment" },
  { value: "rental", label: "Rental" },
  { value: "retail", label: "Retail" },
  { value: "gift_card", label: "Gift Card" },
  { value: "package", label: "Package" },
];

const statusColors: Record<string, string> = {
  draft: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  retired: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
};

export default function OfferingsPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newOffering, setNewOffering] = useState({
    name: "",
    description: "",
    type: "class",
    price: "0",
  });

  const { data: offerings = [], isLoading } = useQuery<Offering[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "offerings"],
    enabled: !!currentTenant,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newOffering) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/offerings`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "offerings"] });
      setIsCreateOpen(false);
      setNewOffering({ name: "", description: "", type: "class", price: "0" });
      toast({ title: "Offering created", description: "New offering has been created as a draft." });
    },
  });

  if (!currentTenant) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Please select a tenant to view offerings.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Offerings</h1>
          <p className="text-muted-foreground">Manage your catalog of sellable and bookable items</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-offering">
              <Plus className="w-4 h-4 mr-2" />
              New Offering
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Offering</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={newOffering.name}
                  onChange={(e) => setNewOffering({ ...newOffering, name: e.target.value })}
                  placeholder="e.g., Yoga Class"
                  data-testid="input-offering-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select value={newOffering.type} onValueChange={(v) => setNewOffering({ ...newOffering, type: v })}>
                  <SelectTrigger data-testid="select-offering-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {offeringTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  value={newOffering.price}
                  onChange={(e) => setNewOffering({ ...newOffering, price: e.target.value })}
                  data-testid="input-offering-price"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newOffering.description}
                  onChange={(e) => setNewOffering({ ...newOffering, description: e.target.value })}
                  placeholder="Brief description..."
                  data-testid="input-offering-description"
                />
              </div>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate(newOffering)}
                disabled={!newOffering.name || createMutation.isPending}
                data-testid="button-submit-offering"
              >
                {createMutation.isPending ? "Creating..." : "Create Offering"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="h-5 bg-muted rounded w-1/2" />
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-4 bg-muted rounded w-1/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : offerings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No offerings yet. Create your first offering to get started.</p>
            <Button onClick={() => setIsCreateOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Offering
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offerings.map((offering) => (
            <Link key={offering.id} href={`/offerings/${offering.id}`}>
              <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-offering-${offering.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base font-medium">{offering.name}</CardTitle>
                    <Badge className={statusColors[offering.status]} variant="secondary">
                      {offering.status === "draft" && <Clock className="w-3 h-3 mr-1" />}
                      {offering.status === "published" && <Check className="w-3 h-3 mr-1" />}
                      {offering.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {offering.description || "No description"}
                  </p>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="text-xs">
                      {offeringTypes.find((t) => t.value === offering.type)?.label || offering.type}
                    </Badge>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
