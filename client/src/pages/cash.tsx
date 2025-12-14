import { useState } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import {
  useCashData,
  useCashSSE,
  formatCurrency,
  exportCashData,
} from '../hooks/useCash';
import Layout from '@/components/layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Input } from '../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useToast } from '../hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import EmployeeCashCard from '../components/cash/EmployeeCashCard';
import TransactionsTable from '../components/cash/TransactionsTable';
import HandinModal from '../components/cash/HandinModal';
import ManualTransactionModal from '../components/cash/ManualTransactionModal';
import AdjustmentModal from '../components/cash/AdjustmentModal';
import FloatModal from '../components/cash/FloatModal';
import {
  Download,
  Plus,
  Loader2,
  Circle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';

export default function CashPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Calculate current month's first and last day
  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [startDate, setStartDate] = useState(
    format(firstDayOfMonth, 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(
    format(lastDayOfMonth, 'yyyy-MM-dd')
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [employeeFilter, setEmployeeFilter] = useState<string>('all');
  const [reconciledFilter, setReconciledFilter] = useState<string>('all');
  const [isExporting, setIsExporting] = useState(false);
  const [showHandinModal, setShowHandinModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false);
  const [showFloatModal, setShowFloatModal] = useState(false);
  const [selectedEmployeeForHandin, setSelectedEmployeeForHandin] = useState<string>('');

  const isAdmin = user?.role === 'admin' || user?.role === 'owner';

  // Build filters for API
  const filters: any = {};
  if (employeeFilter && employeeFilter !== 'all') filters.employeeId = employeeFilter;
  if (reconciledFilter !== 'all') {
    filters.reconciled = reconciledFilter === 'reconciled';
  }

  // Use date range API
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['cash-range', startDate, endDate, currentPage, filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate,
        endDate,
        page: currentPage.toString(),
        pageSize: pageSize.toString(),
      });

      if (filters.employeeId) params.append('employeeId', filters.employeeId);
      if (filters.reconciled !== undefined) params.append('reconciled', filters.reconciled.toString());

      const response = await fetch(`/api/cash/range?${params}`);
      if (!response.ok) throw new Error('Failed to fetch cash data');
      return response.json();
    },
  });

  const { isConnected } = useCashSSE(startDate);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportCashData(startDate, endDate, 'csv', employeeFilter === 'all' ? undefined : employeeFilter);
      toast({
        title: 'Export successful',
        description: 'Cash report has been downloaded',
      });
    } catch (error) {
      toast({
        title: 'Export failed',
        description: error instanceof Error ? error.message : 'Failed to export data',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleHandinClick = (employeeId: string) => {
    setSelectedEmployeeForHandin(employeeId);
    setShowHandinModal(true);
  };

  if (error) {
    return (
      <Layout>
        <div className="container mx-auto p-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 text-red-600">
                <AlertCircle className="h-5 w-5" />
                <p>Error loading cash data: {(error as Error).message}</p>
              </div>
              <Button onClick={() => refetch()} className="mt-4">
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Cash Management</h1>
            <p className="text-muted-foreground">
              Track, reconcile, and manage all cash transactions
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Badge variant="outline" className="gap-1">
                <Circle className="h-2 w-2 fill-green-500 text-green-500" />
                Live
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1">
                <Circle className="h-2 w-2 fill-gray-400 text-gray-400" />
                Offline
              </Badge>
            )}
          </div>
        </div>

        {/* Controls */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-end gap-4">
              {/* Start Date */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">Start Date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  max={endDate}
                />
              </div>

              {/* End Date */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">End Date</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  min={startDate}
                  max={format(new Date(), 'yyyy-MM-dd')}
                />
              </div>

              {/* Employee Filter */}
              {isAdmin && (
                <div className="flex-1 min-w-[200px]">
                  <label className="text-sm font-medium mb-2 block">Employee</label>
                  <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All employees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All employees</SelectItem>
                      {data?.summaries?.map((summary: any) => (
                        <SelectItem key={summary.employeeId} value={summary.employeeId}>
                          {summary.employee.firstName} {summary.employee.lastName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Reconciliation Filter */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">Status</label>
                <Select value={reconciledFilter} onValueChange={setReconciledFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All transactions</SelectItem>
                    <SelectItem value="reconciled">Reconciled</SelectItem>
                    <SelectItem value="unreconciled">Unreconciled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleExport}
                  disabled={isExporting || !data}
                >
                  {isExporting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Export
                </Button>

                {isAdmin && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setShowFloatModal(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Float
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowAdjustmentModal(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Adjustment
                    </Button>
                  </>
                )}

                <Button onClick={() => setShowManualModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Manual Transaction
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Main Content */}
        {data && !isLoading && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Cash</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(data.totals.totalCents)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {data.pagination.total} transactions
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Reconciled</CardTitle>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(data.totals.reconciledCents)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {Math.round((data.totals.reconciledCents / (data.totals.totalCents || 1)) * 100)}% complete
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Unreconciled</CardTitle>
                  <TrendingUp className="h-4 w-4 text-yellow-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">
                    {formatCurrency(data.totals.unreconciledCents)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Needs reconciliation
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Employee Cards & Transactions */}
            <Tabs defaultValue="employees" className="space-y-4">
              <TabsList>
                <TabsTrigger value="employees">
                  Employees ({data.summaries?.length || 0})
                </TabsTrigger>
                <TabsTrigger value="transactions">
                  Transactions ({data.pagination.total})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="employees" className="space-y-4">
                {(!data.summaries || data.summaries.length === 0) ? (
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-center text-muted-foreground">
                        No employee cash activity for this date range
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.summaries.map((summary: any) => (
                      <EmployeeCashCard
                        key={summary.employeeId}
                        summary={summary}
                        onHandinClick={handleHandinClick}
                        isCurrentUser={summary.employeeId === user?.id}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="transactions" className="space-y-4">
                {data.groupedByDate && Object.keys(data.groupedByDate).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(data.groupedByDate)
                      .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
                      .map(([date, group]: [string, any]) => (
                        <Card key={date}>
                          <CardHeader>
                            <CardTitle className="text-lg flex items-center justify-between">
                              <span>{format(new Date(date), 'MMMM d, yyyy')}</span>
                              <Badge variant="outline">
                                {formatCurrency(group.totalCents)}
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <TransactionsTable
                              transactions={group.transactions}
                              isAdmin={isAdmin}
                            />
                          </CardContent>
                        </Card>
                      ))}

                    {/* Pagination Controls */}
                    {data.pagination.totalPages > 1 && (
                      <div className="flex items-center justify-between mt-4">
                        <div className="text-sm text-muted-foreground">
                          Showing {((data.pagination.page - 1) * data.pagination.pageSize) + 1} to{' '}
                          {Math.min(data.pagination.page * data.pagination.pageSize, data.pagination.total)} of{' '}
                          {data.pagination.total} transactions
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                          >
                            Previous
                          </Button>
                          <div className="flex items-center gap-2">
                            <span className="text-sm">
                              Page {currentPage} of {data.pagination.totalPages}
                            </span>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(p => Math.min(data.pagination.totalPages, p + 1))}
                            disabled={currentPage === data.pagination.totalPages}
                          >
                            Next
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-center text-muted-foreground">
                        No transactions found for the selected date range
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}

        {/* Modals */}
        {selectedEmployeeForHandin && (
          <HandinModal
            open={showHandinModal}
            onOpenChange={setShowHandinModal}
            transactions={data?.transactions?.filter((t: any) => t.employeeId === selectedEmployeeForHandin && !t.reconciled) || []}
            employeeId={selectedEmployeeForHandin}
            date={startDate} // Using start date for context, though modal might need specific date handling
            onSuccess={() => {
              setSelectedEmployeeForHandin('');
              refetch();
            }}
          />
        )}

        <ManualTransactionModal
          open={showManualModal}
          onOpenChange={setShowManualModal}
          date={format(new Date(), 'yyyy-MM-dd')} // Default to today for new transactions
          onSuccess={() => {
            refetch();
          }}
        />

        {isAdmin && (
          <>
            <AdjustmentModal
              open={showAdjustmentModal}
              onOpenChange={setShowAdjustmentModal}
              employees={data?.summaries || []}
              date={format(new Date(), 'yyyy-MM-dd')}
              onSuccess={() => {
                refetch();
              }}
            />

            <FloatModal
              open={showFloatModal}
              onOpenChange={setShowFloatModal}
              employees={data?.summaries || []}
              date={format(new Date(), 'yyyy-MM-dd')}
              onSuccess={() => {
                refetch();
              }}
            />
          </>
        )}
      </div>
    </Layout>
  );
}
