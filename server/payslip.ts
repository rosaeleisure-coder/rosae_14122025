import fs from "fs";
import path from "path";
import os from "os";
import puppeteer from "puppeteer";
import { storage } from "./storage";
import { renderPayslipHTML } from "./templates/payslipTemplate";
import { amountToINRWords } from "./utils/amountToWords";

export type GeneratePayslipOptions = {
  employeeId: string;
  month: string; // YYYY-MM
  createdBy?: string | null;
  retryPdf?: number; // times to retry PDF generation
  skipPdf?: boolean; // if true, do not generate/save PDF on create; use dynamic download instead
  leaves?: number; // optional leaves for the month
  lopDays?: number; // optional loss-of-pay days for the month
};

function monthDateRange(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  const toISO = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().split("T")[0];
  return { start: toISO(start), end: toISO(end) };
}

function roundBy(value: number, mode: 'nearest'|'up'|'down', to: number) {
  if (to <= 1) return Math.round(value);
  const f = value / to;
  if (mode === 'nearest') return Math.round(f) * to;
  if (mode === 'up') return Math.ceil(f) * to;
  return Math.floor(f) * to;
}

export async function generatePayslipForEmployeeMonth(opts: GeneratePayslipOptions) {
  function findChromeCandidates(): string[] {
    const list: string[] = [];
    const envs = [process.env.PUPPETEER_EXECUTABLE_PATH, process.env.CHROME_PATH].filter(Boolean) as string[];
    list.push(...envs);
    const home = os.homedir();
    const isWin = process.platform === 'win32';
    if (isWin) {
      list.push('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
      list.push(path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'Application', 'chrome.exe'));
      // Puppeteer cache locations
      const base = process.env.PUPPETEER_CACHE_DIR || path.join(home, '.cache', 'puppeteer', 'chrome');
      try {
        if (fs.existsSync(base)) {
          for (const dir of fs.readdirSync(base)) {
            const exe = path.join(base, dir, 'chrome-win64', 'chrome.exe');
            if (fs.existsSync(exe)) list.push(exe);
          }
        }
      } catch {}
    } else {
      // Linux/macOS common paths
      list.push('/usr/bin/google-chrome');
      list.push('/usr/bin/google-chrome-stable');
      list.push('/usr/bin/chromium');
      list.push('/usr/bin/chromium-browser');
      list.push('/snap/bin/chromium');
      // Puppeteer cache
      const base = process.env.PUPPETEER_CACHE_DIR || path.join(home, '.cache', 'puppeteer', 'chrome');
      try {
        if (fs.existsSync(base)) {
          for (const dir of fs.readdirSync(base)) {
            const exe = path.join(base, dir, 'chrome-linux', 'chrome');
            if (fs.existsSync(exe)) list.push(exe);
          }
        }
      } catch {}
    }
    // De-dupe
    return Array.from(new Set(list.filter(Boolean)));
  }

  async function maybeEmailPayslip(outPath: string, toEmail: string | null | undefined, displayMonth: string) {
    try {
      const enabled = String(process.env.PAYSLIPS_EMAIL_ENABLED || '').toLowerCase() === 'true';
      const apiKey = process.env.SENDGRID_API_KEY;
      const from = process.env.SEND_FROM || process.env.SENDGRID_FROM || 'no-reply@rosae.local';
      if (!enabled || !apiKey || !toEmail) return;
      const { default: sg } = await import('@sendgrid/mail');
      sg.setApiKey(apiKey);
      const fileData = await fs.promises.readFile(outPath);
      const b64 = fileData.toString('base64');
      await sg.send({
        to: toEmail,
        from,
        subject: `ROSAE Payslip ${displayMonth}`,
        text: `Dear Employee,\n\nYour payslip for ${displayMonth} is attached.\n\nRegards,\nROSAE`,
        attachments: [{ content: b64, filename: `payslip-${displayMonth}.pdf`, type: 'application/pdf', disposition: 'attachment' }],
      } as any);
    } catch (e) {
      console.warn('Failed to email payslip:', e);
    }
  }
  const { employeeId, month } = opts;

  // Locking: naive in-memory lock per process
  (global as any).__payslipLocks ||= new Set<string>();
  const key = `${employeeId}:${month}`;
  if ((global as any).__payslipLocks.has(key)) {
    throw Object.assign(new Error("Generation already in progress"), { status: 409 });
  }
  (global as any).__payslipLocks.add(key);
  try {
    const profile = await storage.getEmployeeProfileByUserId(employeeId);
    if (!profile) throw Object.assign(new Error("Employee profile not found"), { status: 404 });

    const settings = await storage.getEffectivePayrollSettings(employeeId);
    const basicAmountMonthly = Math.max(0, Number((settings as any)?.basicAmountMonthly || 0));
    const basicPercent = Math.max(0, Number(settings?.basicPercent ?? 40));
    const hraPercent = Math.max(0, Number(settings?.hraPercent ?? 20));
    const allowancePercent = Math.max(0, Number(settings?.allowancePercent ?? 35));
    const ltaPercent = Math.max(0, Number(settings?.ltaPercent ?? 5));
    const pfPercent = Math.max(0, Number(settings?.pfPercent ?? 12));
    const professionalTaxAmount = Math.max(0, Number(settings?.professionalTaxAmount ?? 200));
    const roundingMode = (settings?.roundingMode as any) || 'nearest';
    const roundingTo = Number(settings?.roundingTo ?? 1);

    const monthly = Math.max(0, Number(profile.ctcAnnual || 0) / 12);
    // Allow monthly override of Basic amount
    const adj = await storage.getMonthlyAdjustment(employeeId, month);
    const overrideBasic = Number((adj as any)?.basicAmount || 0);
    const basic = overrideBasic > 0 ? overrideBasic : (basicAmountMonthly > 0 ? basicAmountMonthly : (monthly * basicPercent / 100));
    try { console.log('[payslip] basic calc', { employeeId, month, overrideBasic, basicAmountMonthly, monthly, basicPercent, basic, settings }); } catch {}
    const hra = monthly * hraPercent / 100;
    const allowance = monthly * allowancePercent / 100;
    const lta = monthly * ltaPercent / 100;

    // Commissions
    const manualCommissions = await storage.listCommissions(employeeId, month);
    const manualTotal = (manualCommissions || []).filter((c: any) => c.type === 'manual').reduce((s: number, c: any) => s + Number(c.amount || 0), 0);
    const threshold = await storage.calculateThresholdCommissionForMonth(employeeId, month);
    const thresholdTotal = Number(threshold.amount || 0);
    // Prefer monthly override for Commission if set
    const effectiveManualCommission = Number(adj?.commissionAmount ?? manualTotal);

    // Approved overtime for the month (or manual monthly adjustment override)
    const ots = await storage.listOvertimeRequests({ employeeId, month, status: 'approved' });
    const computedOt = (ots || []).reduce((s: number, r: any) => s + Number(r.amount || 0), 0);
    const otTotal = Number(adj?.overtimeAllowance ?? computedOt);
    try { console.log('[payslip] monthly adj', { employeeId, month, adj }); } catch {}

    // Earnings
    const earnings = [
      { label: 'Basic', amount: basic },
      { label: 'HRA', amount: hra },
      { label: 'Special Allowance', amount: allowance },
      { label: 'LTA', amount: lta },
      { label: 'Commission (Manual)', amount: effectiveManualCommission },
      { label: 'Commission (Threshold)', amount: thresholdTotal },
      { label: 'Overtime', amount: otTotal },
    ];
    const gross = earnings.reduce((s, e) => s + (e.amount || 0), 0);

    // Deductions
    const pf = Math.max(0, basic * pfPercent / 100);
    const deductions = [
      { label: 'PF', amount: pf },
      { label: 'Professional Tax', amount: professionalTaxAmount },
    ];
    const totalDeductions = deductions.reduce((s, d) => s + (d.amount || 0), 0);

    // Net and rounding
    const rawNet = gross - totalDeductions;
    const roundedNet = roundBy(rawNet, roundingMode as any, Math.max(1, roundingTo));
    const roundingAdjustment = Math.round((roundedNet - rawNet) * 100) / 100;

    const netInWords = amountToINRWords(roundedNet);

    // Payable days meta
    const [yy, mm] = month.split('-').map(Number);
    const daysInMonth = new Date(yy, mm, 0).getDate();
    const baseWorkingDays = Math.max(0, daysInMonth - 4);
    // Prefer monthly adjustments if present
    const adj2 = await storage.getMonthlyAdjustment(employeeId, month);
    const leavesDays = Math.max(0, Number((adj2 as any)?.leavesDays ?? opts.leaves ?? 0));
    const lopDays = Math.max(0, Number((adj2 as any)?.lopDays ?? opts.lopDays ?? 0));
    const payableDays = Math.max(0, baseWorkingDays - leavesDays - lopDays);

    // Determine payslip version
    const existing = await storage.listPayslips({ employeeId, month });
    const version = (existing?.length || 0) + 1;

    // Create payslip record first
    const payslip = await storage.createPayslipRecord({
      employeeId,
      month,
      version,
      grossEarnings: Math.round(gross),
      totalDeductions: Math.round(totalDeductions),
      netPay: Math.round(roundedNet),
      netPayWords: netInWords,
      roundingAdjustment,
      createdBy: opts.createdBy || null,
    });

    // Save items
    for (const e of earnings) await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'earning', label: e.label, amount: e.amount });
    for (const d of deductions) await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'deduction', label: d.label, amount: d.amount });

    // Save payroll meta as items for dynamic rendering
    await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'meta', label: 'month_days', amount: daysInMonth });
    await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'meta', label: 'base_working_days', amount: baseWorkingDays });
    await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'meta', label: 'leaves_days', amount: leavesDays });
    await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'meta', label: 'lop_days', amount: lopDays });
    await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'meta', label: 'payable_days', amount: payableDays });

    // Commissions & OT breakdown items
    for (const c of (manualCommissions || [])) {
      if (String(c.type) === 'manual')
        await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'commission', label: c.description || 'Manual', amount: c.amount, meta: JSON.stringify({ date: c.date }) });
    }
    if (thresholdTotal > 0) {
      await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'commission', label: 'Threshold Commission', amount: thresholdTotal, meta: JSON.stringify({ ruleId: threshold.ruleId, totalShows: threshold.totalShows, totalRevenue: threshold.totalRevenue }) });
    }
    for (const o of (ots || [])) {
      await storage.addPayslipItem({ payslipId: (payslip as any).id, category: 'overtime', label: o.reason || 'Approved OT', amount: o.amount, meta: JSON.stringify({ hours: o.approvedHours, date: o.approvedAt }) });
    }

    // Resolve logo path
    const logoPathCandidates = [
      path.resolve(process.cwd(), 'client', 'public', 'rosae-logo.jpg'),
      path.resolve(process.cwd(), 'deployment_package', 'public', 'rosae-logo.jpg'),
    ];
    const logoPath = logoPathCandidates.find(p => fs.existsSync(p));

    // Monthly net trend for charts (last 6 months: naive placeholder using same net)
    const monthlyNet = Array.from({ length: 6 }).map((_, i) => {
      const [yy, mm] = month.split('-').map(Number);
      const d = new Date(yy, mm - 1 - (5 - i), 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      return { month: ym, net: ym === month ? roundedNet : Math.max(0, Math.round(roundedNet * 0.95)) };
    });

    const employeeUser = await storage.getUser(employeeId);
    const html = renderPayslipHTML({
      month,
      version,
      companyName: 'ROSAE',
      companyInfoHtml: '<div class="muted">Theatre and Leisure</div>',
      logoPath: logoPath || undefined,
      basicOverride: overrideBasic > 0 ? overrideBasic : undefined,
      employee: {
        name: `${employeeUser?.firstName || ''} ${employeeUser?.lastName || ''}`.trim() || (employeeUser?.email || 'Employee'),
        id: (profile as any).pfNumber || employeeUser?.email || employeeId,
        designation: (profile as any).designation || null,
        role: (profile as any).roleTitle || null,
        doj: (profile as any).doj || null,
        bank: { name: (profile as any).bankName || null, account: (profile as any).bankAccountNumber || null, ifsc: (profile as any).ifsc || null },
        pan: (profile as any).pan || null,
        uan: (profile as any).uan || null,
        pf: (profile as any).pfNumber || null,
      },
      earnings,
      deductions,
      commissions: [{ date: `${month}-01`, description: 'Manual Commission', amount: effectiveManualCommission }],
      overtime: [{ date: `${month}-01`, hours: 0, amount: otTotal }],
      totals: { gross, totalDeductions, net: roundedNet, netInWords, roundingAdjustment },
      charts: { monthlyNet },
      generatedAt: new Date().toISOString(),
      payrollMeta: { payableDays, lopDays, leaves: leavesDays },
    });

    // Ensure output dir
    const outDir = path.resolve(process.cwd(), 'uploads', 'payslips', employeeId);
    await fs.promises.mkdir(outDir, { recursive: true });
    const outPath = path.resolve(outDir, `${month}-v${version}.pdf`);

    // Generate PDF using Puppeteer with retry (unless skipped)
    let outFilePath: string | null = null;
    if (!opts.skipPdf) {
      const attempts = Math.max(1, opts.retryPdf ?? 2);
      let lastErr: any = null;
      const configuredPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_PATH || '';
      for (let i = 0; i < attempts; i++) {
        try {
          const browser = await puppeteer.launch({
            args: ['--no-sandbox', '--disable-setuid-sandbox'],
            headless: 'new',
            executablePath: configuredPath || undefined,
          });
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: 'networkidle0' });
          await page.pdf({ path: outPath, format: 'A4', printBackground: true, margin: { top: '20mm', right: '12mm', bottom: '20mm', left: '12mm' } });
          await browser.close();
          lastErr = null;
          outFilePath = outPath;
          break;
        } catch (e: any) {
          lastErr = e;
          // Attempt fallback with Chrome candidates
          try {
            const candidates = findChromeCandidates();
            const found = candidates.find(p => fs.existsSync(p));
            if (found) {
              const browser = await puppeteer.launch({
                args: ['--no-sandbox', '--disable-setuid-sandbox'],
                headless: 'new',
                executablePath: found,
              });
              const page = await browser.newPage();
              await page.setContent(html, { waitUntil: 'networkidle0' });
              await page.pdf({ path: outPath, format: 'A4', printBackground: true, margin: { top: '20mm', right: '12mm', bottom: '20mm', left: '12mm' } });
              await browser.close();
              lastErr = null;
              outFilePath = outPath;
              break;
            }
          } catch {}
          if (i === attempts - 1) {
            const candidates = findChromeCandidates();
            console.log('Available Chrome candidates:', candidates);
            const hint = `Could not generate PDF. Ensure a browser is installed. Either\n- set PUPPETEER_EXECUTABLE_PATH or CHROME_PATH to your chrome.exe\n- or run: npx puppeteer browsers install chrome@stable\n(Current candidates: ${candidates.join(', ') || 'none'})`;
            const err = new Error(hint) as any;
            err.status = 500;
            console.error('Puppeteer PDF error:', e);
            throw err;
          }
          await new Promise(r => setTimeout(r, 500));
        }
      }

      // Persist file path for download API (optional)
      if (outFilePath) {
        try { await storage.setPayslipFilePath((payslip as any).id, outFilePath); } catch {}
      }
    }

    // Notify
    await storage.createNotification({ userId: employeeId, title: 'Payslip Generated', body: `${month} payslip is ready to download`, type: 'payslip' });

    // Optionally email the payslip if file was generated and email enabled
    if (outFilePath) {
      await maybeEmailPayslip(outFilePath, employeeUser?.email, month);
    }

    return { ...payslip, filePath: outFilePath };
  } finally {
    (global as any).__payslipLocks.delete(key);
  }
}

