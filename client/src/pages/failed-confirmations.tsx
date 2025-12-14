import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  AlertTriangle, 
  RefreshCw, 
  Search, 
  Clock, 
  Phone,
  Calendar,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface FailedConfirmation {
  id: string;
  customerName: string;
  phoneNumber: string | null;
  theatreName: string;
  showDate: string | null;
  showStartTime: string | null;
  totalAmount: number;
  bookingDate: string;
  confirmationAttempts: number;
  confirmationLastAttempt: string | null;
  confirmationFailureReason: string | null;
  confirmationNextRetry: string | null;
  createdAt: string;
}

export default function FailedConfirmationsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch failed confirmations
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/failed-confirmations"],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const failedConfirmations: FailedConfirmation[] = data?.data || [];

  // Retry single confirmation
  const retryMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/failed-confirmations/${id}/retry`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to retry");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Confirmation sent successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/failed-confirmations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/failed-confirmations/count"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send confirmation",
        variant: "destructive",
      });
    },
  });

  // Retry all confirmations
  const retryAllMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/failed-confirmations/retry-all", {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to retry all");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Retry Complete",
        description: `${data.success} succeeded, ${data.failed} failed`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/failed-confirmations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/failed-confirmations/count"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to retry confirmations",
        variant: "destructive",
      });
    },
  });

  // Filter confirmations based on search
  const filteredConfirmations = failedConfirmations.filter((conf) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      conf.customerName.toLowerCase().includes(searchLower) ||
      conf.phoneNumber?.includes(searchTerm) ||
      conf.theatreName.toLowerCase().includes(searchLower)
    );
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMM dd, yyyy");
    } catch {
      return dateString;
    }
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "MMM dd, yyyy HH:mm");
    } catch {
      return dateString;
    }
  };

  const getAttemptBadgeColor = (attempts: number) => {
    if (attempts >= 5) return "destructive";
    if (attempts >= 3) return "default";
    return "secondary";
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <AlertTriangle className="h-8 w-8 text-destructive" />
            Failed Confirmations
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage and retry failed WhatsApp confirmation messages
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => retryAllMutation.mutate()}
            disabled={retryAllMutation.isPending || failedConfirmations.length === 0}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${retryAllMutation.isPending ? "animate-spin" : ""}`} />
            Retry All ({failedConfirmations.length})
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Failed</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{failedConfirmations.length}</div>
            <p className="text-xs text-muted-foreground">
              Confirmations that failed to send
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Attempts</CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {failedConfirmations.length > 0
                ? (
                    failedConfirmations.reduce((sum, c) => sum + c.confirmationAttempts, 0) /
                    failedConfirmations.length
                  ).toFixed(1)
                : "0"}
            </div>
            <p className="text-xs text-muted-foreground">
              Average retry attempts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Retry</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {failedConfirmations.filter(c => c.confirmationNextRetry).length}
            </div>
            <p className="text-xs text-muted-foreground">
              Scheduled for auto-retry
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Confirmations</CardTitle>
          <CardDescription>
            Filter by customer name, phone number, or theatre name
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Failed Confirmations ({filteredConfirmations.length})</CardTitle>
          <CardDescription>
            All booking confirmations that failed to send via WhatsApp
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading...
            </div>
          ) : filteredConfirmations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? "No confirmations match your search" : "No failed confirmations"}
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Theatre</TableHead>
                    <TableHead>Show Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Last Error</TableHead>
                    <TableHead>Next Retry</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredConfirmations.map((conf) => (
                    <TableRow key={conf.id}>
                      <TableCell className="font-medium">
                        {conf.customerName}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          {conf.phoneNumber || "N/A"}
                        </div>
                      </TableCell>
                      <TableCell>{conf.theatreName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          {formatDate(conf.showDate || conf.bookingDate)}
                        </div>
                      </TableCell>
                      <TableCell>₹{conf.totalAmount}</TableCell>
                      <TableCell>
                        <Badge variant={getAttemptBadgeColor(conf.confirmationAttempts)}>
                          {conf.confirmationAttempts} attempts
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <div className="text-xs text-muted-foreground truncate" title={conf.confirmationFailureReason || ""}>
                          {conf.confirmationFailureReason || "Unknown"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDateTime(conf.confirmationLastAttempt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {conf.confirmationNextRetry ? (
                          <div className="text-xs">
                            {formatDateTime(conf.confirmationNextRetry)}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not scheduled</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => retryMutation.mutate(conf.id)}
                          disabled={retryMutation.isPending}
                        >
                          <RefreshCw className={`h-3 w-3 mr-1 ${retryMutation.isPending ? "animate-spin" : ""}`} />
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
