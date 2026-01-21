import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ShoppingCart, Plus, Minus, CreditCard, Clock, Gift, X, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import type { OfferingVersion, CreditBalance } from "@shared/schema";

interface CartItem {
  version: OfferingVersion;
  quantity: number;
}

export default function POSPage() {
  const { currentTenant, currentLocation, businessEntities } = useTenant();
  const { toast } = useToast();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [isPayLater, setIsPayLater] = useState(false);
  const [isComp, setIsComp] = useState(false);
  const [compReason, setCompReason] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastCharge, setLastCharge] = useState<any>(null);
  const [useCredits, setUseCredits] = useState(false);
  const [selectedCreditBalanceId, setSelectedCreditBalanceId] = useState<string>("");
  const [creditsToUse, setCreditsToUse] = useState<number>(0);

  const { data: catalog = [], isLoading } = useQuery<OfferingVersion[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "catalog", "pos", currentLocation?.id],
    queryFn: async () => {
      const res = await fetch(`/api/tenants/${currentTenant?.id}/catalog?channel=pos&locationId=${currentLocation?.id}`);
      if (!res.ok) throw new Error("Failed to fetch catalog");
      return res.json();
    },
    enabled: !!currentTenant && !!currentLocation,
  });
  
  // Fetch customer credit balances when email is provided (EB-REQ-004)
  const { data: customerCreditBalances = [] } = useQuery<CreditBalance[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "credit-balances", "customer", customerEmail],
    queryFn: async () => {
      if (!customerEmail) return [];
      const res = await fetch(`/api/tenants/${currentTenant?.id}/credit-balances/customer/${encodeURIComponent(customerEmail)}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentTenant && !!customerEmail,
  });
  
  const activeCredits = customerCreditBalances.filter((cb: CreditBalance) => cb.isActive && cb.remainingCredits > 0);

  const quoteMutation = useMutation({
    mutationFn: async () => {
      const entity = businessEntities[0];
      if (!entity) throw new Error("No business entity");
      
      const res = await apiRequest("POST", `/api/tenants/${currentTenant?.id}/charges/quote`, {
        items: cart.map((item) => ({
          offeringVersionId: item.version.id,
          quantity: item.quantity,
        })),
        businessEntityId: entity.id,
        locationId: currentLocation?.id,
        customerName,
        customerEmail,
        channel: "pos",
      });
      return res.json();
    },
  });

  const commitMutation = useMutation({
    mutationFn: async (chargeId: string) => {
      const res = await apiRequest("POST", `/api/charges/${chargeId}/commit`, {
        idempotencyKey: `pos-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        paymentMethod: isComp ? "comp" : (isPayLater ? "pay_later" : paymentMethod),
        isPayLater,
        isComp,
        compReason: isComp ? compReason : undefined,
      });
      return res.json();
    },
    onSuccess: async (data) => {
      // Apply credit redemption if selected (EB-REQ-004)
      // Credits are tied to specific charge line items for proper linkage
      if (useCredits && selectedCreditBalanceId && creditsToUse > 0) {
        try {
          // Fetch line items if not returned by commit (ensure data is complete)
          let lineItems = data.lineItems;
          if (!lineItems || lineItems.length === 0) {
            const lineItemsRes = await fetch(`/api/charges/${data.id}/line-items`);
            if (lineItemsRes.ok) {
              lineItems = await lineItemsRes.json();
            }
          }
          
          if (lineItems && lineItems.length > 0) {
            // Find credit-eligible line items (classes, appointments only)
            const creditEligibleTypes = ["class", "appointment"];
            const eligibleLineItems = lineItems.filter((li: any) => {
              const cartItem = cart.find(c => c.version.id === li.offeringVersionId);
              return cartItem && creditEligibleTypes.includes(cartItem.version.type);
            });
            
            if (eligibleLineItems.length > 0) {
              // Calculate total eligible quantity across all eligible line items
              const totalEligibleQty = eligibleLineItems.reduce((sum: number, li: any) => sum + li.quantity, 0);
              const creditsToApply = Math.min(creditsToUse, totalEligibleQty);
              
              // Redeem credits across eligible line items until exhausted (EB-REQ-004)
              let remainingCredits = creditsToApply;
              let totalRedeemed = 0;
              
              for (const lineItem of eligibleLineItems) {
                if (remainingCredits <= 0) break;
                
                const creditsForThisItem = Math.min(remainingCredits, lineItem.quantity);
                
                await apiRequest("POST", `/api/credit-balances/${selectedCreditBalanceId}/redeem`, {
                  creditsUsed: creditsForThisItem,
                  chargeId: data.id,
                  chargeLineItemId: lineItem.id,
                  redeemedOfferingVersionId: lineItem.offeringVersionId,
                });
                
                remainingCredits -= creditsForThisItem;
                totalRedeemed += creditsForThisItem;
              }
              
              if (totalRedeemed > 0) {
                toast({ title: "Credits applied", description: `${totalRedeemed} credits redeemed across ${eligibleLineItems.length} item(s)` });
              }
              
              if (creditsToUse > totalEligibleQty) {
                toast({ title: "Partial credit application", description: `Only ${totalEligibleQty} eligible units available; ${creditsToUse - totalEligibleQty} credits not applied`, variant: "default" });
              }
            } else {
              toast({ title: "No credit-eligible items", description: "Credits can only be applied to classes and appointments", variant: "destructive" });
            }
          } else {
            toast({ title: "Cannot apply credits", description: "No line items found for this charge", variant: "destructive" });
          }
        } catch (e: any) {
          toast({ title: "Credit redemption failed", description: e.message || "Credits could not be applied", variant: "destructive" });
        }
      }
      
      // Auto-create memberships and credit balances for relevant offering types (EB-REQ-001, EB-REQ-003)
      for (const item of cart) {
        if (item.version.type === "membership") {
          await apiRequest("POST", `/api/tenants/${currentTenant?.id}/memberships`, {
            customerName: customerName || "Walk-in Customer",
            customerEmail: customerEmail || undefined,
            offeringVersionId: item.version.id,
            chargeId: data.id,
          });
        } else if (item.version.type === "package") {
          const credits = item.version.moduleConfig && typeof item.version.moduleConfig === 'object' && 'credits' in item.version.moduleConfig 
            ? (item.version.moduleConfig as any).credits 
            : item.quantity * 10;
          await apiRequest("POST", `/api/tenants/${currentTenant?.id}/credit-balances`, {
            customerName: customerName || "Walk-in Customer",
            customerEmail: customerEmail || undefined,
            offeringVersionId: item.version.id,
            chargeId: data.id,
            initialCredits: credits,
          });
        }
      }
      
      setLastCharge(data);
      setShowReceipt(true);
      setCart([]);
      setCustomerName("");
      setCustomerEmail("");
      setIsPayLater(false);
      setIsComp(false);
      setCompReason("");
      setUseCredits(false);
      setSelectedCreditBalanceId("");
      setCreditsToUse(0);
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "charges"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "memberships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "credit-balances"] });
      toast({ title: "Sale completed", description: `Charge #${data.id.slice(0, 8)} committed` });
    },
  });

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    try {
      const quote = await quoteMutation.mutateAsync();
      await commitMutation.mutateAsync(quote.id);
    } catch (error: any) {
      toast({ title: "Checkout failed", description: error.message, variant: "destructive" });
    }
  };

  const addToCart = (version: OfferingVersion) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.version.id === version.id);
      if (existing) {
        return prev.map((item) =>
          item.version.id === version.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { version, quantity: 1 }];
    });
  };

  const updateQuantity = (versionId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.version.id === versionId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + parseFloat(item.version.price) * item.quantity,
    0
  );

  if (!currentTenant || !currentLocation) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Please select a tenant and location.</p>
      </div>
    );
  }

  return (
    <div className="p-6 h-[calc(100vh-4rem)]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">POS Catalog</h1>
          <p className="text-muted-foreground">
            Selling at <span className="font-medium">{currentLocation.name}</span> (channel-gated to POS)
          </p>
        </div>
        <Badge variant="outline">Channel: POS</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 h-[calc(100%-5rem)]">
        <div className="lg:col-span-2 overflow-auto">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {isLoading ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader><div className="h-5 bg-muted rounded w-2/3" /></CardHeader>
                  <CardContent><div className="h-4 bg-muted rounded w-1/2" /></CardContent>
                </Card>
              ))
            ) : catalog.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No offerings available at this location for POS channel.</p>
                </CardContent>
              </Card>
            ) : (
              catalog.map((version) => (
                <Card key={version.id} className="hover-elevate cursor-pointer flex flex-col" data-testid={`catalog-item-${version.id}`}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{version.name}</CardTitle>
                    <Badge variant="outline" className="w-fit text-xs">{version.type}</Badge>
                  </CardHeader>
                  <CardContent className="pb-2 flex-1">
                    <p className="text-sm text-muted-foreground line-clamp-2">{version.description}</p>
                    <p className="text-lg font-semibold mt-2">${parseFloat(version.price).toFixed(2)}</p>
                  </CardContent>
                  <CardFooter className="mt-auto">
                    <Button className="w-full" size="sm" onClick={() => addToCart(version)} data-testid={`button-add-${version.id}`}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add to Cart
                    </Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col">
          <Card className="flex-1 flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Cart
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto">
              {cart.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">Cart is empty</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.version.id} className="flex items-center justify-between gap-2 p-2 bg-muted/50 rounded-md" data-testid={`cart-item-${item.version.id}`}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.version.name}</p>
                        <p className="text-xs text-muted-foreground">${parseFloat(item.version.price).toFixed(2)} each</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => updateQuantity(item.version.id, -1)}>
                          <Minus className="w-3 h-3" />
                        </Button>
                        <span className="w-6 text-center text-sm">{item.quantity}</span>
                        <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => updateQuantity(item.version.id, 1)}>
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
            <Separator />
            <CardContent className="pt-4 space-y-4">
              <div className="space-y-2">
                <Label>Customer Name</Label>
                <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Optional" data-testid="input-customer-name" />
              </div>
              <div className="space-y-2">
                <Label>Customer Email</Label>
                <Input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="For credit lookup" data-testid="input-customer-email" />
              </div>
              
              {/* Credit redemption section (EB-REQ-004) */}
              {activeCredits.length > 0 && (
                <div className="p-3 bg-muted/50 rounded-md space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="use-credits"
                      checked={useCredits}
                      onCheckedChange={(checked) => {
                        setUseCredits(!!checked);
                        if (!checked) {
                          setSelectedCreditBalanceId("");
                          setCreditsToUse(0);
                        }
                      }}
                      data-testid="checkbox-use-credits"
                    />
                    <Label htmlFor="use-credits" className="flex items-center gap-1">
                      <Coins className="w-4 h-4" />
                      Apply Credits
                    </Label>
                  </div>
                  {useCredits && (
                    <div className="space-y-2 pl-6">
                      <Select value={selectedCreditBalanceId} onValueChange={(v) => {
                        setSelectedCreditBalanceId(v);
                        const bal = activeCredits.find((c: CreditBalance) => c.id === v);
                        setCreditsToUse(bal ? Math.min(bal.remainingCredits, cart.length) : 0);
                      }}>
                        <SelectTrigger data-testid="select-credit-balance">
                          <SelectValue placeholder="Select credit pack" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeCredits.map((cb: CreditBalance) => (
                            <SelectItem key={cb.id} value={cb.id}>
                              {cb.customerName} - {cb.remainingCredits} credits
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedCreditBalanceId && (
                        <div className="flex items-center gap-2">
                          <Label>Credits to use:</Label>
                          <Input
                            type="number"
                            min={1}
                            max={activeCredits.find((c: CreditBalance) => c.id === selectedCreditBalanceId)?.remainingCredits || 1}
                            value={creditsToUse}
                            onChange={(e) => setCreditsToUse(parseInt(e.target.value) || 0)}
                            className="w-20"
                            data-testid="input-credits-to-use"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-2xl font-bold" data-testid="text-cart-total">${cartTotal.toFixed(2)}</span>
              </div>
              <div className="grid gap-2 grid-cols-3">
                <Button variant={!isPayLater && !isComp ? "default" : "outline"} className="w-full" onClick={() => { setIsPayLater(false); setIsComp(false); }} data-testid="button-pay-now">
                  <CreditCard className="w-4 h-4 mr-1" />
                  Pay
                </Button>
                <Button variant={isPayLater ? "default" : "outline"} className="w-full" onClick={() => { setIsPayLater(true); setIsComp(false); }} data-testid="button-pay-later">
                  <Clock className="w-4 h-4 mr-1" />
                  Later
                </Button>
                <Button variant={isComp ? "default" : "outline"} className="w-full" onClick={() => { setIsComp(true); setIsPayLater(false); }} data-testid="button-comp">
                  <Gift className="w-4 h-4 mr-1" />
                  Comp
                </Button>
              </div>
              {isComp && (
                <Input value={compReason} onChange={(e) => setCompReason(e.target.value)} placeholder="Comp reason (required)" data-testid="input-comp-reason" />
              )}
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
                disabled={cart.length === 0 || quoteMutation.isPending || commitMutation.isPending || (isComp && !compReason)}
                data-testid="button-checkout"
              >
                {quoteMutation.isPending || commitMutation.isPending ? "Processing..." : "Complete Sale"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Receipt</DialogTitle>
          </DialogHeader>
          {lastCharge && (
            <div className="space-y-4">
              <div className="text-center py-4 bg-green-50 dark:bg-green-900/20 rounded-md">
                <p className="text-green-600 dark:text-green-400 font-semibold">Sale Complete</p>
                <p className="text-sm text-muted-foreground">Charge ID: {lastCharge.id.slice(0, 8)}...</p>
              </div>
              <div className="space-y-2">
                {lastCharge.lineItems?.map((item: any) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.offeringName} x{item.quantity}</span>
                    <span>${parseFloat(item.total).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${parseFloat(lastCharge.subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>${parseFloat(lastCharge.taxTotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>${parseFloat(lastCharge.total).toFixed(2)}</span>
              </div>
              <div className="pt-2 space-y-1 text-sm text-muted-foreground">
                <p>Status: <Badge variant="outline">{lastCharge.status}</Badge></p>
                {lastCharge.isComp && <p>Comp Reason: {lastCharge.compReason}</p>}
                {lastCharge.isPayLater && <p>Payment: Pay Later</p>}
              </div>
              <div className="pt-2 text-xs text-muted-foreground border-t pt-4">
                <p className="font-medium">OfferingVersion References (BR-0005):</p>
                {lastCharge.lineItems?.map((item: any) => (
                  <p key={item.id} className="font-mono break-all">{item.offeringVersionId}</p>
                ))}
              </div>
              <Button className="w-full" onClick={() => setShowReceipt(false)}>Close</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