export async function ensurePayslipFile(payslipId: string) {
  const row = await storage.getPayslipById(payslipId);
  if (!row) return null;
  const p = row as any;
  if (p.filePath && fs.existsSync(p.filePath)) return p.filePath as string;
  return null;
}

// Generate a PDF buffer on-the-fly from a saved payslip snapshot (payslip + items)
export async function generatePayslipPdfBuffer(payslipId: string): Promise<{ filename: string; buffer: Buffer }> {
  const p = await storage.getPayslipById(payslipId);
  if (!p) throw Object.assign(new Error('Payslip not found'), { status: 404 });
  const items = await storage.listPayslipItems(payslipId);
  const empId = (p as any).employeeId as string;
  const month = (p as any).month as string;
  const adj = await storage.getMonthlyAdjustment(empId, month);
  const version = Number((p as any).version || 1);
  const net = Number((p as any).netPay || 0);
  const netWords = String((p as any).netPayWords || amountToINRWords(net));
  const gross = Number((p as any).grossEarnings || 0);
  const totalDeductions = Number((p as any).totalDeductions || 0);

  const earnings = (items as any[]).filter(i => i.category === 'earning').map(i => ({ label: i.label, amount: Number(i.amount || 0) }));
  const deductions = (items as any[]).filter(i => i.category === 'deduction').map(i => ({ label: i.label, amount: Number(i.amount || 0) }));
  const commissionFromAdj = Number((adj as any)?.commissionAmount || 0);
  const commissionFromItems = (items as any[]).filter(i => i.category === 'commission').reduce((s, i) => s + Number(i.amount || 0), 0);
  const effectiveCommission = commissionFromAdj > 0 ? commissionFromAdj : commissionFromItems;
  const commissions = [{ date: `${month}-01`, description: 'Manual Commission', amount: effectiveCommission }];
  const overtime = [{ date: `${month}-01`, hours: 0, amount: Number((adj as any)?.overtimeAllowance || 0) }];

  // Resolve logo path
  const logoPathCandidates = [
    path.resolve(process.cwd(), 'client', 'public', 'rosae-logo.jpg'),
    path.resolve(process.cwd(), 'deployment_package', 'public', 'rosae-logo.jpg'),
  ];
  const logoPath = logoPathCandidates.find(pth => fs.existsSync(pth));

  const employeeUser = await storage.getUser(empId);
  const profile = await storage.getEmployeeProfileByUserId(empId);

  const monthlyNet = Array.from({ length: 6 }).map((_, i) => {
    const [yy, mm] = month.split('-').map(Number);
    const d = new Date(yy, mm - 1 - (5 - i), 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    return { month: ym, net: ym === month ? net : Math.max(0, Math.round(net * 0.95)) };
  });

  // Compute payroll meta from saved items or fallback
  const getItem = (lbl: string) => (items as any[]).find(i => String(i.label).toLowerCase() === lbl);
  const monthDaysItem = getItem('month_days');
  const baseDaysItem = getItem('base_working_days');
  const leavesItem = getItem('leaves_days');
  const lopItem = getItem('lop_days');
  const payableItem = getItem('payable_days');
  const [py, pm] = month.split('-').map(Number);
  const fallbackDays = new Date(py, pm, 0).getDate();
  const daysInMonth2 = Number(monthDaysItem?.amount ?? fallbackDays);
  const baseWorking2 = Number(baseDaysItem?.amount ?? (daysInMonth2 - 4));
  const leaves2 = Number(leavesItem?.amount ?? 0);
  const lop2 = Number(lopItem?.amount ?? 0);
  const payable2 = Number(payableItem?.amount ?? Math.max(0, baseWorking2 - leaves2 - lop2));

  const html = renderPayslipHTML({
    month,
    version,
    companyName: 'ROSAE',
    companyInfoHtml: '<div class="muted">Theatre and Leisure</div>',
    logoPath: logoPath || undefined,
    basicOverride: Number((adj as any)?.basicAmount || 0) || undefined,
    employee: {
      name: `${employeeUser?.firstName || ''} ${employeeUser?.lastName || ''}`.trim() || (employeeUser?.email || 'Employee'),
      id: (profile as any)?.pfNumber || employeeUser?.email || empId,
      designation: (profile as any)?.designation || null,
      role: (profile as any)?.roleTitle || null,
      doj: (profile as any)?.doj || null,
      bank: { name: (profile as any)?.bankName || null, account: (profile as any)?.bankAccountNumber || null, ifsc: (profile as any)?.ifsc || null },
      pan: (profile as any)?.pan || null,
      uan: (profile as any)?.uan || null,
      pf: (profile as any)?.pfNumber || null,
    },
    earnings,
    deductions,
    commissions,
    overtime,
    totals: { gross, totalDeductions, net, netInWords: netWords, roundingAdjustment: Number((p as any).roundingAdjustment || 0) },
    charts: { monthlyNet },
    generatedAt: new Date().toISOString(),
    payrollMeta: { payableDays: payable2, lopDays: lop2, leaves: leaves2 },
  });

  // Launch Puppeteer and return buffer (no file saved)
  const attempts = 2;
  const configuredPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_PATH || '';
  let lastErr: any = null;
  for (let i = 0; i < attempts; i++) {
    try {
      const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'], headless: 'new', executablePath: configuredPath || undefined });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      const buffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '20mm', right: '12mm', bottom: '20mm', left: '12mm' } });
      await browser.close();
      return { filename: `payslip-${month}-v${version}.pdf`, buffer };
    } catch (e: any) {
      lastErr = e;
      // Attempt fallback with Chrome candidates
      try {
        const candidates: string[] = [];
        const envs = [process.env.PUPPETEER_EXECUTABLE_PATH, process.env.CHROME_PATH].filter(Boolean) as string[];
        candidates.push(...envs);
        const home = os.homedir();
        const isWin = process.platform === 'win32';
        if (isWin) {
          candidates.push('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
          candidates.push(path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'Application', 'chrome.exe'));
          // Puppeteer cache locations
          const base = process.env.PUPPETEER_CACHE_DIR || path.join(home, '.cache', 'puppeteer', 'chrome');
          try {
            if (fs.existsSync(base)) {
              for (const dir of fs.readdirSync(base)) {
                const exe = path.join(base, dir, 'chrome-win64', 'chrome.exe');
                if (fs.existsSync(exe)) candidates.push(exe);
              }
            }
          } catch {}
        }
        const found = candidates.find(p => fs.existsSync(p));
        if (found) {
          const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'], headless: 'new', executablePath: found });
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: 'networkidle0' });
          const buffer = await page.pdf({ format: 'A4', printBackground: true, margin: { top: '20mm', right: '12mm', bottom: '20mm', left: '12mm' } });
          await browser.close();
          return { filename: `payslip-${month}-v${version}.pdf`, buffer };
        }
      } catch {}
      if (i === attempts - 1) {
        console.error('Puppeteer PDF error (buffer):', e);
        const err = new Error('Could not generate PDF. Ensure Chrome is installed or set CHROME_PATH/PUPPETEER_EXECUTABLE_PATH');
        (err as any).status = 500;
        throw err;
      }
      await new Promise(r => setTimeout(r, 300));
    }
  }
  throw lastErr || new Error('Unknown PDF generation error');
}
