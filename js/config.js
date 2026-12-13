/* ---------- Core Utilities & Constants ---------- */
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pk = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let toastTimer = null;
function showToast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2600);
}

const DC = {
  Executive: "#4f46e5",
  Engineering: "#0ea5e9",
  "Customer Support": "#f59e0b",
  Sales: "#10b981",
  "Quality Assurance": "#ef4444",
  "Product & Design": "#a855f7"
};
const DEPTS = Object.keys(DC);

const SN = {
  working: "Working",
  walking: "Walking",
  meeting: "In meeting",
  break: "On break",
  social: "Socializing",
  pantry: "In pantry",
  available: "Available",
  off: "Off shift"
};

const SC = {
  working: "#4f46e5",
  walking: "#64748b",
  meeting: "#a855f7",
  break: "#f59e0b",
  social: "#ec4899",
  pantry: "#f97316",
  available: "#16a34a",
  off: "#94a3b8"
};

const SK = ["#f5d0b5", "#ebb994", "#dca074", "#c68652", "#9e6238", "#7a4827", "#f2c6a6"];
const ACC = [0x2b4f9e, 0x1f2937, 0x2e7d32, 0xb91c1c, 0x7c3aed, 0xc2410c, 0x0f766e, 0xbe185d];

const ROLEPOOL = [
  "Software Engineer", "QA Engineer", "UX Designer", "Business Analyst",
  "Customer Support Rep", "Sales Development Rep", "DevOps Engineer", "Data Analyst",
  "Technical Writer", "Project Coordinator", "HR Specialist", "Marketing Specialist",
  "Financial Analyst", "Legal Counsel", "AI Research Scientist", "Product Manager",
  "Account Executive"
];

const NAMEPOOL = [
  "Vikram", "Ananya", "Farhan", "Rajiv", "Suresh", "Neha", "Rahul", "Sneha",
  "Arjun", "Meera", "Kavya", "Daniel", "Vivek", "Manoj", "Nisha", "Imran",
  "Tanvi", "Kabir", "Fatima", "Rohan", "Priya", "Aryan", "Diya", "Aditya",
  "Ishaan", "Pooja", "Sara", "Gauri", "Aarav", "Ishita", "Rohit", "Anjali",
  "Karan", "Divya", "Nikhil", "Tara", "Yash", "Zoya", "Harsh", "Mira",
  "Dev", "Lata", "Omar", "Reema", "Elena", "Lucas", "Maya", "Liam", "Noah", "Zara"
];

const ROSTER = [
  ["Vikram", "Chief Executive Officer", "Executive", -1],
  ["Ananya", "Delivery Manager", "Engineering", 0],
  ["Farhan", "Customer Support Manager", "Customer Support", 0],
  ["Rajiv", "Sales Manager", "Sales", 0],
  ["Suresh", "QA Manager", "Quality Assurance", 0],
  ["Neha", "Product Manager", "Product & Design", 0],
  ["Rahul", "Software Engineer", "Engineering", 1],
  ["Sneha", "Software Engineer", "Engineering", 1],
  ["Arjun", "Software Engineer", "Engineering", 1],
  ["Meera", "Software Engineer", "Engineering", 1],
  ["Kavya", "DevOps Engineer", "Engineering", 1],
  ["Daniel", "Software Engineer", "Engineering", 1],
  ["Vivek", "Project Coordinator", "Engineering", 1],
  ["Manoj", "Customer Support Rep", "Customer Support", 2],
  ["Nisha", "Customer Support Rep", "Customer Support", 2],
  ["Imran", "Customer Support Rep", "Customer Support", 2],
  ["Tanvi", "Sales Development Rep", "Sales", 3],
  ["Kabir", "Sales Development Rep", "Sales", 3],
  ["Fatima", "Account Executive", "Sales", 3],
  ["Rohan", "QA Engineer", "Quality Assurance", 4],
  ["Priya", "QA Engineer", "Quality Assurance", 4],
  ["Aryan", "Manual Tester", "Quality Assurance", 4],
  ["Diya", "Manual Tester", "Quality Assurance", 4],
  ["Aditya", "UX Designer", "Product & Design", 5],
  ["Ishaan", "Business Analyst", "Product & Design", 5],
  ["Pooja", "Business Analyst", "Product & Design", 5],
  ["Sara", "UX Designer", "Product & Design", 5],
  ["Gauri", "Technical Writer", "Product & Design", 5]
];

