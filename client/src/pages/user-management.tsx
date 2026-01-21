import { useQuery, useMutation } from "@tanstack/react-query";
import { useTenant } from "@/lib/tenant-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, UserPlus, Shield, Mail, Search, Loader2, Download, XCircle, Check, Clock, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { User, StaffInvitation, RoleAssignment, Location } from "@shared/schema";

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

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  deactivated: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

const invitationStatusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  accepted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  expired: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
  revoked: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const roles = ["company_admin", "location_manager", "finance_admin", "front_desk", "instructor", "auditor", "security_admin", "member"];
const scopeTypes = ["company", "business_entity", "location", "department"];

export default function UserManagementPage() {
  const { currentTenant } = useTenant();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("directory");
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deactivationReason, setDeactivationReason] = useState("");
  
  const [newInvitation, setNewInvitation] = useState({
    email: "",
    name: "",
    role: "front_desk",
    scopeType: "location",
    scopeId: "",
  });

  const [newRoleAssignment, setNewRoleAssignment] = useState({
    userId: "",
    role: "front_desk",
    scopeType: "location",
    scopeId: "",
    reason: "",
  });

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "users"],
    enabled: !!currentTenant?.id,
  });

  const { data: searchResults } = useQuery<User[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "users/search", searchQuery],
    enabled: !!currentTenant?.id && searchQuery.length > 0,
  });

  const { data: invitations, isLoading: invitationsLoading } = useQuery<StaffInvitation[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "staff-invitations"],
    enabled: !!currentTenant?.id,
  });

  const { data: roleAssignments, isLoading: rolesLoading } = useQuery<RoleAssignment[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "role-assignments"],
    enabled: !!currentTenant?.id,
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/tenants", currentTenant?.id, "locations"],
    enabled: !!currentTenant?.id,
  });

  const createInvitationMutation = useMutation({
    mutationFn: async (data: typeof newInvitation) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/staff-invitations`, {
        ...data,
        invitedBy: adminUser?.id || users?.[0]?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "staff-invitations"] });
      toast({ title: "Invitation sent", description: "Staff invitation has been created" });
      setInviteDialogOpen(false);
      setNewInvitation({ email: "", name: "", role: "front_desk", scopeType: "location", scopeId: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create invitation", variant: "destructive" });
    },
  });

  const revokeInvitationMutation = useMutation({
    mutationFn: async (invitationId: string) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/staff-invitations/${invitationId}/revoke`, {
        revokedBy: adminUser?.id || users?.[0]?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "staff-invitations"] });
      toast({ title: "Invitation revoked", description: "Staff invitation has been revoked" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to revoke invitation", variant: "destructive" });
    },
  });

  const createRoleAssignmentMutation = useMutation({
    mutationFn: async (data: typeof newRoleAssignment) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/tenants/${currentTenant?.id}/role-assignments`, {
        ...data,
        grantedBy: adminUser?.id || users?.[0]?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "role-assignments"] });
      toast({ title: "Role assigned", description: "Role has been granted to user" });
      setRoleDialogOpen(false);
      setNewRoleAssignment({ userId: "", role: "front_desk", scopeType: "location", scopeId: "", reason: "" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to assign role", variant: "destructive" });
    },
  });

  const revokeRoleMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/role-assignments/${assignmentId}/revoke`, {
        revokedBy: adminUser?.id || users?.[0]?.id,
        reason: "Role revoked by admin",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "role-assignments"] });
      toast({ title: "Role revoked", description: "Role has been revoked from user" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to revoke role", variant: "destructive" });
    },
  });

  const deactivateUserMutation = useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      const adminUser = users?.find(u => u.role === "company_admin");
      return apiRequest("POST", `/api/users/${userId}/deactivate`, {
        deactivatedBy: adminUser?.id || users?.[0]?.id,
        reason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tenants", currentTenant?.id, "users"] });
      toast({ title: "User deactivated", description: "User access has been revoked" });
      setDeactivateDialogOpen(false);
      setSelectedUser(null);
      setDeactivationReason("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to deactivate user", variant: "destructive" });
    },
  });

  const exportAccessReviewMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/tenants/${currentTenant?.id}/access-review-export`);
      return response.json();
    },
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `access-review-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Export complete", description: "Access review report has been downloaded" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to generate export", variant: "destructive" });
    },
  });

  const displayedUsers = searchQuery.length > 0 ? searchResults : users;

  if (!currentTenant) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Please select a tenant to manage users
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" />
            User Management
          </h1>
          <p className="text-muted-foreground">
            Manage staff directory, invitations, and role assignments
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => exportAccessReviewMutation.mutate()}
          disabled={exportAccessReviewMutation.isPending}
          data-testid="button-export-access-review"
        >
          {exportAccessReviewMutation.isPending ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Export Access Review
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="directory" data-testid="tab-directory">
            <Users className="h-4 w-4 mr-2" />
            Directory
          </TabsTrigger>
          <TabsTrigger value="invitations" data-testid="tab-invitations">
            <Mail className="h-4 w-4 mr-2" />
            Invitations
          </TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">
            <Shield className="h-4 w-4 mr-2" />
            Role Assignments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle>Staff & Member Directory</CardTitle>
                  <CardDescription>Search and manage all users</CardDescription>
                </div>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email, role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-users"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Scope</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayedUsers?.map((user) => (
                      <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.phone || "-"}</TableCell>
                        <TableCell>
                          <Badge className={roleColors[user.role] || "bg-gray-100"}>
                            {user.role.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {user.scopeType}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[user.status] || "bg-gray-100"}>
                            {user.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.status === "active" && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setSelectedUser(user);
                                setDeactivateDialogOpen(true);
                              }}
                              data-testid={`button-deactivate-${user.id}`}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Deactivate
                            </Button>
                          )}
                          {user.status === "deactivated" && (
                            <span className="text-sm text-muted-foreground flex items-center gap-1">
                              <AlertTriangle className="h-4 w-4" />
                              {user.deactivationReason || "Deactivated"}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!displayedUsers || displayedUsers.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          {searchQuery ? "No users match your search" : "No users found"}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="invitations" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle>Staff Invitations</CardTitle>
                  <CardDescription>Invite-only staff onboarding with expiring invitations</CardDescription>
                </div>
                <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-invite-staff">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Invite Staff
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Invite Staff Member</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="invite-email">Email</Label>
                        <Input
                          id="invite-email"
                          type="email"
                          value={newInvitation.email}
                          onChange={(e) => setNewInvitation({ ...newInvitation, email: e.target.value })}
                          placeholder="staff@example.com"
                          data-testid="input-invite-email"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="invite-name">Name (optional)</Label>
                        <Input
                          id="invite-name"
                          value={newInvitation.name}
                          onChange={(e) => setNewInvitation({ ...newInvitation, name: e.target.value })}
                          placeholder="John Doe"
                          data-testid="input-invite-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="invite-role">Role</Label>
                        <Select
                          value={newInvitation.role}
                          onValueChange={(value) => setNewInvitation({ ...newInvitation, role: value })}
                        >
                          <SelectTrigger data-testid="select-invite-role">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role} value={role}>
                                {role.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="invite-scope-type">Scope Type</Label>
                        <Select
                          value={newInvitation.scopeType}
                          onValueChange={(value) => setNewInvitation({ ...newInvitation, scopeType: value })}
                        >
                          <SelectTrigger data-testid="select-invite-scope-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {scopeTypes.map((scope) => (
                              <SelectItem key={scope} value={scope}>
                                {scope.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {newInvitation.scopeType === "location" && locations && (
                        <div className="space-y-2">
                          <Label htmlFor="invite-location">Location</Label>
                          <Select
                            value={newInvitation.scopeId}
                            onValueChange={(value) => setNewInvitation({ ...newInvitation, scopeId: value })}
                          >
                            <SelectTrigger data-testid="select-invite-location">
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                            <SelectContent>
                              {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.id}>
                                  {loc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <Button
                        className="w-full"
                        onClick={() => createInvitationMutation.mutate(newInvitation)}
                        disabled={!newInvitation.email || createInvitationMutation.isPending}
                        data-testid="button-send-invitation"
                      >
                        {createInvitationMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Mail className="h-4 w-4 mr-2" />
                        )}
                        Send Invitation
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {invitationsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Scope</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitations?.map((invitation) => (
                      <TableRow key={invitation.id} data-testid={`row-invitation-${invitation.id}`}>
                        <TableCell className="font-medium">{invitation.email}</TableCell>
                        <TableCell>{invitation.name || "-"}</TableCell>
                        <TableCell>
                          <Badge className={roleColors[invitation.role] || "bg-gray-100"}>
                            {invitation.role.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell>{invitation.scopeType}</TableCell>
                        <TableCell>
                          <Badge className={invitationStatusColors[invitation.status]}>
                            {invitation.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {new Date(invitation.expiresAt).toLocaleDateString()}
                          </span>
                        </TableCell>
                        <TableCell>
                          {invitation.status === "pending" && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => revokeInvitationMutation.mutate(invitation.id)}
                              disabled={revokeInvitationMutation.isPending}
                              data-testid={`button-revoke-invitation-${invitation.id}`}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Revoke
                            </Button>
                          )}
                          {invitation.status === "accepted" && (
                            <span className="text-sm text-green-600 flex items-center gap-1">
                              <Check className="h-4 w-4" />
                              Accepted
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!invitations || invitations.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          No invitations found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <CardTitle>Role Assignments</CardTitle>
                  <CardDescription>Manage scoped role assignments with audit trail</CardDescription>
                </div>
                <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-assign-role">
                      <Shield className="h-4 w-4 mr-2" />
                      Assign Role
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Assign Role to User</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="role-user">User</Label>
                        <Select
                          value={newRoleAssignment.userId}
                          onValueChange={(value) => setNewRoleAssignment({ ...newRoleAssignment, userId: value })}
                        >
                          <SelectTrigger data-testid="select-role-user">
                            <SelectValue placeholder="Select user" />
                          </SelectTrigger>
                          <SelectContent>
                            {users?.filter(u => u.status === "active").map((user) => (
                              <SelectItem key={user.id} value={user.id}>
                                {user.name} ({user.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="role-type">Role</Label>
                        <Select
                          value={newRoleAssignment.role}
                          onValueChange={(value) => setNewRoleAssignment({ ...newRoleAssignment, role: value })}
                        >
                          <SelectTrigger data-testid="select-role-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {roles.map((role) => (
                              <SelectItem key={role} value={role}>
                                {role.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="role-scope-type">Scope Type</Label>
                        <Select
                          value={newRoleAssignment.scopeType}
                          onValueChange={(value) => setNewRoleAssignment({ ...newRoleAssignment, scopeType: value })}
                        >
                          <SelectTrigger data-testid="select-role-scope-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {scopeTypes.map((scope) => (
                              <SelectItem key={scope} value={scope}>
                                {scope.replace("_", " ")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {newRoleAssignment.scopeType === "location" && locations && (
                        <div className="space-y-2">
                          <Label htmlFor="role-location">Location</Label>
                          <Select
                            value={newRoleAssignment.scopeId}
                            onValueChange={(value) => setNewRoleAssignment({ ...newRoleAssignment, scopeId: value })}
                          >
                            <SelectTrigger data-testid="select-role-location">
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                            <SelectContent>
                              {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.id}>
                                  {loc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="role-reason">Reason</Label>
                        <Input
                          id="role-reason"
                          value={newRoleAssignment.reason}
                          onChange={(e) => setNewRoleAssignment({ ...newRoleAssignment, reason: e.target.value })}
                          placeholder="Reason for role assignment"
                          data-testid="input-role-reason"
                        />
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => createRoleAssignmentMutation.mutate(newRoleAssignment)}
                        disabled={!newRoleAssignment.userId || createRoleAssignmentMutation.isPending}
                        data-testid="button-submit-role-assignment"
                      >
                        {createRoleAssignmentMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Shield className="h-4 w-4 mr-2" />
                        )}
                        Assign Role
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {rolesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Scope Type</TableHead>
                      <TableHead>Granted By</TableHead>
                      <TableHead>Granted At</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roleAssignments?.map((assignment) => {
                      const user = users?.find(u => u.id === assignment.userId);
                      const grantedByUser = users?.find(u => u.id === assignment.grantedBy);
                      return (
                        <TableRow key={assignment.id} data-testid={`row-role-assignment-${assignment.id}`}>
                          <TableCell className="font-medium">
                            {user?.name || assignment.userId}
                          </TableCell>
                          <TableCell>
                            <Badge className={roleColors[assignment.role] || "bg-gray-100"}>
                              {assignment.role.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>{assignment.scopeType}</TableCell>
                          <TableCell>{grantedByUser?.name || assignment.grantedBy}</TableCell>
                          <TableCell>
                            {new Date(assignment.grantedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {assignment.expiresAt
                              ? new Date(assignment.expiresAt).toLocaleDateString()
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {assignment.isActive && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => revokeRoleMutation.mutate(assignment.id)}
                                disabled={revokeRoleMutation.isPending}
                                data-testid={`button-revoke-role-${assignment.id}`}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Revoke
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {(!roleAssignments || roleAssignments.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          No role assignments found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-muted-foreground">
              Are you sure you want to deactivate <strong>{selectedUser?.name}</strong>?
              This will immediately revoke their access while preserving audit history.
            </p>
            <div className="space-y-2">
              <Label htmlFor="deactivation-reason">Reason</Label>
              <Input
                id="deactivation-reason"
                value={deactivationReason}
                onChange={(e) => setDeactivationReason(e.target.value)}
                placeholder="Reason for deactivation"
                data-testid="input-deactivation-reason"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setDeactivateDialogOpen(false);
                  setSelectedUser(null);
                  setDeactivationReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => {
                  if (selectedUser) {
                    deactivateUserMutation.mutate({
                      userId: selectedUser.id,
                      reason: deactivationReason,
                    });
                  }
                }}
                disabled={deactivateUserMutation.isPending}
                data-testid="button-confirm-deactivate"
              >
                {deactivateUserMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                Deactivate
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
