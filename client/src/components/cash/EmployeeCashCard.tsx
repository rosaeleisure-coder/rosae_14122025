import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { formatCurrency, type EmployeeSummary } from '../../hooks/useCash';
import { HandCoins, AlertCircle } from 'lucide-react';

interface EmployeeCashCardProps {
  summary: EmployeeSummary;
  onHandinClick: (employeeId: string) => void;
  isCurrentUser: boolean;
}

export default function EmployeeCashCard({
  summary,
  onHandinClick,
  isCurrentUser,
}: EmployeeCashCardProps) {
  const { employee } = summary;
  const initials = `${employee.firstName?.[0] || ''}${employee.lastName?.[0] || ''}`.toUpperCase();
  const hasUnreconciled = summary.unreconciledCents !== 0;

  return (
    <Card className={isCurrentUser ? 'border-primary' : ''}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={employee.profileImageUrl} alt={`${employee.firstName} ${employee.lastName}`} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-base">
              {employee.firstName} {employee.lastName}
              {isCurrentUser && (
                <Badge variant="outline" className="ml-2">
                  You
                </Badge>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground">{employee.email}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Total Cash</span>
            <span className="font-mono font-semibold">
              {formatCurrency(summary.totalCents)}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Reconciled</span>
            <span className="font-mono text-sm text-green-600">
              {formatCurrency(summary.reconciledCents)}
            </span>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Unreconciled</span>
            <span className={`font-mono font-semibold ${
              hasUnreconciled ? 'text-yellow-600' : 'text-muted-foreground'
            }`}>
              {formatCurrency(summary.unreconciledCents)}
            </span>
          </div>
        </div>

        {hasUnreconciled && (
          <div className="pt-2 border-t">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <AlertCircle className="h-3 w-3" />
              <span>{summary.unreconciledCount} unreconciled transactions</span>
            </div>
            <Button
              size="sm"
              className="w-full"
              onClick={() => onHandinClick(summary.employeeId)}
            >
              <HandCoins className="h-4 w-4 mr-2" />
              Hand In Cash
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
