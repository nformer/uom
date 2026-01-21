import { Link, useLocation } from "wouter";
import {
  Package, FileText, Tags, DollarSign, Receipt, ClipboardList, 
  ShoppingCart, Building2, History, Settings, Users, CreditCard, Calculator,
  UserPlus, User, Calendar, UserCheck, Shield, Lock
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTenant } from "@/lib/tenant-context";
import { Badge } from "@/components/ui/badge";

const catalogItems = [
  { title: "Offerings", url: "/offerings", icon: Package },
  { title: "Categories", url: "/categories", icon: Tags },
  { title: "Tax Categories", url: "/tax-categories", icon: DollarSign },
  { title: "Revenue Categories", url: "/revenue-categories", icon: Receipt },
];

const commerceItems = [
  { title: "POS Catalog", url: "/pos", icon: ShoppingCart },
  { title: "Charges", url: "/charges", icon: FileText },
  { title: "Bookings", url: "/bookings", icon: ClipboardList },
  { title: "Memberships", url: "/memberships", icon: Users },
  { title: "Credit Packs", url: "/credit-packs", icon: CreditCard },
  { title: "Closeout", url: "/closeout", icon: Calculator },
];

const crmItems = [
  { title: "Leads", url: "/leads", icon: UserPlus },
  { title: "Member Portal", url: "/member-portal", icon: User },
];

const classItems = [
  { title: "Class Schedules", url: "/class-schedules", icon: Calendar },
  { title: "Roster/Attendance", url: "/roster-attendance", icon: UserCheck },
  { title: "Policies", url: "/policies", icon: Shield },
];

const governanceItems = [
  { title: "User Management", url: "/user-management", icon: Users },
  { title: "Roles & Permissions", url: "/roles-permissions", icon: Lock },
  { title: "Audit Log", url: "/audit", icon: History },
  { title: "Organization", url: "/organization", icon: Building2 },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { tenants, currentTenant, setCurrentTenant, locations, currentLocation, setCurrentLocation } = useTenant();

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
            <Settings className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-semibold">Operations Platform</h1>
            <p className="text-xs text-muted-foreground">B2B SaaS Prototype</p>
          </div>
        </div>
        
        <div className="space-y-2">
          <Select 
            value={currentTenant?.id || ""} 
            onValueChange={(id) => {
              const tenant = tenants.find(t => t.id === id);
              if (tenant) setCurrentTenant(tenant);
            }}
          >
            <SelectTrigger className="w-full" data-testid="select-tenant">
              <SelectValue placeholder="Select tenant" />
            </SelectTrigger>
            <SelectContent>
              {tenants.map((tenant) => (
                <SelectItem key={tenant.id} value={tenant.id} data-testid={`tenant-option-${tenant.slug}`}>
                  {tenant.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {locations.length > 0 && (
            <Select 
              value={currentLocation?.id || ""} 
              onValueChange={(id) => {
                const loc = locations.find(l => l.id === id);
                if (loc) setCurrentLocation(loc);
              }}
            >
              <SelectTrigger className="w-full" data-testid="select-location">
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id} data-testid={`location-option-${loc.id}`}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Catalog</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {catalogItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Commerce</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {commerceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>CRM</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {crmItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Classes</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {classItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-").replace("/", "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Governance</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {governanceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s/g, "-")}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">v0.1</Badge>
          <span className="text-xs text-muted-foreground">Prototype</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
