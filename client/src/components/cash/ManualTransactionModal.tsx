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
import { useToast } from '@/hooks/use-toast';
import { useCreateManualTransaction } from '../../hooks/useCash';

interface ManualTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  date: string;
  onSuccess: () => void;
}

export default function ManualTransactionModal({
  open,
  onOpenChange,
  date,
  onSuccess,
}: ManualTransactionModalProps) {
  const { toast } = useToast();
  const createManualTransaction = useCreateManualTransaction();

  const [formData, setFormData] = useState({
    amount: '',
    note: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.amount || parseFloat(formData.amount) === 0) {
      toast({
        title: 'Invalid amount',
        description: 'Please enter a valid amount',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.note.trim()) {
      toast({
        title: 'Note required',
        description: 'Please provide a note for this transaction',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createManualTransaction.mutateAsync({
        date,
        amount: parseFloat(formData.amount),
        note: formData.note,
      });

      toast({
        title: 'Transaction added',
        description: 'Manual cash transaction has been recorded',
      });

      onSuccess();
      onOpenChange(false);

      // Reset form
      setFormData({
        amount: '',
        note: '',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add transaction',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Manual Transaction</DialogTitle>
          <DialogDescription>
            Record a cash transaction that was not automatically tracked.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              Enter negative values for refunds or deductions
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">
              Note <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="note"
              placeholder="Describe the reason for this transaction..."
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
              disabled={createManualTransaction.isPending}
            >
              {createManualTransaction.isPending
                ? 'Adding...'
                : 'Add Transaction'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
