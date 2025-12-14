import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// removed Generate dialog components
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { IndianRupee, FileText, Settings, Users, Plus, RefreshCcw, Check, X } from "lucide-react";

export default function PayrollAdmin() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [month, setMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  });

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      toast({ title: 'Unauthorized', description: 'Admin access required. Redirecting...', variant: 'destructive' });
      setTimeout(() => (window.location.href = '/'), 800);
    }
  }, [isLoading, isAuthenticated, user]);

  // Selected user for profile/payslip history
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  const { data: settings } = useQuery({ queryKey: ['/api/payroll/settings', { employeeId: selectedUserId }], queryFn: async ()=>{
    if (!selectedUserId) return null;
    const url = new URL('/api/payroll/settings', window.location.origin);
    url.searchParams.set('employeeId', selectedUserId);
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) return null;
    return res.json();
  }, enabled: user?.role==='admin' && !!selectedUserId });
  const { data: employees } = useQuery({ queryKey: ['/api/payroll/employees'], enabled: user?.role==='admin' });
  const { data: usersList } = useQuery({ queryKey: ['/api/admin/users'], enabled: user?.role==='admin' });
  const { data: pendingOT } = useQuery({ queryKey: ['/api/payroll/overtime', { status: 'pending' }], queryFn: async () => {
    const res = await fetch('/api/payroll/overtime?status=pending', { credentials: 'include' });
    if (!res.ok) return [];
    return res.json();
  }, enabled: user?.role==='admin' });

