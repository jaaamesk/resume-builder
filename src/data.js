export const STORAGE_KEY = "resume-builder:v1";

export const sampleResume = {
  name: "Alex Mitchell",
  title: "Lead Software Engineer",
  email: "alex.mitchell@example.com",
  phone: "+1 (555) 123-4567",
  location: "San Francisco, CA, US",
  website: "alexmitchell.dev",
  summary:
    "Visionary software engineer with over 13 years of experience architecting highly scalable, local-first web applications. Deeply passionate about open-source ecosystems, data privacy, and redefining how users interact with browser-based tools. Proven track record of leading cross-functional teams to deliver enterprise-grade products from conception to millions of active users.",
  skills: [
    { label: "Frontend Architecture", items: "React, Next.js, TypeScript, Tailwind CSS, Redux, Zustand" },
    { label: "Backend & Systems", items: "Node.js, PostgreSQL, Redis, Docker, GraphQL, REST APIs" },
    { label: "Leadership", items: "Agile/Scrum, Product Strategy, Mentoring, Open Source" },
  ],
  experience: [
    {
      title: "Lead Engineer",
      company: "Acme Corp",
      start: "01/2023",
      end: "Present",
      bullets: [
        "Architected and launched a suite of 40+ local-first, privacy-focused productivity tools.",
        "Scaled application infrastructure to smoothly handle 100k+ Monthly Active Users.",
        "Designed the proprietary client-side PDF rendering engine using WebAssembly.",
        "Established company culture, managed product roadmap, and led community growth initiatives.",
      ],
    },
    {
      title: "Senior Staff Frontend Engineer",
      company: "TechNova Solutions",
      start: "03/2018",
      end: "12/2022",
      bullets: [
        "Spearheaded the migration of a legacy monolithic application to a modern React micro-frontend architecture.",
        "Improved Core Web Vitals (LCP and CLS) by 45%, directly contributing to a 15% increase in user retention.",
        "Mentored a team of 8 junior and mid-level engineers, establishing robust code-review guidelines.",
        "Authored the internal UI component library used across 12 different enterprise products.",
      ],
    },
    {
      title: "Senior Full Stack Developer",
      company: "Innovate Digital",
      start: "06/2013",
      end: "02/2018",
      bullets: [
        "Developed robust RESTful APIs using Node.js and PostgreSQL handling 5M+ daily requests.",
        "Implemented real-time collaboration features using WebSockets and Redis.",
        "Reduced server hosting costs by 30% through Docker containerization and AWS ECS optimization.",
      ],
    },
    {
      title: "Web Developer",
      company: "Global Web Agency",
      start: "05/2010",
      end: "05/2013",
      bullets: [
        "Built custom e-commerce and CMS platforms for Fortune 500 clients.",
        "Led the transition from jQuery to early SPA frameworks (AngularJS).",
        "Optimized database queries for massive inventory systems.",
      ],
    },
  ],
  education: [
    {
      school: "National Technical University",
      degree: "Master of Science",
      field: "Computer Science",
      start: "09/2008",
      end: "05/2010",
      detail: "Graduated with Honors",
    },
    {
      school: "State Engineering College",
      degree: "Bachelor of Science",
      field: "Software Engineering",
      start: "09/2004",
      end: "05/2008",
      detail: "3.9 GPA",
    },
  ],
};

export const emptyResume = {
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  summary: "",
  skills: [],
  experience: [],
  education: [],
};

function hashOverrides() {
  const out = {};
  try {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const tpl = h.get("tpl");
    if (tpl) out.templateId = tpl;
    const sc = parseInt(h.get("scale"), 10);
    if (Number.isFinite(sc) && sc >= 85 && sc <= 110) out.scale = sc;
  } catch {
    // Bad hash: ignore.
  }
  return out;
}

// Storage is user-editable; coerce any shape back to well-formed resume data
// so a corrupted value can't crash the editor.
export function normalizeResume(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const str = (v) => (typeof v === "string" ? v : "");
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    name: str(r.name),
    title: str(r.title),
    email: str(r.email),
    phone: str(r.phone),
    location: str(r.location),
    website: str(r.website),
    summary: str(r.summary),
    skills: arr(r.skills).map((s) => ({ label: str(s && s.label), items: str(s && s.items) })),
    experience: arr(r.experience).map((j) => ({
      title: str(j && j.title),
      company: str(j && j.company),
      start: str(j && j.start),
      end: str(j && j.end),
      bullets: arr(j && j.bullets).map(String),
    })),
    education: arr(r.education).map((e) => ({
      school: str(e && e.school),
      degree: str(e && e.degree),
      field: str(e && e.field),
      start: str(e && e.start),
      end: str(e && e.end),
      detail: str(e && e.detail),
    })),
  };
}

export function loadState() {
  const hash = hashOverrides();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.resume) {
        return {
          resume: normalizeResume(s.resume),
          templateId: hash.templateId || (typeof s.templateId === "string" ? s.templateId : "classic"),
          accent: typeof s.accent === "string" ? s.accent : "#2563EB",
          scale: hash.scale || (Number.isFinite(s.scale) && s.scale >= 85 && s.scale <= 110 ? s.scale : 100),
          margin: [48, 72, 96].includes(s.margin) ? s.margin : 96,
        };
      }
    }
  } catch {
    // Corrupt storage: fall back to sample.
  }
  return { resume: sampleResume, templateId: hash.templateId || "classic", accent: "#2563EB", scale: hash.scale || 100, margin: 96 };
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode / quota): ignore.
  }
}
