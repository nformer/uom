import { useQuery, useMutation } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Calendar, Receipt, CreditCard, Loader2, X, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface BookingWithVersion {
  id: string;
  customerId?: string;
  customerName: string;
  customerEmail: string;
  offeringVersionId: string;
  status: string;
  scheduledFor?: Date | string;
  cancelledAt?: Date | string;
  cancelOutcome?: string;
  policySourceLabel?: string;
  offeringVersion?: {
    displayName: string;
    priceCents: number;
  };
}

interface MembershipWithVersion {
  id: string;
  customerEmail: string;
  customerName: string;
  status: string;
  startDate?: Date | string;
  endDate?: Date | string;
  offeringVersion?: {
    displayName: string;
    priceCents: number;
  };
}

interface CreditBalance {
  id: string;
  customerEmail: string;
  balanceRemaining: number;
  originalBalance: number;
  purchasedAt?: Date | string;
}

interface ChargeReceipt {
  id: string;
  status: string;
  totalCents: number;
  paymentMethod?: string;
  committedAt?: Date | string;
  lineItems?: Array<{ displayName: string; unitPriceCents: number; quantity: number }>;
}

const statusColors: Record<string, string> = {
  confirmed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  past_due: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  frozen: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
};

export default function MemberPortalPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [memberEmail, setMemberEmail] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingWithVersion | null>(null);

  const { data: bookings, isLoading: bookingsLoading } = useQuery<BookingWithVersion[]>({
    queryKey: [`/api/tenants/${currentTenant?.id}/member/bookings?email=${encodeURIComponent(memberEmail)}`],
    enabled: !!currentTenant?.id && isLoggedIn && !!memberEmail,
  });

  const { data: receipts, isLoading: receiptsLoading } = useQuery<ChargeReceipt[]>({
    queryKey: [`/api/tenants/${currentTenant?.id}/member/receipts?email=${encodeURIComponent(memberEmail)}`],
    enabled: !!currentTenant?.id && isLoggedIn && !!memberEmail,
  });

  const { data: account, isLoading: accountLoading } = useQuery<{
    memberships: MembershipWithVersion[];
    creditBalances: CreditBalance[];
  }>({
    queryKey: [`/api/tenants/${currentTenant?.id}/member/account?email=${encodeURIComponent(memberEmail)}`],
    enabled: !!currentTenant?.id && isLoggedIn && !!memberEmail,
  });

  const cancelMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      return apiRequest("POST", `/api/bookings/${bookingId}/cancel`, {
        cancelOutcome: "credit",
        cancelOutcomeReason: "Member self-service cancellation",
        policySourceLabel: "Standard cancellation policy",
        channel: "member",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tenants/${currentTenant?.id}/member/bookings?email=${encodeURIComponent(memberEmail)}`] });
      toast({ title: "Booking cancelled", description: "Your booking has been cancelled" });
      setCancelDialogOpen(false);
      setSelectedBooking(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to cancel booking", variant: "destructive" });
    },
  });

  const handleLogin = () => {
    if (!memberEmail) {
      toast({ title: "Error", description: "Please enter your email", variant: "destructive" });
      return;
    }
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setMemberEmail("");
  };

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to access the member portal
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <User className="w-6 h-6 text-primary" />
              <CardTitle>Member Portal</CardTitle>
            </div>
            <CardDescription>
              Enter your email to view your bookings, receipts, and account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Email Address</Label>
              <Input
                data-testid="input-member-email"
                type="email"
                placeholder="your@email.com"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              />
            </div>
            <Button className="w-full" onClick={handleLogin} data-testid="button-member-login">
              View My Account
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const upcomingBookings = bookings?.filter(b => b.status !== "cancelled") || [];
  const cancelledBookings = bookings?.filter(b => b.status === "cancelled") || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <User className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Member Portal</h1>
            <p className="text-sm text-muted-foreground">{memberEmail}</p>
          </div>
        </div>
        <Button variant="outline" onClick={handleLogout} data-testid="button-member-logout">
          Sign Out
        </Button>
      </div>

      <Tabs defaultValue="bookings">
        <TabsList>
          <TabsTrigger value="bookings" data-testid="tab-bookings">
            <Calendar className="w-4 h-4 mr-2" />
            Bookings
          </TabsTrigger>
          <TabsTrigger value="receipts" data-testid="tab-receipts">
            <Receipt className="w-4 h-4 mr-2" />
            Receipts
          </TabsTrigger>
          <TabsTrigger value="account" data-testid="tab-account">
            <CreditCard className="w-4 h-4 mr-2" />
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bookings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              {bookingsLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : upcomingBookings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No upcoming bookings
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upcomingBookings.map((booking) => (
                      <TableRow key={booking.id} data-testid={`row-booking-${booking.id}`}>
                        <TableCell className="font-medium">
                          {booking.offeringVersion?.displayName || "Service"}
                        </TableCell>
                        <TableCell>
                          {booking.scheduledFor
                            ? new Date(booking.scheduledFor).toLocaleString()
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[booking.status] || ""}>
                            {booking.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedBooking(booking);
                              setCancelDialogOpen(true);
                            }}
                            data-testid={`button-cancel-booking-${booking.id}`}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Cancel
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {cancelledBookings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Cancelled Bookings</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Outcome</TableHead>
                      <TableHead>Policy</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cancelledBookings.map((booking) => (
                      <TableRow key={booking.id} data-testid={`row-cancelled-${booking.id}`}>
                        <TableCell className="font-medium">
                          {booking.offeringVersion?.displayName || "Service"}
                        </TableCell>
                        <TableCell>
                          {booking.cancelledAt
                            ? new Date(booking.cancelledAt).toLocaleString()
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{booking.cancelOutcome || "none"}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {booking.policySourceLabel || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="receipts">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              {receiptsLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : !receipts || receipts.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No payment history
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Payment Method</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {receipts.map((receipt) => (
                      <TableRow key={receipt.id} data-testid={`row-receipt-${receipt.id}`}>
                        <TableCell>
                          {receipt.committedAt
                            ? new Date(receipt.committedAt).toLocaleDateString()
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {receipt.lineItems?.map(li => li.displayName).join(", ") || "-"}
                        </TableCell>
                        <TableCell className="font-medium">
                          ${(receipt.totalCents / 100).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{receipt.paymentMethod || "-"}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[receipt.status] || ""}>
                            {receipt.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Memberships</CardTitle>
            </CardHeader>
            <CardContent>
              {accountLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : !account?.memberships || account.memberships.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No active memberships
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Membership</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Start Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {account.memberships.map((membership) => (
                      <TableRow key={membership.id} data-testid={`row-membership-${membership.id}`}>
                        <TableCell className="font-medium">
                          {membership.offeringVersion?.displayName || "Membership"}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[membership.status] || ""}>
                            {membership.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          ${((membership.offeringVersion?.priceCents || 0) / 100).toFixed(2)}/mo
                        </TableCell>
                        <TableCell>
                          {membership.startDate
                            ? new Date(membership.startDate).toLocaleDateString()
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Credit Packs</CardTitle>
            </CardHeader>
            <CardContent>
              {accountLoading ? (
                <div className="flex justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : !account?.creditBalances || account.creditBalances.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No credit packs
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {account.creditBalances.map((balance) => (
                    <Card key={balance.id} data-testid={`card-credit-${balance.id}`}>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold">
                          {balance.balanceRemaining} / {balance.originalBalance}
                        </div>
                        <div className="text-sm text-muted-foreground">Credits remaining</div>
                        <div className="mt-2">
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary"
                              style={{
                                width: `${(balance.balanceRemaining / balance.originalBalance) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Cancel Booking
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this booking?
            </DialogDescription>
          </DialogHeader>
          {selectedBooking && (
            <div className="py-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service:</span>
                <span className="font-medium">
                  {selectedBooking.offeringVersion?.displayName || "Service"}
                </span>
              </div>
              {selectedBooking.scheduledFor && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Scheduled:</span>
                  <span>{new Date(selectedBooking.scheduledFor).toLocaleString()}</span>
                </div>
              )}
              <div className="p-3 bg-muted rounded-md mt-4">
                <p className="text-sm">
                  <strong>Cancellation Policy:</strong> Based on our standard cancellation policy,
                  you will receive a credit for future use.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Keep Booking
            </Button>
            <Button
              variant="destructive"
              onClick={() => selectedBooking && cancelMutation.mutate(selectedBooking.id)}
              disabled={cancelMutation.isPending}
              data-testid="button-confirm-cancel"
            >
              {cancelMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Cancel Booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
