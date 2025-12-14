import path from "path";

export interface PayslipItem {
  label: string;
  amount: number;
}

export function renderPayslipHTML(opts: {
  month: string; // YYYY-MM
  version: number;
  companyName?: string;
  companyInfoHtml?: string;
  logoPath?: string; // absolute or file:// path
  basicOverride?: number;
  employee: {
    name: string;
    id: string;
    designation?: string | null;
    role?: string | null;
    doj?: string | null;
    bank?: { name?: string | null; account?: string | null; ifsc?: string | null };
    pan?: string | null;
    uan?: string | null;
    pf?: string | null;
  };
  earnings: PayslipItem[];
  deductions: PayslipItem[];
  commissions: { date: string; description?: string; amount: number }[];
  overtime: { date: string; hours: number; amount: number }[];
  totals: { gross: number; totalDeductions: number; net: number; netInWords: string; roundingAdjustment?: number };
  charts: { monthlyNet: { month: string; net: number }[] };
  generatedAt?: string;
  payrollMeta?: { payableDays?: number; lopDays?: number; leaves?: number };
}): string {
  const logo = opts.logoPath ? `file://${opts.logoPath.replace(/\\/g, '/')}` : '';
  const currency = (n?: number | null) => (n === null || n === undefined) ? '' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(n||0));

  // Map values based on provided template - format month nicely
  const monthYear = (() => {
    try {
      const [year, month] = opts.month.split('-');
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                         'July', 'August', 'September', 'October', 'November', 'December'];
      return `${monthNames[parseInt(month) - 1]} ${year}`;
    } catch {
      return opts.month; // fallback to original
    }
  })();
  const basicListVal = opts.earnings.find(e => /basic/i.test(e.label))?.amount || 0;
  const basic = (opts.basicOverride && opts.basicOverride > 0) ? opts.basicOverride : basicListVal;
  const hra = opts.earnings.find(e => /hra/i.test(e.label) || /house rent allowance/i.test(e.label))?.amount || 0;
  const special = opts.earnings.find(e => /special/i.test(e.label))?.amount || 0;
  const lta = opts.earnings.find(e => /lta/i.test(e.label))?.amount || 0;
  const profTax = opts.deductions.find(d => /professional tax/i.test(d.label))?.amount || 0;
  const pfContribution = opts.deductions.find(d => /^pf$/i.test(d.label))?.amount || 0;
  const roundAdj = opts.totals.roundingAdjustment || 0;
  const roundAdjPos = roundAdj > 0 ? roundAdj : 0;
  const roundAdjNeg = roundAdj < 0 ? Math.abs(roundAdj) : 0;

  // Optional fields that may not exist in profile
  const emp = opts.employee;
  const safe = (s?: string | null) => (s ? String(s) : '');
  const payableDays = opts.payrollMeta?.payableDays ?? '';
  const lopDays = opts.payrollMeta?.lopDays ?? '';
  const leaves = opts.payrollMeta?.leaves ?? '';

  // Totals for Commission and OT rows
  const commissionManual = opts.earnings.find(e => /commission \(manual\)/i.test(e.label))?.amount || 0;
  const commissionThreshold = opts.earnings.find(e => /commission \(threshold\)/i.test(e.label))?.amount || 0;
  const commissionSum = commissionManual + commissionThreshold;
  const overtimeSum = opts.earnings.find(e => /overtime/i.test(e.label))?.amount || 0;

  const fmt = (n?: number | null) => (n && n !== 0 ? currency(n) : '');
  const fmtZero = (n?: number | null) => currency(Math.round(n || 0));
  const fmtSafe = (n?: number | null) => n !== null && n !== undefined ? currency(Math.round(n)) : '';

  const template = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Payslip</title>
  <style>
    @page {
      size: A4;
      margin: 20mm;
    }
    body {
      font-family: "Courier New", monospace;
      font-size: 13px;
      margin: 0;
      color: #000;
      background: #fff;
      padding: 20px;
      display: flex;
      justify-content: center;
    }
    .payslip-wrapper {
      width: 90%;
      max-width: 750px;
    }
    .brand {
      font-size: 36px;   /* Bigger brand name */
      font-weight: bold;
      color: red;
      margin-bottom: 20px; /* 2-line gap above the box */
      text-align: left;
    }
    .payslip-box {
      border: 1px solid #000;
      padding: 10px 15px;
      page-break-inside: avoid;
    }
    h2 {
      text-align: center;
      margin: 5px 0 10px 0;
      font-size: 15px;
      font-weight: normal;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 8px;
    }
    td, th {
      padding: 4px 6px;
      vertical-align: top;
      border: 1px solid #000;
    }
    th {
      font-weight: bold;
      text-align: left;
    }
    .no-border td, .no-border th {
      border: none;
      padding: 3px 6px;
    }
    .right { text-align: right; }
    .center { text-align: center; }
    p {
      margin: 4px 0;
    }
    .section-title {
      font-weight: bold;
    }
  </style>
