import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { useToast } from '@/hooks/use-toast';
import { useCreateAdjustment, type EmployeeCashSummary } from '../../hooks/useCash';

interface AdjustmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: EmployeeCashSummary[];
  date: string;
  onSuccess: () => void;
}

export default function AdjustmentModal({
  open,
  onOpenChange,
  employees,
  date,
  onSuccess,
}: AdjustmentModalProps) {
  const { toast } = useToast();
  const createAdjustment = useCreateAdjustment();

  const [formData, setFormData] = useState({
    employeeId: '',
    amount: '',
    reason: '',
    adminNote: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.employeeId) {
      toast({
        title: 'Employee required',
        description: 'Please select an employee',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) === 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid amount',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.reason.trim()) {
      toast({
        title: 'Reason required',
        description: 'Please provide a reason for this adjustment',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createAdjustment.mutateAsync({
        employeeId: formData.employeeId,
        date,
        amount: parseFloat(formData.amount),
        reason: formData.reason,
        adminNote: formData.adminNote || undefined,
      });

      toast({
        title: 'Adjustment created',
        description: 'Cash adjustment has been recorded',
      });

      onSuccess();
      onOpenChange(false);

      // Reset form
      setFormData({
        employeeId: '',
        amount: '',
        reason: '',
        adminNote: '',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create adjustment',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Cash Adjustment</DialogTitle>
          <DialogDescription>
            Add an adjustment to correct cash records. This requires admin approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="employeeId">
              Employee <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.employeeId}
              onValueChange={(value) =>
                setFormData({ ...formData, employeeId: value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((emp) => (
                  <SelectItem key={emp.employeeId} value={emp.employeeId}>
                    {emp.employeeId.substring(0, 8)}...
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">
              Amount <span className="text-red-500">*</span>
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              required
            />
            <p className="text-xs text-muted-foreground">
              Use negative values for deductions, positive for additions
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="Explain why this adjustment is needed..."
              value={formData.reason}
              onChange={(e) =>
                setFormData({ ...formData, reason: e.target.value })
              }
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="adminNote">Admin Note</Label>
            <Textarea
              id="adminNote"
              placeholder="Internal admin notes (optional)..."
              value={formData.adminNote}
              onChange={(e) =>
                setFormData({ ...formData, adminNote: e.target.value })
              }
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createAdjustment.isPending}
            >
              {createAdjustment.isPending
                ? 'Creating...'
                : 'Create Adjustment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
