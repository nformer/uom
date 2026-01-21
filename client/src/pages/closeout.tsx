import { useQuery } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calculator, Loader2, Download, DollarSign, AlertCircle, CheckCircle } from "lucide-react";
import { useState } from "react";
import type { Charge } from "@shared/schema";

interface CloseoutSummary {
  totalCharges: number;
  totalRefunds: number;
  totalAdjustments: number;
  paidAmount: number;
  unpaidAmount: number;
  payLaterCount: number;
  compCount: number;
}

interface CloseoutDetails {
  summary: CloseoutSummary;
  charges: (Charge & { 
    refunds: any[]; 
    adjustments: any[]; 
    paymentAttempts: any[];
    totalRefunded: number;
    totalAdjusted: number;
  })[];
  generatedAt: string;
}

export default function CloseoutPage() {
  const { currentTenant, currentLocation } = useTenant();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const { data: closeoutData, isLoading, refetch } = useQuery<CloseoutDetails>({
    queryKey: ["/api/tenants", currentTenant?.id, "closeout/details", { 
      locationId: currentLocation?.id, 
      date: selectedDate 
    }],
    enabled: !!currentTenant?.id,
  });

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to view closeout
          </CardContent>
        </Card>
      </div>
    );
  }

  const summary = closeoutData?.summary;
  const netRevenue = (summary?.totalCharges || 0) - (summary?.totalRefunds || 0) + (summary?.totalAdjustments || 0);
  const hasDiscrepancy = summary ? Math.abs(summary.paidAmount - (summary.totalCharges - summary.unpaidAmount)) > 0.01 : false;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calculator className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Closeout & Reconciliation</h1>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="date">Date:</Label>
          <Input 
            id="date"
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-40"
            data-testid="input-date"
          />
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh">
            Refresh
          </Button>
        </div>
      </div>

      {currentLocation && (
        <Badge variant="outline" className="text-sm">
          Location: {currentLocation.name}
        </Badge>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Gross Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold" data-testid="text-gross-sales">
                  ${summary?.totalCharges.toFixed(2) || "0.00"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Refunds</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-red-600" data-testid="text-refunds">
                  -${summary?.totalRefunds.toFixed(2) || "0.00"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Adjustments</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold" data-testid="text-adjustments">
                  ${summary?.totalAdjustments.toFixed(2) || "0.00"}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Net Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-primary" data-testid="text-net-revenue">
                  ${netRevenue.toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Amount Paid</CardTitle>
                <DollarSign className="w-4 h-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold text-green-600" data-testid="text-paid">
                  ${summary?.paidAmount.toFixed(2) || "0.00"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Unpaid / Pay Later</CardTitle>
                <AlertCircle className="w-4 h-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold text-yellow-600" data-testid="text-unpaid">
                  ${summary?.unpaidAmount.toFixed(2) || "0.00"}
                </p>
                <p className="text-xs text-muted-foreground">{summary?.payLaterCount || 0} pay-later orders</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">Comp Orders</CardTitle>
                {hasDiscrepancy ? (
                  <AlertCircle className="w-4 h-4 text-red-600" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                )}
              </CardHeader>
              <CardContent>
                <p className="text-xl font-bold" data-testid="text-comp-count">
                  {summary?.compCount || 0}
                </p>
                {hasDiscrepancy && (
                  <p className="text-xs text-red-600">Reconciliation discrepancy detected</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Transaction Details</CardTitle>
              <Button variant="outline" size="sm" data-testid="button-export">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              {closeoutData?.charges?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No transactions for this date
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead className="text-right">Refunds</TableHead>
                      <TableHead>Flags</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {closeoutData?.charges?.map((charge) => (
                      <TableRow key={charge.id} data-testid={`row-charge-${charge.id}`}>
                        <TableCell className="text-sm">
                          {charge.committedAt ? new Date(charge.committedAt).toLocaleTimeString() : "-"}
                        </TableCell>
                        <TableCell>{charge.customerName || "Walk-in"}</TableCell>
                        <TableCell>
                          <Badge variant={charge.status === "paid" ? "default" : "secondary"}>
                            {charge.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono">${charge.total}</TableCell>
                        <TableCell className="text-right font-mono text-green-600">${charge.paidAmount}</TableCell>
                        <TableCell className="text-right font-mono text-red-600">
                          {charge.totalRefunded > 0 ? `-$${charge.totalRefunded.toFixed(2)}` : "-"}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {charge.isPayLater && <Badge variant="outline" className="text-xs">Pay Later</Badge>}
                            {charge.isComp && <Badge variant="outline" className="text-xs">Comp</Badge>}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