</head>
<body>

  <div class="payslip-wrapper">
    <!-- Brand above box -->
    <div class="brand">ROSAE</div>

    <!-- Payslip -->
    <div class="payslip-box">

      <h2>Payslip for the Month of {{month_year}}</h2>

      <!-- Employee details -->
      <table class="no-border">
        <tr>
          <td>Employee Name: {{employee_name}}</td>
          <td>Payable Days: {{payable_days}}</td>
        </tr>
        <tr>
          <td>Employee ID: {{employee_id}}</td>
          <td>LOP Days: {{lop_days}}</td>
        </tr>
        <tr>
          <td>Location: Bengaluru</td>
          <td>Gender: Male</td>
        </tr>
        <tr>
          <td>Designation: {{designation}}</td>
          <td>UAN: {{uan}}</td>
        </tr>
        <tr>
          <td>PF Number: {{pf_number}}</td>
          <td>Bank A/C No.: {{bank_account}}</td>
        </tr>
        <tr>
          <td>PAN: {{pan}}</td>
          <td>Bank Name: {{bank_name}}</td>
        </tr>
      </table>

      <!-- Earnings and Deductions -->
      <table>
        <tr>
          <th>EARNINGS</th>
          <th class="right">INR</th>
          <th>DEDUCTIONS</th>
          <th class="right">INR</th>
        </tr>
        <tr>
          <td>Basic Salary-Monthly</td>
          <td class="right">{{basic_salary}}</td>
          <td>Prof Tax - Full peri</td>
          <td class="right">{{prof_tax}}</td>
        </tr>
        <tr>
          <td>House Rent Allowance</td>
          <td class="right">{{hra}}</td>
          <td>Ee PF contribution</td>
          <td class="right">{{pf_contribution}}</td>
        </tr>
        <tr>
          <td>Special Allowance</td>
          <td class="right">{{special_allowance}}</td>
          <td>Recovery of round off</td>
          <td class="right">{{round_off_recovery}}</td>
        </tr>
        <tr>
          <td>Leave Travel Allowance</td>
          <td class="right">{{lta}}</td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td>Over-Time Allowance</td>
          <td class="right">{{overtime_allowance}}</td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td>Commission</td>
          <td class="right">{{commission}}</td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td>Rounding off adjustment</td>
          <td class="right">{{round_off_adjustment}}</td>
          <td></td>
          <td></td>
        </tr>
        <tr>
          <td><strong>GROSS EARNINGS</strong></td>
          <td class="right"><strong>{{gross_earnings}}</strong></td>
          <td><strong>TOTAL DEDUCTIONS</strong></td>
          <td class="right"><strong>{{total_deductions}}</strong></td>
        </tr>
      </table>

      <!-- Net Pay & Summary -->
      <table>
        <tr>
          <td><strong>NET PAY</strong></td>
          <td class="right">{{net_pay}}</td>
          <td><strong>PAY SUMMARY</strong></td>
          <td></td>
        </tr>
        <tr>
          <td></td>
          <td></td>
          <td>Total Gross</td>
          <td class="right">{{gross_earnings}}</td>
        </tr>
        <tr>
          <td></td>
          <td></td>
          <td>Less: Dedns</td>
          <td class="right">{{total_deductions}}</td>
        </tr>
      </table>

      <!-- Net Pay Amount -->
      <p class="section-title">NET PAY AMOUNT</p>
      <p>NET PAY: {{net_pay_words}}</p>

      <!-- Registered Address -->
      <p class="section-title">Registered Address:</p>
      <p>67 Jyothi Nivas College Road, Industrial Area, 5th Block, Koramangala, Karnataka 560095</p>
    </div>
  </div>

</body>
</html>`;

  // Map placeholders to values
  const mapping: Record<string, string> = {
    month_year: monthYear,
    employee_name: safe(emp.name),
    payable_days: String(payableDays ?? ''),
    employee_id: safe(emp.id),
    lop_days: String(lopDays ?? ''),
    location: '',
    gender: '',
    designation: safe(emp.designation),
    uan: safe(emp.uan),
    cost_center: '',
    pf_number: safe(emp.pf),
    doj: safe(emp.doj),
    bank_account: safe(emp.bank?.account),
    pan: safe(emp.pan),
    bank_name: safe(emp.bank?.name),
    employee_group: '',

    basic_salary: fmtSafe(basic),
    prof_tax: fmtSafe(profTax),
    hra: fmtSafe(hra),
    pf_contribution: fmtSafe(pfContribution),
    special_allowance: fmtSafe(special),
    round_off_recovery: fmt(roundAdjNeg),
    lta: fmtSafe(lta),
    overtime_allowance: fmt(overtimeSum),
    commission: fmt(commissionSum),
    round_off_adjustment: fmt(roundAdjPos),

    gross_earnings: fmtSafe(opts.totals.gross),
    total_deductions: fmtSafe(opts.totals.totalDeductions),
    net_pay: fmtSafe(opts.totals.net),
    net_pay_words: String(opts.totals.netInWords || ''),
  };

  const html = template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    return mapping[key] !== undefined ? mapping[key] : '';
  });

  return html;
}
