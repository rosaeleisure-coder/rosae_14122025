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
import { useCreateFloat, type EmployeeCashSummary } from '../../hooks/useCash';

interface FloatModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: EmployeeCashSummary[];
  date: string;
  onSuccess: () => void;
}

export default function FloatModal({
  open,
  onOpenChange,
  employees,
  date,
  onSuccess,
}: FloatModalProps) {
  const { toast } = useToast();
  const createFloat = useCreateFloat();

  const [formData, setFormData] = useState({
    employeeId: '',
    amount: '',
    note: '',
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

    const amount = parseFloat(formData.amount);
    if (!formData.amount || amount <= 0) {
      toast({
        title: 'Invalid amount',
        description: 'Float amount must be positive',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.note.trim()) {
      toast({
        title: 'Note required',
        description: 'Please provide a note for this float',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createFloat.mutateAsync({
        employeeId: formData.employeeId,
        date,
        amount,
        note: formData.note,
      });

      toast({
        title: 'Float created',
        description: 'Petty cash float has been allocated',
      });

      onSuccess();
      onOpenChange(false);

      // Reset form
      setFormData({
        employeeId: '',
        amount: '',
        note: '',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create float',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Cash Float</DialogTitle>
          <DialogDescription>
            Allocate petty cash to an employee for operational expenses.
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
              min="0.01"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              required
            />
            <p className="text-xs text-muted-foreground">
              Float amounts must be positive
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">
              Note <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="note"
              placeholder="Describe the purpose of this float..."
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              rows={3}
              required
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
              disabled={createFloat.isPending}
            >
              {createFloat.isPending ? 'Creating...' : 'Create Float'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
