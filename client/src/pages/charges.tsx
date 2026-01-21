import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FileText, Eye, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTenant } from "@/lib/tenant-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Charge } from "@shared/schema";

const statusColors: Record<string, string> = {
  quoted: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
  committed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  paid: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  unpaid: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  refunded: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

export default function ChargesPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [selectedCharge, setSelectedCharge] = useState<any>(null);
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustType, setAdjustType] = useState("goodwill");

  const { data: charges = [], isLoading } = useQuery<Charge[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "charges"],
    enabled: !!currentTenant,
  });

  const chargeDetailQuery = useQuery<any>({
    queryKey: ["/api/charges", selectedCharge?.id],
    enabled: !!selectedCharge,
  });

  const refundMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/charges/${selectedCharge?.id}/refund`, {
        amount: refundAmount,
        reason: refundReason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/charges", selectedCharge?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "charges"] });
      setShowRefundDialog(false);
      setRefundAmount("");
      setRefundReason("");
      toast({ title: "Refund issued" });
    },
    onError: (error: any) => {
      toast({ title: "Refund failed", description: error.message, variant: "destructive" });
    },
  });

  const adjustMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/charges/${selectedCharge?.id}/adjust`, {
        type: adjustType,
        amount: adjustAmount,
        reason: adjustReason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/charges", selectedCharge?.id] });
      setShowAdjustDialog(false);
      setAdjustAmount("");
      setAdjustReason("");
      toast({ title: "Adjustment applied" });
    },
    onError: (error: any) => {
      toast({ title: "Adjustment failed", description: error.message, variant: "destructive" });
    },
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  const chargeDetail = chargeDetailQuery.data;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Charges</h1>
          <p className="text-muted-foreground">UCE committed charges with line items, adjustments, and refunds</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            All Charges
          </CardTitle>
          <CardDescription>Immutable charge records (BR-0010: No silent edits)</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded" />)}
            </div>
          ) : charges.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No charges yet. Create a sale in POS.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {charges.map((charge) => (
                  <TableRow key={charge.id} data-testid={`row-charge-${charge.id}`}>
                    <TableCell className="font-mono text-xs">{charge.id.slice(0, 8)}...</TableCell>
                    <TableCell>{charge.customerName || "—"}</TableCell>
                    <TableCell><Badge variant="outline">{charge.channel}</Badge></TableCell>
                    <TableCell className="font-medium">${parseFloat(charge.total).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={statusColors[charge.status]}>{charge.status}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(charge.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={() => setSelectedCharge(charge)} data-testid={`button-view-${charge.id}`}>
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedCharge} onOpenChange={(open) => !open && setSelectedCharge(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Charge Detail</DialogTitle>
          </DialogHeader>
          {chargeDetail ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Charge ID</p>
                  <p className="font-mono">{chargeDetail.id}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge className={statusColors[chargeDetail.status]}>{chargeDetail.status}</Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Channel</p>
                  <p>{chargeDetail.channel}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p>{chargeDetail.customerName || "—"}</p>
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Line Items (OfferingVersion pinned)</h4>
                <div className="space-y-2">
                  {chargeDetail.lineItems?.map((item: any) => (
                    <div key={item.id} className="p-3 bg-muted/50 rounded-md">
                      <div className="flex justify-between">
                        <span className="font-medium">{item.offeringName}</span>
                        <span>${parseFloat(item.total).toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Version: <span className="font-mono">{item.offeringVersionId}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Qty: {item.quantity} × ${parseFloat(item.unitPrice).toFixed(2)} + Tax: ${parseFloat(item.taxAmount).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>${parseFloat(chargeDetail.total).toFixed(2)}</span>
              </div>

              {chargeDetail.adjustments?.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Adjustments
                  </h4>
                  <div className="space-y-2">
                    {chargeDetail.adjustments.map((adj: any) => (
                      <div key={adj.id} className="p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded text-sm">
                        <p><strong>{adj.type}</strong>: ${parseFloat(adj.amount).toFixed(2)}</p>
                        <p className="text-muted-foreground">Reason: {adj.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {chargeDetail.refunds?.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Refunds
                  </h4>
                  <div className="space-y-2">
                    {chargeDetail.refunds.map((ref: any) => (
                      <div key={ref.id} className="p-2 bg-red-50 dark:bg-red-900/20 rounded text-sm">
                        <p><strong>Refund</strong>: ${parseFloat(ref.amount).toFixed(2)}</p>
                        <p className="text-muted-foreground">Reason: {ref.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowAdjustDialog(true)} data-testid="button-adjust">
                  Apply Adjustment
                </Button>
                <Button variant="outline" onClick={() => setShowRefundDialog(true)} data-testid="button-refund">
                  Issue Refund
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">Loading...</p>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Issue Refund</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="0.00"
                data-testid="input-refund-amount"
              />
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Input
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Customer request, error, etc."
                data-testid="input-refund-reason"
              />
            </div>
            <Button
              className="w-full"
              onClick={() => refundMutation.mutate()}
              disabled={!refundAmount || !refundReason || refundMutation.isPending}
              data-testid="button-submit-refund"
            >
              {refundMutation.isPending ? "Processing..." : "Issue Refund"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Adjustment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <select
                className="w-full p-2 border rounded"
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value)}
              >
                <option value="goodwill">Goodwill Credit</option>
                <option value="fee_waiver">Fee Waiver</option>
                <option value="discount">Discount</option>
                <option value="correction">Correction</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.01"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="0.00"
                data-testid="input-adjust-amount"
              />
            </div>
            <div className="space-y-2">
              <Label>Reason (required)</Label>
              <Input
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Reason for adjustment..."
                data-testid="input-adjust-reason"
              />
            </div>
            <Button
              className="w-full"
              onClick={() => adjustMutation.mutate()}
              disabled={!adjustAmount || !adjustReason || adjustMutation.isPending}
              data-testid="button-submit-adjustment"
            >
              {adjustMutation.isPending ? "Processing..." : "Apply Adjustment"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
