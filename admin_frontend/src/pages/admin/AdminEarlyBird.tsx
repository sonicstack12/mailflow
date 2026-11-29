import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { CheckCircle, XCircle, Loader2, Sparkles, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";

interface EarlyBirdRequest {
  id: string;
  full_name: string;
  email: string;
  rating: number | null;
  comments: string | null;
  source: "pricing" | "dashboard-timer";
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface EarlyBirdStats {
  limit: number;
  approved: number;
  pending: number;
  remaining: number;
  monthly_price: number;
  open: boolean;
}

const AdminEarlyBird = () => {
  const [requests, setRequests] = useState<EarlyBirdRequest[]>([]);
  const [stats, setStats] = useState<EarlyBirdStats | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const data = await apiFetch<{ requests: EarlyBirdRequest[]; stats: EarlyBirdStats }>(
        `/api/admin/early-bird?status=${encodeURIComponent(statusFilter)}`
      );
      setRequests(data.requests || []);
      setStats(data.stats || null);
    } catch (error) {
      toast({
        title: "Failed to load",
        description: error instanceof Error ? error.message : "Could not load early bird requests.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const review = async (id: string, status: "approved" | "rejected") => {
    setActingId(id);
    try {
      await apiFetch<{ ok: true }>(`/api/admin/early-bird/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      toast({
        title: status === "approved" ? "Approved" : "Rejected",
        description:
          status === "approved"
            ? "If this email has an account, premium was activated for 1 month."
            : "Request marked as rejected.",
      });
      await fetchRequests();
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActingId(null);
    }
  };

  const filtered = requests.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return r.email.toLowerCase().includes(q) || r.full_name.toLowerCase().includes(q);
  });

  const statusBadge = (status: EarlyBirdRequest["status"]) => {
    if (status === "approved") return <Badge className="bg-green-100 text-green-800 border-0">Approved</Badge>;
    if (status === "rejected") return <Badge className="bg-red-100 text-red-800 border-0">Rejected</Badge>;
    return <Badge className="bg-yellow-100 text-yellow-800 border-0">Pending</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-navy-900">Early Bird Requests</h1>
          <p className="text-slate-600 mt-1">
            Approve or reject ₹{stats?.monthly_price ?? 99}/month early bird premium requests (max{" "}
            {stats?.limit ?? 150}).
          </p>
        </div>
        <Button variant="outline" onClick={fetchRequests} className="rounded-xl">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="border-0 shadow-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Approved</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-navy-900">{stats?.approved ?? "—"}</CardContent>
        </Card>
        <Card className="border-0 shadow-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-navy-900">{stats?.pending ?? "—"}</CardContent>
        </Card>
        <Card className="border-0 shadow-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Remaining spots</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-navy-900">{stats?.remaining ?? "—"}</CardContent>
        </Card>
        <Card className="border-0 shadow-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Offer</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2 text-navy-900 font-semibold">
            <Sparkles className="w-4 h-4 text-yellow-600" />
            {stats?.open ? "Open" : "Full"}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-card rounded-2xl">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <CardTitle className="text-navy-900">Requests</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Input
                placeholder="Search name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-xl sm:w-64"
              />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="rounded-xl sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-slate-500 py-10">No requests found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Comments</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.full_name}</TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>{row.rating ? `${row.rating}/5` : "—"}</TableCell>
                    <TableCell className="max-w-[220px]">
                      <span className="line-clamp-2 text-sm text-slate-600">{row.comments || "—"}</span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {row.source === "dashboard-timer" ? "In-app" : "Pricing"}
                    </TableCell>
                    <TableCell>{statusBadge(row.status)}</TableCell>
                    <TableCell>{new Date(row.created_at).toLocaleString()}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {row.status === "pending" ? (
                        <>
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700"
                            disabled={actingId === row.id || stats?.open === false}
                            onClick={() => review(row.id, "approved")}
                          >
                            {actingId === row.id ? (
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
                            disabled={actingId === row.id}
                            onClick={() => review(row.id, "rejected")}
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
    </div>
  );
};

export default AdminEarlyBird;
