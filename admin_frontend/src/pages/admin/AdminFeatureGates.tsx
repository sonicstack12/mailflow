import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RefreshCw,
  Shield,
  Unlock,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";

type FeatureMode = "hidden" | "open" | "locked";

interface AllowedUser {
  id: string;
  email: string;
  full_name: string | null;
}

interface FeatureGate {
  id: string;
  key: string;
  name: string;
  description: string;
  path: string;
  mode: FeatureMode;
  lock_message: string;
  unlock_via_premium: boolean;
  unlock_via_details: boolean;
  allowed_user_ids: string[];
  allowed_users: AllowedUser[];
  order: number;
}

interface AccessRequest {
  id: string;
  feature_key: string;
  user_id: string;
  full_name: string;
  email: string;
  comments: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface UserData {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string;
}

const modeBadge = (mode: FeatureMode) => {
  if (mode === "open") return <Badge className="bg-green-100 text-green-800 border-0">Visible & open</Badge>;
  if (mode === "locked") return <Badge className="bg-yellow-100 text-yellow-800 border-0">Visible & locked</Badge>;
  return <Badge className="bg-slate-200 text-slate-700 border-0">Hidden</Badge>;
};

const AdminFeatureGates = () => {
  const { toast } = useToast();
  const [features, setFeatures] = useState<FeatureGate[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [requestFilter, setRequestFilter] = useState("pending");
  const [addUserByKey, setAddUserByKey] = useState<Record<string, string>>({});
  const [actingRequestId, setActingRequestId] = useState<string | null>(null);

  const featureNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    features.forEach((f) => map.set(f.key, f.name));
    return map;
  }, [features]);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [gatesRes, usersRes, reqRes] = await Promise.all([
        apiFetch<{ features: FeatureGate[] }>("/api/admin/feature-gates"),
        apiFetch<{ users: UserData[] }>("/api/admin/users"),
        apiFetch<{ requests: AccessRequest[] }>(
          `/api/admin/feature-access-requests?status=${encodeURIComponent(requestFilter)}`
        ),
      ]);
      setFeatures(gatesRes.features || []);
      setUsers(usersRes.users || []);
      setRequests(reqRes.requests || []);
    } catch (error) {
      toast({
        title: "Failed to load",
        description: error instanceof Error ? error.message : "Could not load feature controls.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestFilter]);

  const updateFeature = async (key: string, patch: Partial<FeatureGate>) => {
    setSavingKey(key);
    try {
      const res = await apiFetch<{ ok: true; feature: FeatureGate }>(`/api/admin/feature-gates/${key}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setFeatures((prev) =>
        prev.map((f) => (f.key === key ? { ...f, ...res.feature, allowed_users: f.allowed_users } : f))
      );
      await loadAll();
      toast({ title: "Saved", description: `${key} updated.` });
    } catch (error) {
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingKey(null);
    }
  };

  const addUser = async (key: string) => {
    const userId = addUserByKey[key];
    if (!userId) return;
    setSavingKey(key);
    try {
      await apiFetch<{ ok: true }>(`/api/admin/feature-gates/${key}/users`, {
        method: "POST",
        body: JSON.stringify({ user_id: userId }),
      });
      setAddUserByKey((prev) => ({ ...prev, [key]: "" }));
      await loadAll();
      toast({ title: "User added", description: "Feature unlocked for that user." });
    } catch (error) {
      toast({
        title: "Could not add user",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingKey(null);
    }
  };

  const removeUser = async (key: string, userId: string) => {
    setSavingKey(key);
    try {
      await apiFetch<{ ok: true }>(`/api/admin/feature-gates/${key}/users/${userId}`, {
        method: "DELETE",
      });
      await loadAll();
      toast({ title: "User removed" });
    } catch (error) {
      toast({
        title: "Could not remove user",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingKey(null);
    }
  };

  const reviewRequest = async (id: string, status: "approved" | "rejected") => {
    setActingRequestId(id);
    try {
      await apiFetch<{ ok: true }>(`/api/admin/feature-access-requests/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast({
        title: status === "approved" ? "Approved" : "Rejected",
        description:
          status === "approved"
            ? "User was added to the feature allow-list."
            : "Request marked as rejected.",
      });
      await loadAll();
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActingRequestId(null);
    }
  };

  if (loading && features.length === 0) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-navy-900">Feature Access</h1>
          <p className="text-slate-600 mt-1">
            Control which dashboard features customers can see, which stay locked, and which users get
            special access.
          </p>
        </div>
        <Button variant="outline" onClick={() => void loadAll()} className="rounded-xl">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="features">
        <TabsList className="rounded-xl">
          <TabsTrigger value="features">Feature controls</TabsTrigger>
          <TabsTrigger value="requests">Access requests</TabsTrigger>
        </TabsList>

        <TabsContent value="features" className="space-y-4 mt-4">
          {features.map((feature) => (
            <Card key={feature.key} className="border-0 shadow-card rounded-2xl">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-navy-900 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-yellow-600" />
                      {feature.name}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {feature.description || feature.path} · <code className="text-xs">{feature.key}</code>
                    </CardDescription>
                  </div>
                  {modeBadge(feature.mode)}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Visibility mode</Label>
                    <Select
                      value={feature.mode}
                      onValueChange={(v) => void updateFeature(feature.key, { mode: v as FeatureMode })}
                      disabled={savingKey === feature.key}
                    >
                      <SelectTrigger className="rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">
                          <span className="inline-flex items-center gap-2">
                            <Unlock className="w-3.5 h-3.5" /> Show & available
                          </span>
                        </SelectItem>
                        <SelectItem value="locked">
                          <span className="inline-flex items-center gap-2">
                            <Lock className="w-3.5 h-3.5" /> Show but locked
                          </span>
                        </SelectItem>
                        <SelectItem value="hidden">
                          <span className="inline-flex items-center gap-2">
                            <EyeOff className="w-3.5 h-3.5" /> Hide from users
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Lock message</Label>
                    <Textarea
                      value={feature.lock_message}
                      onChange={(e) =>
                        setFeatures((prev) =>
                          prev.map((f) =>
                            f.key === feature.key ? { ...f, lock_message: e.target.value } : f
                          )
                        )
                      }
                      onBlur={() =>
                        void updateFeature(feature.key, { lock_message: feature.lock_message })
                      }
                      className="min-h-[72px] rounded-xl"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={feature.unlock_via_premium}
                      onCheckedChange={(v) => void updateFeature(feature.key, { unlock_via_premium: v })}
                      disabled={savingKey === feature.key}
                    />
                    Unlock with Premium
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={feature.unlock_via_details}
                      onCheckedChange={(v) => void updateFeature(feature.key, { unlock_via_details: v })}
                      disabled={savingKey === feature.key}
                    />
                    Unlock via access request form
                  </label>
                </div>

                <div className="rounded-xl bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                    <Eye className="w-4 h-4" />
                    Particular users with access
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Select
                      value={addUserByKey[feature.key] || ""}
                      onValueChange={(v) => setAddUserByKey((prev) => ({ ...prev, [feature.key]: v }))}
                    >
                      <SelectTrigger className="rounded-xl sm:max-w-md">
                        <SelectValue placeholder="Select a user to unlock" />
                      </SelectTrigger>
                      <SelectContent>
                        {users
                          .filter((u) => !feature.allowed_user_ids.includes(u.user_id || u.id))
                          .map((u) => (
                            <SelectItem key={u.user_id || u.id} value={u.user_id || u.id}>
                              {u.full_name || "User"} · {u.email}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="rounded-xl"
                      onClick={() => void addUser(feature.key)}
                      disabled={!addUserByKey[feature.key] || savingKey === feature.key}
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add user
                    </Button>
                  </div>
                  {feature.allowed_users?.length ? (
                    <div className="flex flex-wrap gap-2">
                      {feature.allowed_users.map((u) => (
                        <Badge key={u.id} variant="secondary" className="gap-2 py-1.5">
                          {u.full_name || u.email}
                          <button
                            type="button"
                            className="text-slate-500 hover:text-red-600"
                            onClick={() => void removeUser(feature.key, u.id)}
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No special users yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="requests" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Select value={requestFilter} onValueChange={setRequestFilter}>
              <SelectTrigger className="rounded-xl w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card className="border-0 shadow-card rounded-2xl">
            <CardContent className="pt-6">
              {requests.length === 0 ? (
                <p className="text-center text-slate-500 py-10">No access requests found.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Feature</TableHead>
                      <TableHead>Comments</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div className="font-medium">{row.full_name}</div>
                          <div className="text-xs text-slate-500">{row.email}</div>
                        </TableCell>
                        <TableCell>{featureNameByKey.get(row.feature_key) || row.feature_key}</TableCell>
                        <TableCell className="max-w-[220px]">
                          <span className="line-clamp-2 text-sm text-slate-600">{row.comments || "—"}</span>
                        </TableCell>
                        <TableCell>
                          {row.status === "approved" ? (
                            <Badge className="bg-green-100 text-green-800 border-0">Approved</Badge>
                          ) : row.status === "rejected" ? (
                            <Badge className="bg-red-100 text-red-800 border-0">Rejected</Badge>
                          ) : (
                            <Badge className="bg-yellow-100 text-yellow-800 border-0">Pending</Badge>
                          )}
                        </TableCell>
                        <TableCell>{new Date(row.created_at).toLocaleString()}</TableCell>
                        <TableCell className="text-right space-x-2">
                          {row.status === "pending" ? (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700"
                                disabled={actingRequestId === row.id}
                                onClick={() => void reviewRequest(row.id, "approved")}
                              >
                                {actingRequestId === row.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Approve
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={actingRequestId === row.id}
                                onClick={() => void reviewRequest(row.id, "rejected")}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {row.reviewed_at ? new Date(row.reviewed_at).toLocaleString() : "—"}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminFeatureGates;
