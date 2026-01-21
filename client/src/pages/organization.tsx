import { useQuery } from "@tanstack/react-query";
import { Building2, MapPin, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTenant } from "@/lib/tenant-context";
import type { BusinessEntity, Location, User } from "@shared/schema";

export default function OrganizationPage() {
  const { currentTenant, businessEntities, locations } = useTenant();

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "users"],
    enabled: !!currentTenant,
  });

  if (!currentTenant) {
    return <div className="p-6 text-muted-foreground">Please select a tenant.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Organization</h1>
        <p className="text-muted-foreground">Company → Business Entity → Location hierarchy (BR-0002)</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Company (Tenant)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-lg font-semibold">{currentTenant.name}</p>
              <p className="text-sm text-muted-foreground">Slug: {currentTenant.slug}</p>
              <p className="text-xs text-muted-foreground font-mono">ID: {currentTenant.id}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Business Entities
            </CardTitle>
            <CardDescription>Finance-safe boundaries for attribution</CardDescription>
          </CardHeader>
          <CardContent>
            {businessEntities.length === 0 ? (
              <p className="text-muted-foreground">No business entities.</p>
            ) : (
              <div className="space-y-4">
                {businessEntities.map((entity) => (
                  <div key={entity.id} className="p-4 bg-muted/50 rounded-lg" data-testid={`entity-${entity.id}`}>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{entity.name}</p>
                        {entity.legalName && <p className="text-sm text-muted-foreground">{entity.legalName}</p>}
                        {entity.taxId && <p className="text-xs text-muted-foreground">Tax ID: {entity.taxId}</p>}
                      </div>
                      <Badge variant="outline">Entity</Badge>
                    </div>
                    <div className="mt-3">
                      <p className="text-xs text-muted-foreground mb-2">Locations:</p>
                      <div className="flex flex-wrap gap-2">
                        {locations
                          .filter((l) => l.businessEntityId === entity.id)
                          .map((loc) => (
                            <Badge key={loc.id} variant="secondary" className="text-xs">
                              <MapPin className="w-3 h-3 mr-1" />
                              {loc.name}
                            </Badge>
                          ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Locations
          </CardTitle>
          <CardDescription>Operational locations with timezone anchors</CardDescription>
        </CardHeader>
        <CardContent>
          {locations.length === 0 ? (
            <p className="text-muted-foreground">No locations.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => (
                <div key={loc.id} className="p-4 border rounded-lg" data-testid={`location-${loc.id}`}>
                  <div className="flex items-start justify-between mb-2">
                    <p className="font-medium">{loc.name}</p>
                    <Badge variant={loc.isActive ? "default" : "secondary"}>
                      {loc.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{loc.address || "No address"}</p>
                  <p className="text-xs text-muted-foreground mt-2">Timezone: {loc.timezone}</p>
                  <p className="text-xs text-muted-foreground font-mono mt-1">ID: {loc.id.slice(0, 8)}...</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Users & Roles
          </CardTitle>
          <CardDescription>RBAC with scoped permissions (BR-0007)</CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-muted-foreground">No users.</p>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg" data-testid={`user-${user.id}`}>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{user.role.replace("_", " ")}</Badge>
                    <Badge variant="secondary" className="text-xs">
                      {user.scopeType}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