/* ---------- Organisation Templates ---------- */
const ORG_TEMPLATES = [
  { id: "startup", name: "Startup MVP Studio", rec: 8, desc: "Lean early-stage team focused on rapid shipping and customer discovery.", weights: { Executive: 1, Engineering: 3, "Product & Design": 2, Sales: 1, "Customer Support": 1, "Quality Assurance": 0 } },
  { id: "saas", name: "SaaS Growth Company", rec: 16, desc: "Balanced B2B SaaS org with dedicated QA, sales pipeline, and support.", weights: { Executive: 1, Engineering: 5, "Product & Design": 3, "Quality Assurance": 2, Sales: 3, "Customer Support": 2 } },
  { id: "enterprise", name: "Full Enterprise Tech Org", rec: 28, desc: "Complete 6-department roster with managers and full specialist pods.", weights: { Executive: 1, Engineering: 8, "Product & Design": 6, "Quality Assurance": 5, Sales: 4, "Customer Support": 4 } },
  { id: "ailab", name: "AI Research & Product Lab", rec: 12, desc: "Engineering-heavy R&D lab pairing AI builders with evaluation & design.", weights: { Executive: 1, Engineering: 5, "Product & Design": 2, "Quality Assurance": 2, Sales: 1, "Customer Support": 1 } },
  { id: "agency", name: "Creative & Marketing Agency", rec: 10, desc: "Design-first studio for campaigns, client accounts, and brand deliverables.", weights: { Executive: 1, Engineering: 0, "Product & Design": 4, "Quality Assurance": 0, Sales: 3, "Customer Support": 2 } },
  { id: "custom", name: "Custom / Blank Org", rec: 6, desc: "Start lean with a CEO and custom headcount tailored to your workflow.", weights: { Executive: 1, Engineering: 2, "Product & Design": 1, Sales: 1, "Customer Support": 1, "Quality Assurance": 0 } }
];

const DEPT_ROLES = {
  Executive: ["Chief Executive Officer"],
  Engineering: ["Delivery Manager", "Software Engineer", "DevOps Engineer", "AI Research Scientist", "Data Analyst", "Project Coordinator"],
  "Product & Design": ["Product Manager", "UX Designer", "Business Analyst", "Technical Writer"],
  "Quality Assurance": ["QA Manager", "QA Engineer", "Manual Tester"],
  Sales: ["Sales Manager", "Account Executive", "Sales Development Rep", "Marketing Specialist"],
  "Customer Support": ["Customer Support Manager", "Customer Support Rep"]
};

function computeDeptDistribution(tpl, totalCount) {
  totalCount = Math.max(1, Math.min(48, Math.round(totalCount || tpl.rec)));
  const dist = { Executive: 1, Engineering: 0, "Product & Design": 0, "Quality Assurance": 0, Sales: 0, "Customer Support": 0 };
  let rem = totalCount - 1;
  if (rem <= 0) return dist;
  const nonExec = DEPTS.filter(d => d !== "Executive");
  const wSum = nonExec.reduce((s, d) => s + (tpl.weights[d] || 0), 0) || 1;
  const caps = { Engineering: 12, "Product & Design": 9, "Quality Assurance": 9, Sales: 9, "Customer Support": 9 };
  const fracs = [];
  nonExec.forEach(d => {
    const w = tpl.weights[d] || 0;
    const exact = (w / wSum) * rem;
    const fl = Math.min(caps[d], Math.floor(exact));
    dist[d] = fl;
    fracs.push([d, exact - fl, w]);
  });
  let assigned = nonExec.reduce((s, d) => s + dist[d], 0);
  fracs.sort((a, b) => (b[1] - a[1]) || (b[2] - a[2]));
  let guard = 0;
  while (assigned < rem && guard++ < 200) {
    let added = false;
    for (const [d] of fracs) {
      if (assigned >= rem) break;
      if (dist[d] < caps[d] && (tpl.weights[d] > 0 || guard > 5)) {
        dist[d]++;
        assigned++;
        added = true;
      }
    }
    if (!added) break;
  }
  return dist;
}
