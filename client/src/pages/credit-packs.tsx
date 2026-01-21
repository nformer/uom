import { useQuery } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { CreditCard, Loader2 } from "lucide-react";
import type { CreditBalance } from "@shared/schema";

export default function CreditPacksPage() {
  const { currentTenant } = useTenant();

  const { data: creditBalances, isLoading } = useQuery<CreditBalance[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "credit-balances"],
    enabled: !!currentTenant?.id,
  });

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to view credit packs
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalCredits = creditBalances?.reduce((sum, b) => sum + b.initialCredits, 0) || 0;
  const usedCredits = creditBalances?.reduce((sum, b) => sum + (b.initialCredits - b.remainingCredits), 0) || 0;
  const activeBalances = creditBalances?.filter(b => b.isActive) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CreditCard className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Credit Packs</h1>
        </div>
        <Badge variant="outline">{creditBalances?.length || 0} packs sold</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Credits Sold</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-total-credits">{totalCredits}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Credits Used</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-used-credits">{usedCredits}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Packs</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-active-packs">{activeBalances.length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Credit Pack Balances</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : creditBalances?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No credit packs yet. Sell a package offering in POS to create one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Purchased</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {creditBalances?.map((b) => {
                  const usedPercent = ((b.initialCredits - b.remainingCredits) / b.initialCredits) * 100;
                  return (
                    <TableRow key={b.id} data-testid={`row-credit-${b.id}`}>
                      <TableCell className="font-medium">{b.customerName}</TableCell>
                      <TableCell>{b.customerEmail}</TableCell>
                      <TableCell>
                        <span className="font-mono" data-testid={`text-balance-${b.id}`}>
                          {b.remainingCredits} / {b.initialCredits}
                        </span>
                      </TableCell>
                      <TableCell className="w-32">
                        <Progress value={usedPercent} className="h-2" />
                        <span className="text-xs text-muted-foreground">{usedPercent.toFixed(0)}% used</span>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={b.isActive ? "default" : "secondary"}
                          data-testid={`badge-status-${b.id}`}
                        >
                          {b.isActive ? "Active" : "Exhausted"}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(b.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
