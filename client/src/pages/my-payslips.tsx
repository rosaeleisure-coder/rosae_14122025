import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, Clock, IndianRupee } from "lucide-react";

export default function MyPayslips() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [month, setMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  });

  useEffect(()=>{
    if (!isLoading && !isAuthenticated) {
      toast({ title: 'Unauthorized', description: 'Please login again', variant: 'destructive' });
      setTimeout(()=> (window.location.href = '/api/login'), 600);
    }
  }, [isLoading, isAuthenticated]);

  const { data: payslips } = useQuery({ queryKey: ['/api/payroll/payslips', { month }], queryFn: async ()=>{
    const url = new URL('/api/payroll/payslips', window.location.origin);
    if (month) url.searchParams.set('month', month);
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) return [];
    return res.json();
  }, enabled: !!user });

  const submitOT = useMutation({
    mutationFn: async ({ month, hours, reason }: { month: string; hours: number; reason?: string }) => {
      const res = await fetch('/api/payroll/overtime', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ month, hours, reason }) });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => toast({ title: 'Submitted', description: 'Overtime request submitted' }),
    onError: (e: any) => toast({ title: 'Error', description: e.message, variant: 'destructive' })
  });

  return (
    <Layout>
      <div className="p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center"><FileText className="w-6 h-6 mr-2 text-rosae-red"/>My Payslips</h2>
            <p className="text-gray-400">View and download your monthly payslips</p>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-gray-400 text-sm">Month</label>
            <input type="month" value={month} onChange={(e)=>setMonth(e.target.value)} className="bg-rosae-dark-gray border border-gray-600 text-white rounded px-2 py-1" />
          </div>
        </div>

        {/* Payslips */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white">Payslip History</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(payslips||[]).length===0 && <div className="text-gray-400">No payslips found for selected month</div>}
              {(payslips||[]).map((p: any) => (
                <div key={p.id} className="flex items-center justify-between bg-gray-800 rounded p-3">
                  <div>
                    <div className="text-white text-sm">{p.month} • v{p.version}</div>
                    <div className="text-gray-400 text-xs">Net Pay: ₹{Number(p.netPay||0).toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <a href={`/api/payroll/payslips/${p.id}/download`} className="inline-flex items-center bg-rosae-red hover:bg-rosae-dark-red text-white rounded px-3 py-2"><FileText className="w-4 h-4 mr-2"/>Download</a>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Overtime request */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white flex items-center"><Clock className="w-4 h-4 mr-2"/>Submit Overtime</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={(e)=>{ e.preventDefault(); const fd = new FormData(e.currentTarget as HTMLFormElement); const hm = Number(fd.get('hours')||0); if (hm<=0) { toast({ title:'Invalid hours', description: 'Enter positive hours', variant:'destructive' }); return; } submitOT.mutate({ month: String(fd.get('month')||month), hours: hm, reason: String(fd.get('reason')||'') }); (e.currentTarget as HTMLFormElement).reset(); }} className="grid md:grid-cols-4 gap-4">
              <div>
                <Label className="text-gray-300">Month</Label>
                <Input name="month" type="month" defaultValue={month} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Hours</Label>
                <Input name="hours" type="number" step="0.5" min="0" placeholder="e.g., 3.5" className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div className="md:col-span-2">
                <Label className="text-gray-300">Reason</Label>
                <Input name="reason" placeholder="Optional" className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div className="md:col-span-4 flex justify-end">
                <Button type="submit" disabled={submitOT.isPending}>Submit</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
