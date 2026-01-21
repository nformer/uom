import { useQuery, useMutation } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Plus, Loader2, Check, X, Lock, Key, Users } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Permission, RolePermission, User } from "@shared/schema";

const roleColors: Record<string, string> = {
  company_admin: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  location_manager: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  finance_admin: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  front_desk: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  instructor: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  auditor: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  security_admin: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  member: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
};

const roleLabels: Record<string, string> = {
  company_admin: "Company Admin",
  location_manager: "Location Manager",
  finance_admin: "Finance Admin",
  front_desk: "Front Desk",
  instructor: "Instructor",
  auditor: "Auditor",
  security_admin: "Security Admin",
  member: "Member",
};

const permissionCategories = [
  "offerings",
  "commerce",
  "members",
  "classes",
  "users",
  "settings",
  "reports",
  "audit",
];

const roles = ["company_admin", "location_manager", "finance_admin", "front_desk", "instructor", "auditor", "security_admin", "member"];

export default function RolesPermissionsPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("matrix");
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  
  const [newPermission, setNewPermission] = useState({
    code: "",
    name: "",
    description: "",
    category: "offerings",
  });

  const { data: permissions, isLoading: permissionsLoading } = useQuery<Permission[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "permissions"],
    enabled: !!currentTenant?.id,
  });

  const { data: rolePermissions, isLoading: rolePermissionsLoading } = useQuery<RolePermission[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "role-permissions"],
    enabled: !!currentTenant?.id,
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "users"],
    enabled: !!currentTenant?.id,
  });

  const createPermissionMutation = useMutation({
    mutationFn: async (data: typeof newPermission) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/permissions`, {
        ...data,
        createdBy: adminUser?.id || users?.[0]?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "permissions"] });
      toast({ title: "Permission created", description: "New permission has been added" });
      setPermissionDialogOpen(false);
      setNewPermission({ code: "", name: "", description: "", category: "offerings" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create permission", variant: "destructive" });
    },
  });

  const grantPermissionMutation = useMutation({
    mutationFn: async ({ role, permissionId }: { role: string; permissionId: string }) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/role-permissions`, {
        role,
        permissionId,
        grantedBy: adminUser?.id || users?.[0]?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "role-permissions"] });
      toast({ title: "Permission granted", description: "Permission has been assigned to role" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to grant permission", variant: "destructive" });
    },
  });

  const revokePermissionMutation = useMutation({
    mutationFn: async (rolePermissionId: string) => {
      return apiRequest("DELETE", `/api/role-permissions/${rolePermissionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "role-permissions"] });
      toast({ title: "Permission revoked", description: "Permission has been removed from role" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to revoke permission", variant: "destructive" });
    },
  });

  const hasPermission = (role: string, permissionId: string) => {
    return rolePermissions?.some(rp => rp.role === role && rp.permissionId === permissionId && rp.isActive);
  };

  const getRolePermissionId = (role: string, permissionId: string) => {
    return rolePermissions?.find(rp => rp.role === role && rp.permissionId === permissionId && rp.isActive)?.id;
  };

  const togglePermission = (role: string, permissionId: string) => {
    const existing = getRolePermissionId(role, permissionId);
    if (existing) {
      revokePermissionMutation.mutate(existing);
    } else {
      grantPermissionMutation.mutate({ role, permissionId });
    }
  };

  const groupedPermissions = permissions?.reduce((acc, perm) => {
    if (!acc[perm.category]) acc[perm.category] = [];
    acc[perm.category].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>) || {};

  const isLoading = permissionsLoading || rolePermissionsLoading;

  if (!currentTenant) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Please select a tenant</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Roles & Permissions</h1>
          <p className="text-muted-foreground">Configure what each role can do in the system</p>
        </div>
        <Dialog open={permissionDialogOpen} onOpenChange={setPermissionDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-permission">
              <Plus className="h-4 w-4 mr-2" />
              Add Permission
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Permission</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="code">Permission Code</Label>
                <Input
                  id="code"
                  placeholder="offerings:create"
                  value={newPermission.code}
                  onChange={(e) => setNewPermission({ ...newPermission, code: e.target.value })}
                  data-testid="input-permission-code"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                <Input
                  id="name"
                  placeholder="Create Offerings"
                  value={newPermission.name}
                  onChange={(e) => setNewPermission({ ...newPermission, name: e.target.value })}
                  data-testid="input-permission-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  placeholder="Allows creating new offerings"
                  value={newPermission.description}
                  onChange={(e) => setNewPermission({ ...newPermission, description: e.target.value })}
                  data-testid="input-permission-description"
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={newPermission.category} onValueChange={(v) => setNewPermission({ ...newPermission, category: v })}>
                  <SelectTrigger data-testid="select-permission-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {permissionCategories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => createPermissionMutation.mutate(newPermission)}
                disabled={!newPermission.code || !newPermission.name || createPermissionMutation.isPending}
                data-testid="button-create-permission"
              >
                {createPermissionMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Create Permission
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList data-testid="tabs-permissions">
          <TabsTrigger value="matrix" data-testid="tab-matrix">
            <Shield className="h-4 w-4 mr-2" />
            Permission Matrix
          </TabsTrigger>
          <TabsTrigger value="by-role" data-testid="tab-by-role">
            <Users className="h-4 w-4 mr-2" />
            By Role
          </TabsTrigger>
          <TabsTrigger value="permissions" data-testid="tab-permissions">
            <Key className="h-4 w-4 mr-2" />
            All Permissions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="matrix" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Permission Matrix</CardTitle>
              <CardDescription>Click cells to grant or revoke permissions for each role</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : !permissions?.length ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Key className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No permissions defined yet</p>
                  <p className="text-sm">Add permissions to configure role access</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="sticky left-0 bg-background z-10 min-w-[200px]">Permission</TableHead>
                        {roles.map(role => (
                          <TableHead key={role} className="text-center min-w-[100px]">
                            <Badge className={roleColors[role]}>{roleLabels[role]}</Badge>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Object.entries(groupedPermissions).map(([category, perms]) => (
                        <>
                          <TableRow key={`cat-${category}`} className="bg-muted/50">
                            <TableCell colSpan={roles.length + 1} className="font-semibold">
                              {category.charAt(0).toUpperCase() + category.slice(1)}
                            </TableCell>
                          </TableRow>
                          {perms.map(perm => (
                            <TableRow key={perm.id}>
                              <TableCell className="sticky left-0 bg-background z-10">
                                <div>
                                  <div className="font-medium">{perm.name}</div>
                                  <div className="text-xs text-muted-foreground">{perm.code}</div>
                                </div>
                              </TableCell>
                              {roles.map(role => (
                                <TableCell key={role} className="text-center">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => togglePermission(role, perm.id)}
                                    disabled={grantPermissionMutation.isPending || revokePermissionMutation.isPending}
                                    className={hasPermission(role, perm.id) ? "text-green-600 hover:text-green-700" : "text-muted-foreground hover:text-foreground"}
                                    data-testid={`toggle-${role}-${perm.code}`}
                                  >
                                    {hasPermission(role, perm.id) ? (
                                      <Check className="h-5 w-5" />
                                    ) : (
                                      <X className="h-5 w-5" />
                                    )}
                                  </Button>
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="by-role" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map(role => {
              const rolePerms = rolePermissions?.filter(rp => rp.role === role && rp.isActive) || [];
              const permCount = rolePerms.length;
              return (
                <Card key={role} className="hover-elevate cursor-pointer" onClick={() => setSelectedRole(role)}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge className={roleColors[role]}>{roleLabels[role]}</Badge>
                      <Badge variant="secondary">{permCount} permissions</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {permCount === 0 ? (
                      <p className="text-sm text-muted-foreground">No permissions assigned</p>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {rolePerms.slice(0, 5).map(rp => {
                          const perm = permissions?.find(p => p.id === rp.permissionId);
                          return perm ? (
                            <Badge key={rp.id} variant="outline" className="text-xs">
                              {perm.code}
                            </Badge>
                          ) : null;
                        })}
                        {permCount > 5 && (
                          <Badge variant="outline" className="text-xs">+{permCount - 5} more</Badge>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {selectedRole && (
            <Dialog open={!!selectedRole} onOpenChange={() => setSelectedRole(null)}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Badge className={roleColors[selectedRole]}>{roleLabels[selectedRole]}</Badge>
                    Permissions
                  </DialogTitle>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                  {Object.entries(groupedPermissions).map(([category, perms]) => (
                    <div key={category} className="mb-4">
                      <h4 className="font-semibold mb-2">{category.charAt(0).toUpperCase() + category.slice(1)}</h4>
                      <div className="space-y-2">
                        {perms.map(perm => (
                          <div key={perm.id} className="flex items-center justify-between p-2 rounded border">
                            <div>
                              <div className="font-medium">{perm.name}</div>
                              <div className="text-xs text-muted-foreground">{perm.description}</div>
                            </div>
                            <Checkbox
                              checked={hasPermission(selectedRole, perm.id)}
                              onCheckedChange={() => togglePermission(selectedRole, perm.id)}
                              data-testid={`checkbox-${selectedRole}-${perm.code}`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </TabsContent>

        <TabsContent value="permissions" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>All Permissions</CardTitle>
              <CardDescription>Manage available permissions in the system</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : !permissions?.length ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Key className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No permissions defined yet</p>
                  <Button className="mt-4" onClick={() => setPermissionDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Permission
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Assigned To</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {permissions.map(perm => {
                      const assignedRoles = rolePermissions?.filter(rp => rp.permissionId === perm.id && rp.isActive).map(rp => rp.role) || [];
                      return (
                        <TableRow key={perm.id}>
                          <TableCell className="font-mono text-sm">{perm.code}</TableCell>
                          <TableCell>{perm.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{perm.category}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{perm.description || "-"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {assignedRoles.length === 0 ? (
                                <span className="text-muted-foreground text-sm">None</span>
                              ) : (
                                assignedRoles.map(role => (
                                  <Badge key={role} className={`${roleColors[role]} text-xs`}>
                                    {roleLabels[role]}
                                  </Badge>
                                ))
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
