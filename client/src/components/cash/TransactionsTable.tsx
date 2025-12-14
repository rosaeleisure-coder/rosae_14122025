import { useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../ui/collapsible';
import { formatCurrency, type CashTransaction } from '../../hooks/useCash';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';

interface TransactionsTableProps {
  transactions: CashTransaction[];
  isAdmin: boolean;
}

export default function TransactionsTable({
  transactions,
  isAdmin,
}: TransactionsTableProps) {
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  if (transactions.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            No transactions for this date
          </p>
        </CardContent>
      </Card>
    );
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'collected':
        return 'default';
      case 'refund':
        return 'destructive';
      case 'adjustment':
        return 'secondary';
      case 'float':
        return 'outline';
      case 'manual':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]"></TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => (
                <Collapsible
                  key={txn.id}
                  open={expandedRow === txn.id}
                  onOpenChange={() =>
                    setExpandedRow(expandedRow === txn.id ? null : txn.id)
                  }
                  asChild
                >
                  <>
                    <TableRow className="cursor-pointer">
                      <TableCell>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm" className="p-0">
                            {expandedRow === txn.id ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        </CollapsibleTrigger>
                      </TableCell>
                      <TableCell>
                        {format(new Date(txn.createdAt), 'HH:mm:ss')}
                      </TableCell>
                      <TableCell className="font-medium">
                        {txn.employeeId.substring(0, 8)}...
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={`font-mono font-semibold ${
                            txn.amountCents < 0
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}
                        >
                          {formatCurrency(txn.amountCents)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeColor(txn.transactionType)}>
                          {txn.transactionType}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {txn.paymentSource || '-'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {txn.reconciled ? (
                          <Badge variant="outline" className="text-green-600">
                            Reconciled
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-yellow-600">
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell colSpan={7} className="p-0">
                        <CollapsibleContent>
                          <div className="p-4 bg-muted/50 space-y-2">
                            {txn.note && (
                              <div>
                                <span className="text-sm font-medium">
                                  Note:
                                </span>{' '}
                                <span className="text-sm">{txn.note}</span>
                              </div>
                            )}
                            {txn.bookingId && (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">
                                  Booking:
                                </span>
                                <a
                                  href={`/bookings?id=${txn.bookingId}`}
                                  className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                                >
                                  {txn.bookingId.substring(0, 8)}...
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            )}
                            <div className="text-xs text-muted-foreground">
                              Transaction ID: {txn.id}
                            </div>
                            {txn.reconciledAt && (
                              <div className="text-xs text-muted-foreground">
                                Reconciled: {format(new Date(txn.reconciledAt), 'PPpp')}
                              </div>
                            )}
                          </div>
                        </CollapsibleContent>
                      </TableCell>
                    </TableRow>
                  </>
                </Collapsible>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
