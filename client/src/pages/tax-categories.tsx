import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, DollarSign } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useTenant } from "@/lib/tenant-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { TaxCategory } from "@shared/schema";

export default function TaxCategoriesPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [newTaxCategory, setNewTaxCategory] = useState({ name: "", rate: "0", description: "" });

  const { data: taxCategories = [], isLoading } = useQuery<TaxCategory[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "tax-categories"],
    enabled: !!currentTenant,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newTaxCategory) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/tax-categories`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "tax-categories"] });
      setIsOpen(false);
      setNewTaxCategory({ name: "", rate: "0", description: "" });
      toast({ title: "Tax category created" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Tax Categories</h1>
          <p className="text-muted-foreground">Tax rates for charge calculation</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-tax-category">
              <Plus className="w-4 h-4 mr-2" />
              Add Tax Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Tax Category</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={newTaxCategory.name}
                  onChange={(e) => setNewTaxCategory({ ...newTaxCategory, name: e.target.value })}
                  placeholder="e.g., Standard Tax"
                  data-testid="input-tax-category-name"
                />
              </div>
              <div className="space-y-2">
                <Label>Rate (decimal, e.g., 0.0875 for 8.75%)</Label>
                <Input
                  type="number"
                  step="0.0001"
                  value={newTaxCategory.rate}
                  onChange={(e) => setNewTaxCategory({ ...newTaxCategory, rate: e.target.value })}
                  data-testid="input-tax-category-rate"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={newTaxCategory.description}
                  onChange={(e) => setNewTaxCategory({ ...newTaxCategory, description: e.target.value })}
                  placeholder="Optional description..."
                  data-testid="input-tax-category-description"
                />
              </div>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate(newTaxCategory)}
                disabled={!newTaxCategory.name || createMutation.isPending}
                data-testid="button-submit-tax-category"
              >
                {createMutation.isPending ? "Creating..." : "Create Tax Category"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Tax Categories
          </CardTitle>
          <CardDescription>Tax categories are required for publish gating (BR-0004)</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-muted rounded" />)}
            </div>
          ) : taxCategories.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No tax categories yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Rate</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taxCategories.map((cat) => (
                  <TableRow key={cat.id} data-testid={`row-tax-category-${cat.id}`}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell>{(parseFloat(cat.rate) * 100).toFixed(2)}%</TableCell>
                    <TableCell className="text-muted-foreground">{cat.description || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={cat.isActive ? "default" : "secondary"}>
                        {cat.isActive ? "Active" : "Inactive"}
                      </Badge>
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
