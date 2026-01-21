import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Receipt } from "lucide-react";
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
import type { RevenueCategory } from "@shared/schema";

export default function RevenueCategoriesPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [newRevenueCategory, setNewRevenueCategory] = useState({ name: "", glCode: "", description: "" });

  const { data: revenueCategories = [], isLoading } = useQuery<RevenueCategory[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "revenue-categories"],
    enabled: !!currentTenant,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof newRevenueCategory) => {
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/revenue-categories`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "revenue-categories"] });
      setIsOpen(false);
      setNewRevenueCategory({ name: "", glCode: "", description: "" });
      toast({ title: "Revenue category created" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Revenue Categories</h1>
          <p className="text-muted-foreground">GL codes for financial reporting</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-revenue-category">
              <Plus className="w-4 h-4 mr-2" />
              Add Revenue Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Revenue Category</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={newRevenueCategory.name}
                  onChange={(e) => setNewRevenueCategory({ ...newRevenueCategory, name: e.target.value })}
                  placeholder="e.g., Class Revenue"
                  data-testid="input-revenue-category-name"
                />
              </div>
              <div className="space-y-2">
                <Label>GL Code</Label>
                <Input
                  value={newRevenueCategory.glCode}
                  onChange={(e) => setNewRevenueCategory({ ...newRevenueCategory, glCode: e.target.value })}
                  placeholder="e.g., 4100"
                  data-testid="input-revenue-category-glcode"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={newRevenueCategory.description}
                  onChange={(e) => setNewRevenueCategory({ ...newRevenueCategory, description: e.target.value })}
                  placeholder="Optional description..."
                  data-testid="input-revenue-category-description"
                />
              </div>
              <Button
                className="w-full"
                onClick={() => createMutation.mutate(newRevenueCategory)}
                disabled={!newRevenueCategory.name || createMutation.isPending}
                data-testid="button-submit-revenue-category"
              >
                {createMutation.isPending ? "Creating..." : "Create Revenue Category"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Revenue Categories
          </CardTitle>
          <CardDescription>Revenue categories are required for publish gating (BR-0004)</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-muted rounded" />)}
            </div>
          ) : revenueCategories.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No revenue categories yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>GL Code</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenueCategories.map((cat) => (
                  <TableRow key={cat.id} data-testid={`row-revenue-category-${cat.id}`}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell><code className="bg-muted px-1 rounded">{cat.glCode || "—"}</code></TableCell>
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
