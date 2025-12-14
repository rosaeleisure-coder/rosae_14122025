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
import { Checkbox } from '../ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import {
  useCreateHandin,
  formatCurrency,
  toCents,
  type CashTransaction,
} from '../../hooks/useCash';

interface HandinModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactions: CashTransaction[];
  employeeId: string;
  date: string;
  onSuccess: () => void;
}

export default function HandinModal({
  open,
  onOpenChange,
  transactions,
  employeeId,
  date,
  onSuccess,
}: HandinModalProps) {
  const { toast } = useToast();
  const createHandin = useCreateHandin();

  const expectedTotal = transactions.reduce(
    (sum, txn) => sum + txn.amountCents,
    0
  );

  const [formData, setFormData] = useState({
    actualAmount: (expectedTotal / 100).toFixed(2),
    note: '',
    selectedTransactions: transactions.map((t) => t.id),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.selectedTransactions.length === 0) {
      toast({
        title: 'Error',
        description: 'Please select at least one transaction',
        variant: 'destructive',
      });
      return;
    }

    const actualAmountCents = toCents(parseFloat(formData.actualAmount));
    const selectedTxns = transactions.filter((t) =>
      formData.selectedTransactions.includes(t.id)
    );
    const selectedTotal = selectedTxns.reduce(
      (sum, txn) => sum + txn.amountCents,
      0
    );
    const varianceCents = actualAmountCents - selectedTotal;

    // Require note if there's a variance
    if (Math.abs(varianceCents) > 0 && !formData.note.trim()) {
      toast({
        title: 'Note required',
        description: 'Please provide a note explaining the variance',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createHandin.mutateAsync({
        employeeId,
        date,
        transactionIds: formData.selectedTransactions,
        actualAmountCents,
        note: formData.note || undefined,
      });

      toast({
        title: 'Hand-in submitted',
        description: 'Your cash hand-in has been submitted for approval',
      });

      onSuccess();
      onOpenChange(false);

      // Reset form
      setFormData({
        actualAmount: (expectedTotal / 100).toFixed(2),
        note: '',
        selectedTransactions: transactions.map((t) => t.id),
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit hand-in',
        variant: 'destructive',
      });
    }
  };

  const selectedTxns = transactions.filter((t) =>
    formData.selectedTransactions.includes(t.id)
  );
  const selectedTotal = selectedTxns.reduce(
    (sum, txn) => sum + txn.amountCents,
    0
  );
  const actualAmountCents = toCents(parseFloat(formData.actualAmount || '0'));
  const varianceCents = actualAmountCents - selectedTotal;

  const toggleTransaction = (txnId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedTransactions: prev.selectedTransactions.includes(txnId)
        ? prev.selectedTransactions.filter((id) => id !== txnId)
        : [...prev.selectedTransactions, txnId],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit Cash Hand-in</DialogTitle>
          <DialogDescription>
            Select transactions to include and confirm the actual amount handed
            in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Transactions List */}
          <div className="space-y-2">
            <Label>Select Transactions</Label>
            <div className="border rounded-md max-h-64 overflow-y-auto">
              {transactions.map((txn) => {
                const isSelected = formData.selectedTransactions.includes(
                  txn.id
                );
                return (
                  <div
                    key={txn.id}
                    className={`flex items-center justify-between p-3 border-b last:border-b-0 hover:bg-muted/50 cursor-pointer ${isSelected ? 'bg-primary/5' : ''
                      }`}
                    onClick={() => toggleTransaction(txn.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox checked={isSelected} />
                      <div>
                        <div className="text-sm font-medium">
                          {txn.transactionType}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {txn.paymentSource || 'N/A'}
                          {txn.note && ` • ${txn.note.substring(0, 30)}`}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-semibold">
                      {formatCurrency(txn.amountCents)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-muted/50 p-4 rounded-md space-y-2">
            <div className="flex justify-between text-sm">
              <span>Selected Transactions:</span>
              <span className="font-mono">{selectedTxns.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Expected Total:</span>
              <span className="font-mono font-semibold">
                {formatCurrency(selectedTotal)}
              </span>
            </div>
          </div>

          {/* Actual Amount */}
          <div className="space-y-2">
            <Label htmlFor="actualAmount">
              Actual Amount Handing In <span className="text-red-500">*</span>
            </Label>
            <Input
              id="actualAmount"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={formData.actualAmount}
              onChange={(e) =>
                setFormData({ ...formData, actualAmount: e.target.value })
              }
              required
            />
          </div>

          {/* Variance Warning */}
          {Math.abs(varianceCents) > 0 && (
            <div
              className={`p-3 rounded-md ${varianceCents > 0
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
                }`}
            >
              <div className="text-sm font-medium">
                {varianceCents > 0 ? 'Surplus' : 'Shortage'}:{' '}
                {formatCurrency(Math.abs(varianceCents))}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Please provide an explanation below
              </div>
            </div>
          )}

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note">
              Note {Math.abs(varianceCents) > 0 && <span className="text-red-500">*</span>}
            </Label>
            <Textarea
              id="note"
              placeholder="Add any notes or explain variance..."
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              rows={3}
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
            <Button type="submit" disabled={createHandin.isPending}>
              {createHandin.isPending ? 'Submitting...' : 'Submit Hand-in'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
