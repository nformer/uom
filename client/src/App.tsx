import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { TenantProvider } from "@/lib/tenant-context";
import NotFound from "@/pages/not-found";
import OfferingsPage from "@/pages/offerings";
import OfferingDetailPage from "@/pages/offering-detail";
import CategoriesPage from "@/pages/categories";
import TaxCategoriesPage from "@/pages/tax-categories";
import RevenueCategoriesPage from "@/pages/revenue-categories";
import POSPage from "@/pages/pos";
import ChargesPage from "@/pages/charges";
import BookingsPage from "@/pages/bookings";
import AuditPage from "@/pages/audit";
import OrganizationPage from "@/pages/organization";
import MembershipsPage from "@/pages/memberships";
import CreditPacksPage from "@/pages/credit-packs";
import CloseoutPage from "@/pages/closeout";
import LeadsPage from "@/pages/leads";
import MemberPortalPage from "@/pages/member-portal";
import ClassSchedulesPage from "@/pages/class-schedules";
import RosterAttendancePage from "@/pages/roster-attendance";
import PoliciesPage from "@/pages/policies";
import UserManagementPage from "@/pages/user-management";
import RolesPermissionsPage from "@/pages/roles-permissions";

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/offerings" />
      </Route>
      <Route path="/offerings" component={OfferingsPage} />
      <Route path="/offerings/:id" component={OfferingDetailPage} />
      <Route path="/categories" component={CategoriesPage} />
      <Route path="/tax-categories" component={TaxCategoriesPage} />
      <Route path="/revenue-categories" component={RevenueCategoriesPage} />
      <Route path="/pos" component={POSPage} />
      <Route path="/charges" component={ChargesPage} />
      <Route path="/bookings" component={BookingsPage} />
      <Route path="/memberships" component={MembershipsPage} />
      <Route path="/credit-packs" component={CreditPacksPage} />
      <Route path="/closeout" component={CloseoutPage} />
      <Route path="/leads" component={LeadsPage} />
      <Route path="/member-portal" component={MemberPortalPage} />
      <Route path="/class-schedules" component={ClassSchedulesPage} />
      <Route path="/roster-attendance" component={RosterAttendancePage} />
      <Route path="/policies" component={PoliciesPage} />
      <Route path="/user-management" component={UserManagementPage} />
      <Route path="/roles-permissions" component={RolesPermissionsPage} />
      <Route path="/audit" component={AuditPage} />
      <Route path="/organization" component={OrganizationPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <TenantProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar />
              <div className="flex flex-col flex-1 overflow-hidden">
                <header className="flex items-center justify-between p-3 border-b h-14 shrink-0">
                  <SidebarTrigger data-testid="button-sidebar-toggle" />
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-auto bg-background">
                  <Router />
                </main>
              </div>
            </div>
          </SidebarProvider>
        </TenantProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