// Monthly inputs (commission + OT allowance)
  const { data: monthlyAdj } = useQuery({ queryKey: ['/api/payroll/monthly-adjustments', { employeeId: selectedUserId, month }], queryFn: async ()=>{
    if (!selectedUserId) return null;
    const url = new URL('/api/payroll/monthly-adjustments', window.location.origin);
    url.searchParams.set('employeeId', selectedUserId);
    url.searchParams.set('month', month);
    const res = await fetch(url.toString(), { credentials: 'include' });
    if (!res.ok) return null;
    return res.json();
  }, enabled: user?.role==='admin' && !!selectedUserId });
  const [commissionInput, setCommissionInput] = useState<string>("");
  const [otAllowanceInput, setOtAllowanceInput] = useState<string>("");
  const [leavesInput, setLeavesInput] = useState<string>("");
  const [lopInput, setLopInput] = useState<string>("");
  const [basicOverrideInput, setBasicOverrideInput] = useState<string>("");
  useEffect(()=>{
    setOtAllowanceInput(String(monthlyAdj?.overtimeAllowance ?? ''));
    setLeavesInput(String(monthlyAdj?.leavesDays ?? ''));
    setLopInput(String(monthlyAdj?.lopDays ?? ''));
    setBasicOverrideInput(String(monthlyAdj?.basicAmount ?? ''));
    setCommissionInput(String(monthlyAdj?.commissionAmount ?? ''));
  }, [monthlyAdj?.overtimeAllowance, monthlyAdj?.leavesDays, monthlyAdj?.lopDays, monthlyAdj?.basicAmount, monthlyAdj?.commissionAmount]);

  // Admin payslip history for selected employee + month
  const { data: payslipHistory } = useQuery({
    queryKey: ['/api/payroll/payslips', { employeeId: selectedUserId, month }],
    queryFn: async () => {
      const url = new URL('/api/payroll/payslips', window.location.origin);
      if (selectedUserId) url.searchParams.set('employeeId', selectedUserId);
      if (month) url.searchParams.set('month', month);
      const res = await fetch(url.toString(), { credentials: 'include' });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: user?.role === 'admin' && !!selectedUserId,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (payload: any) => apiRequest('POST','/api/payroll/settings', payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['/api/payroll/settings'] }); toast({ title: 'Saved', description: 'Payroll settings updated' }); },
    onError: (e) => toast({ title: 'Error', description: 'Failed to save settings', variant: 'destructive' }),
  });

  const generateMutation = useMutation({
    mutationFn: async (payload: { employeeId?: string; month: string; leaves?: number; lopDays?: number }) => apiRequest('POST','/api/payroll/payslips/generate', payload),
    onSuccess: (res) => { toast({ title: 'Payslip(s) generated', description: 'You can download from history' }); queryClient.invalidateQueries({ queryKey: ['/api/payroll/payslips'] }); },
    onError: (e) => toast({ title: 'Error', description: 'Failed to generate', variant: 'destructive' }),
  });

  const approveOt = useMutation({
    mutationFn: async (id: string) => apiRequest('PATCH', `/api/payroll/overtime/${id}/approve`, {}),
    onSuccess: () => { toast({ title: 'OT Approved' }); queryClient.invalidateQueries({ queryKey: ['/api/payroll/overtime'] }); },
  });
  const rejectOt = useMutation({
    mutationFn: async (id: string) => apiRequest('PATCH', `/api/payroll/overtime/${id}/reject`, {}),
    onSuccess: () => { toast({ title: 'OT Rejected' }); queryClient.invalidateQueries({ queryKey: ['/api/payroll/overtime'] }); },
  });


  // Payroll profile editor state
  const selectedProfile = useMemo(() => (employees || []).find((p: any) => p.userId === selectedUserId), [employees, selectedUserId]);
  const [profileForm, setProfileForm] = useState<any>({
    designation: '',
    roleTitle: '',
    doj: '',
    ctcAnnual: '',
    pan: '',
    uan: '',
    pfNumber: '',
    bankAccountName: '',
    bankAccountNumber: '',
    ifsc: '',
    bankName: '',
    branch: '',
  });
  useEffect(() => {
    if (!selectedUserId) return;
    const p = selectedProfile;
    if (p) {
      setProfileForm({
        designation: p.designation || '',
        roleTitle: p.roleTitle || '',
        doj: p.doj || '',
        ctcAnnual: String(p.ctcAnnual ?? ''),
        pan: p.pan || '',
        uan: p.uan || '',
        pfNumber: p.pfNumber || '',
        bankAccountName: p.bankAccountName || '',
        bankAccountNumber: p.bankAccountNumber || '',
        ifsc: p.ifsc || '',
        bankName: p.bankName || '',
        branch: p.branch || '',
      });
    } else {
      setProfileForm({ designation: '', roleTitle: '', doj: '', ctcAnnual: '', pan: '', uan: '', pfNumber: '', bankAccountName: '', bankAccountNumber: '', ifsc: '', bankName: '', branch: '' });
    }
  }, [selectedUserId, selectedProfile]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!selectedUserId) throw new Error('Select a user');
      const payload = { userId: selectedUserId, ...profileForm, ctcAnnual: Number(profileForm.ctcAnnual || 0) };
      return apiRequest('POST', '/api/payroll/employees', payload);
    },
    onSuccess: () => {
      toast({ title: 'Profile saved', description: 'Employee payroll profile updated' });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/employees'] });
    },
    onError: (e: any) => toast({ title: 'Error', description: e.message || 'Failed to save profile', variant: 'destructive' }),
  });

  if (!isAuthenticated || user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-rosae-black grid place-items-center text-white">Access Denied</div>
    );
  }

  return (
    <Layout>
      <div className="p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center"><IndianRupee className="w-6 h-6 mr-2 text-rosae-red"/>Payroll</h2>
            <p className="text-gray-400">Generate payslips, manage commissions and overtime</p>
          </div>
          <div className="flex items-center space-x-3">
            <label className="text-gray-400 text-sm">Month</label>
            <input type="month" value={month} onChange={(e)=>setMonth(e.target.value)} className="bg-rosae-dark-gray border border-gray-600 text-white rounded px-2 py-1" />
            <Button onClick={()=>generateMutation.mutate({ month })} className="bg-rosae-red hover:bg-rosae-dark-red"><FileText className="w-4 h-4 mr-2"/>Bulk Generate</Button>
            <a href={`/api/payroll/payslips/zip?month=${month}`} className="inline-flex items-center px-3 py-2 rounded border border-gray-600 text-gray-200 hover:bg-gray-700">Download ZIP</a>
          </div>
        </div>

        {/* Settings (Per-Employee) */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white flex items-center"><Settings className="w-5 h-5 mr-2"/>Payroll Settings (Per-Employee)</CardTitle></CardHeader>
          <CardContent>
            {!selectedUserId && <div className="text-gray-400">Select a user above to edit payroll settings.</div>}
            {selectedUserId && (
            <form onSubmit={(e)=>{ e.preventDefault(); const fd = new FormData(e.currentTarget as HTMLFormElement); const payload: any = { employeeId: selectedUserId }; fd.forEach((v,k)=> payload[k] = Number(v) || String(v)); updateSettingsMutation.mutate(payload); }} className="grid md:grid-cols-3 gap-4">
              {[
                { key:'basicAmountMonthly', label:'Basic (₹ per month)' },
                { key:'hraPercent', label:'HRA %' },
                { key:'allowancePercent', label:'Allowance %' },
                { key:'ltaPercent', label:'LTA %' },
                { key:'pfPercent', label:'PF %' },
                { key:'professionalTaxAmount', label:'Professional Tax (₹)' },
                { key:'otRatePerHour', label:'OT Rate / Hour (₹)' },
                { key:'otRatePerHalfHour', label:'OT Rate / Half Hour (₹)' },
                { key:'roundingTo', label:'Rounding To (1/10/100)' },
              ].map((f)=> (
                <div key={f.key}>
                  <Label className="text-gray-300">{f.label}</Label>
                  <Input name={f.key} defaultValue={(settings?.[f.key] ?? '') as any} className="bg-gray-800 border-gray-600 text-white" />
                </div>
              ))}
              <div>
                <Label className="text-gray-300">Rounding Mode</Label>
                <Select name="roundingMode" defaultValue={settings?.roundingMode || 'nearest'}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    <SelectItem value="nearest">Nearest</SelectItem>
                    <SelectItem value="up">Up</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-3 flex justify-end"><Button type="submit" disabled={updateSettingsMutation.isPending}>Save Settings</Button></div>
            </form>
            )}
          </CardContent>
        </Card>

        {/* Payroll Profile Assignment */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white">Assign Payroll Profile to User</CardTitle></CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="md:col-span-3">
                <Label className="text-gray-300">Select User</Label>
                <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white"><SelectValue placeholder="Choose employee/admin"/></SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600 max-h-60 overflow-auto">
                    {(usersList||[]).map((u:any) => (
                      <SelectItem key={u.id} value={u.id}>{u.firstName || ''} {u.lastName || ''} • {u.email} ({u.role || 'employee'})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-gray-300">Designation</Label>
                <Input value={profileForm.designation} onChange={(e)=>setProfileForm((s:any)=>({...s, designation: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Role Title</Label>
                <Input value={profileForm.roleTitle} onChange={(e)=>setProfileForm((s:any)=>({...s, roleTitle: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Date of Joining</Label>
                <Input type="date" value={profileForm.doj} onChange={(e)=>setProfileForm((s:any)=>({...s, doj: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>

              <div>
                <Label className="text-gray-300">CTC Annual (₹)</Label>
                <Input type="number" value={profileForm.ctcAnnual} onChange={(e)=>setProfileForm((s:any)=>({...s, ctcAnnual: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">PAN</Label>
                <Input value={profileForm.pan} onChange={(e)=>setProfileForm((s:any)=>({...s, pan: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">UAN</Label>
                <Input value={profileForm.uan} onChange={(e)=>setProfileForm((s:any)=>({...s, uan: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">PF Number</Label>
                <Input value={profileForm.pfNumber} onChange={(e)=>setProfileForm((s:any)=>({...s, pfNumber: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>

              <div>
                <Label className="text-gray-300">Bank Account Name</Label>
                <Input value={profileForm.bankAccountName} onChange={(e)=>setProfileForm((s:any)=>({...s, bankAccountName: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Bank Account Number</Label>
                <Input value={profileForm.bankAccountNumber} onChange={(e)=>setProfileForm((s:any)=>({...s, bankAccountNumber: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">IFSC</Label>
                <Input value={profileForm.ifsc} onChange={(e)=>setProfileForm((s:any)=>({...s, ifsc: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Bank Name</Label>
                <Input value={profileForm.bankName} onChange={(e)=>setProfileForm((s:any)=>({...s, bankName: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>
              <div>
                <Label className="text-gray-300">Branch</Label>
                <Input value={profileForm.branch} onChange={(e)=>setProfileForm((s:any)=>({...s, branch: e.target.value}))} className="bg-gray-800 border-gray-600 text-white" />
              </div>

              <div className="md:col-span-3 flex justify-end">
                <Button onClick={()=>saveProfile.mutate()} disabled={!selectedUserId || saveProfile.isPending}>Save Profile</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Inputs for selected user and month */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white">Monthly Inputs ({month})</CardTitle></CardHeader>
          <CardContent>
            {!selectedUserId && <div className="text-gray-400">Select a user to set monthly values</div>}
            {selectedUserId && (
              <form onSubmit={async (e)=>{ e.preventDefault(); try {
                await apiRequest('POST', '/api/payroll/monthly-adjustments', { employeeId: selectedUserId, month, overtimeAllowance: Number(otAllowanceInput||0), leavesDays: Number(leavesInput||0), lopDays: Number(lopInput||0), basicAmount: Number(basicOverrideInput||0), commissionAmount: Number(commissionInput||0) });
                toast({ title: 'Saved', description: 'Monthly inputs saved' });
                queryClient.invalidateQueries({ queryKey: ['/api/payroll/monthly-adjustments'] });
                queryClient.invalidateQueries({ queryKey: ['/api/payroll/commissions'] });
              } catch (err: any) { toast({ title: 'Error', description: err.message || 'Failed', variant: 'destructive' }); } }} className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label className="text-gray-300">Commission (Manual)</Label>
                  <Input value={commissionInput} onChange={(e)=>setCommissionInput(e.target.value)} placeholder="e.g., 2500" className="bg-gray-800 border-gray-600 text-white" />
                </div>
                <div>
                  <Label className="text-gray-300">Over-Time Allowance</Label>
                  <Input value={otAllowanceInput} onChange={(e)=>setOtAllowanceInput(e.target.value)} placeholder="e.g., 1800" className="bg-gray-800 border-gray-600 text-white" />
                </div>
                <div>
                  <Label className="text-gray-300">Leaves (days)</Label>
                  <Input value={leavesInput} onChange={(e)=>setLeavesInput(e.target.value)} placeholder="e.g., 2" className="bg-gray-800 border-gray-600 text-white" />
                </div>
                <div>
                  <Label className="text-gray-300">LOP Days</Label>
                  <Input value={lopInput} onChange={(e)=>setLopInput(e.target.value)} placeholder="e.g., 1" className="bg-gray-800 border-gray-600 text-white" />
                </div>
                <div>
                  <Label className="text-gray-300">Basic Salary (override)</Label>
                  <Input value={basicOverrideInput} onChange={(e)=>setBasicOverrideInput(e.target.value)} placeholder="e.g., 1000" className="bg-gray-800 border-gray-600 text-white" />
                </div>
                <div className="md:col-span-3 flex justify-end"><Button type="submit">Save Monthly Inputs</Button></div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Employees (Profiles Created) */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white flex items-center"><Users className="w-5 h-5 mr-2"/>Employees</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead className="text-gray-300">
                  <tr><th className="text-left p-2">Employee</th><th className="p-2">CTC (Annual)</th><th className="p-2">Designation</th><th className="p-2">Bank</th><th className="p-2 text-right">Actions</th></tr>
                </thead>
                <tbody>
                  {(employees||[]).map((e:any)=> (
                    <tr key={e.id} className="border-t border-gray-700">
                      <td className="p-2 text-white">{e.userFirstName || ''} {e.userLastName || ''}<div className="text-gray-400 text-xs">{e.userEmail}</div></td>
                      <td className="p-2 text-gray-200">₹{Number(e.ctcAnnual||0).toLocaleString('en-IN')}</td>
                      <td className="p-2 text-gray-300">{e.designation || '-'}</td>
                      <td className="p-2 text-gray-300">{e.bankName || '-'}</td>
                      <td className="p-2 text-right">
<Button size="sm" variant="outline" className="mr-2" onClick={()=>{ setSelectedUserId(e.userId); generateMutation.mutate({ employeeId: e.userId, month }); }}><FileText className="w-4 h-4 mr-1"/>Generate</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Payslip History (per selected user and month) */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white">Payslip History</CardTitle></CardHeader>
          <CardContent>
            {!selectedUserId && (
              <div className="text-gray-400">Select a user above to view payslip history for {month}.</div>
            )}
            {selectedUserId && (
              <div className="space-y-2">
                {(!payslipHistory || payslipHistory.length === 0) && (
                  <div className="text-gray-400">No payslips found for this employee in {month}.</div>
                )}
                {(payslipHistory || []).map((p: any) => (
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
            )}
          </CardContent>
        </Card>


        {/* Overtime Approvals */}
        <Card className="bg-rosae-dark-gray border-gray-600">
          <CardHeader><CardTitle className="text-white">Overtime Requests</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(pendingOT||[]).length===0 && <div className="text-gray-400">No pending requests</div>}
              {(pendingOT||[]).map((o:any)=> (
                <div key={o.id} className="flex items-center justify-between bg-gray-800 rounded p-3">
                  <div>
                    <div className="text-white text-sm">{o.employeeId}</div>
                    <div className="text-gray-400 text-xs">{o.month} • {o.hours} hrs • {o.reason || ''}</div>
                  </div>
                  <div className="space-x-2">
                    <Button size="sm" onClick={()=>approveOt.mutate(o.id)} className="bg-green-600 hover:bg-green-700"><Check className="w-4 h-4"/></Button>
                    <Button size="sm" variant="destructive" onClick={()=>rejectOt.mutate(o.id)}><X className="w-4 h-4"/></Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
