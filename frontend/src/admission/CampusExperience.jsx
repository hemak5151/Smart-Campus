import { useEffect, useMemo, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api/v1";

const CAMPUS_VIDEOS = {
  campus: "https://www.pexels.com/download/video/38468965/",
  research: "https://www.pexels.com/download/video/8328048/",
  teamwork: "https://www.pexels.com/download/video/7692858/",
};

function CampusVideo({ src, title, subtitle, className = "" }) {
  return (
    <article className={`ce-video ${className}`}>
      <video
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={title}
      />
      <div className="ce-video-shade" />
      <div className="ce-video-copy">
        <span>SMART CAMPUS EXPERIENCE</span>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </article>
  );
}

const departmentProfiles = [
  {
    match: ["artificial intelligence", "ai & ml", "ai and ml", "aiml"],
    tagline: "Build intelligent systems that solve real-world problems.",
    overview:
      "Artificial Intelligence and Machine Learning explores how computers can learn from data, recognise patterns, make predictions and support intelligent decisions. Students develop the mathematical, programming and analytical foundations needed to create AI-powered applications.",
    subjects: [
      "Programming and Data Structures",
      "Linear Algebra and Probability",
      "Database Management Systems",
      "Machine Learning",
      "Deep Learning and Neural Networks",
      "Natural Language Processing",
      "Computer Vision",
      "Big Data Analytics",
    ],
    skills: [
      "Python programming",
      "Data analysis and visualisation",
      "Machine learning model development",
      "Neural network design",
      "Model evaluation and optimisation",
      "Responsible AI practices",
    ],
    projects: [
      {
        title: "Intelligent Healthcare Assistant",
        description:
          "Develop a system that analyses structured health information and provides decision-support insights.",
        skills: "Machine Learning · Python · Data Analytics",
      },
      {
        title: "Computer Vision Recognition System",
        description:
          "Build an application that identifies objects or patterns in images using computer vision techniques.",
        skills: "Deep Learning · OpenCV · Image Processing",
      },
      {
        title: "Campus AI Chatbot",
        description:
          "Create a conversational assistant that answers student questions using institutional information.",
        skills: "NLP · LLMs · Retrieval-Augmented Generation",
      },
    ],
    exposure: [
      "Experiment with datasets and machine learning workflows.",
      "Explore neural networks and intelligent application development.",
      "Work on computer vision and natural language processing problems.",
      "Participate in AI-focused project exhibitions and technical events.",
    ],
    careers: [
      "Machine Learning Engineer",
      "AI Engineer",
      "Data Scientist",
      "Computer Vision Engineer",
      "NLP Engineer",
      "Data Analyst",
      "Research Engineer",
    ],
    industries: [
      "Artificial Intelligence",
      "Healthcare Technology",
      "FinTech",
      "Automation",
      "Software and Product Development",
      "Research and Analytics",
    ],
    highlights: [
      "Student AI and ML projects",
      "Technical paper presentations",
      "AI hackathons and innovation challenges",
      "Research publications and project demonstrations",
    ],
  },
  {
    match: ["computer science", "cse"],
    tagline: "Turn ideas into software, platforms and digital products.",
    overview:
      "Computer Science and Engineering builds the foundation for modern computing. Students learn how software works, how algorithms solve problems, how computer systems operate and how secure, scalable applications are designed.",
    subjects: [
      "Programming and Problem Solving",
      "Data Structures and Algorithms",
      "Object-Oriented Programming",
      "Database Management Systems",
      "Operating Systems",
      "Computer Networks",
      "Software Engineering",
      "Computer Architecture",
      "Theory of Computation",
      "Information and Cyber Security",
    ],
    skills: [
      "Programming and algorithmic thinking",
      "Software design and development",
      "Database design and querying",
      "System-level problem solving",
      "Application security fundamentals",
      "Testing and debugging",
    ],
    projects: [
      {
        title: "Secure Digital Records Platform",
        description:
          "Design an application with authentication, protected records, access control and audit logging.",
        skills: "Software Engineering · Databases · Security",
      },
      {
        title: "Smart Campus Application",
        description:
          "Develop a connected platform for managing academic information, campus services and workflows.",
        skills: "Full-Stack Development · APIs · Database Design",
      },
      {
        title: "Algorithm Visualisation Tool",
        description:
          "Create an interactive application that explains sorting, searching and graph algorithms.",
        skills: "Data Structures · Algorithms · UI Development",
      },
    ],
    exposure: [
      "Solve programming and algorithmic challenges.",
      "Build applications using modern software engineering practices.",
      "Explore databases, networks and operating systems.",
      "Work collaboratively on software projects and demonstrations.",
    ],
    careers: [
      "Software Development Engineer",
      "Full-Stack Developer",
      "Backend Engineer",
      "Systems Engineer",
      "Cybersecurity Analyst",
      "Cloud Engineer",
      "Software Architect",
    ],
    industries: [
      "Software and IT Services",
      "Cloud Computing",
      "Cybersecurity",
      "Banking and Financial Technology",
      "E-Commerce",
      "Product Engineering",
    ],
    highlights: [
      "Software development projects",
      "Competitive programming",
      "Technical hackathons",
      "Open-source contributions",
      "Research and innovation projects",
    ],
  },
  {
    match: [
      "information science",
      "information science and engineering",
      "ise",
    ],
    tagline: "Connect data, software and information systems.",
    overview:
      "Information Science and Engineering focuses on how information is stored, processed, secured and transformed into useful services. It combines computing fundamentals with data management, software development and information systems.",
    subjects: [
      "Programming Fundamentals",
      "Data Structures and Algorithms",
      "Database Management Systems",
      "Web Technologies",
      "Operating Systems",
      "Computer Networks",
      "Software Engineering",
      "Data Analytics",
      "Information Security",
      "Distributed Systems",
    ],
    skills: [
      "Application development",
      "Database management",
      "Data modelling",
      "Information system design",
      "API development",
      "Analytical problem solving",
    ],
    projects: [
      {
        title: "Academic Information Portal",
        description:
          "Create a platform that organises academic information and provides role-based access to users.",
        skills: "Databases · APIs · Application Development",
      },
      {
        title: "Data Analytics Dashboard",
        description:
          "Transform raw information into interactive visualisations and meaningful reports.",
        skills: "SQL · Python · Data Visualisation",
      },
      {
        title: "Secure Document Management System",
        description:
          "Build a document platform with controlled access, search and activity tracking.",
        skills: "Information Systems · Security · Databases",
      },
    ],
    exposure: [
      "Design and implement information systems.",
      "Explore data processing and database technologies.",
      "Develop connected applications and services.",
      "Practise secure information handling and system integration.",
    ],
    careers: [
      "Software Engineer",
      "Data Engineer",
      "Database Developer",
      "Business Intelligence Analyst",
      "Systems Analyst",
      "Application Developer",
      "Cloud Associate Engineer",
    ],
    industries: [
      "Information Technology",
      "Enterprise Software",
      "Data and Analytics",
      "Banking",
      "Consulting",
      "Digital Services",
    ],
    highlights: [
      "Information system development",
      "Data analytics projects",
      "Technical presentations",
      "Software innovation challenges",
    ],
  },
  {
    match: [
      "electronics and communication",
      "electronics & communication",
      "ece",
    ],
    tagline: "Connect electronics, communication and intelligent devices.",
    overview:
      "Electronics and Communication Engineering explores the technologies that make modern communication and electronic systems possible. Students study circuits, signals, embedded systems, communication networks and electronic hardware.",
    subjects: [
      "Electronic Devices and Circuits",
      "Digital Electronics",
      "Network Theory",
      "Signals and Systems",
      "Analog and Digital Communication",
      "Microprocessors and Microcontrollers",
      "VLSI Design",
      "Embedded Systems",
      "Wireless Communication",
      "Digital Signal Processing",
    ],
    skills: [
      "Electronic circuit analysis",
      "Signal processing",
      "Embedded programming",
      "Digital system design",
      "Communication system fundamentals",
      "Hardware debugging",
    ],
    projects: [
      {
        title: "Smart Environmental Monitoring",
        description:
          "Design an embedded system that collects sensor readings and presents useful monitoring information.",
        skills: "Embedded Systems · Sensors · Data Processing",
      },
      {
        title: "Digital Signal Processing Application",
        description:
          "Build a software tool that analyses and filters digital signals.",
        skills: "Signal Processing · Programming · Mathematics",
      },
      {
        title: "Wireless Communication Prototype",
        description:
          "Explore communication between electronic devices through a prototype system.",
        skills: "Communication Systems · Embedded Design",
      },
    ],
    exposure: [
      "Study electronic circuits and digital systems.",
      "Explore communication and signal-processing concepts.",
      "Work with microcontrollers and embedded applications.",
      "Understand the fundamentals of semiconductor and VLSI technologies.",
    ],
    careers: [
      "Electronics Engineer",
      "Embedded Systems Engineer",
      "VLSI Design Engineer",
      "Communication Engineer",
      "Hardware Design Engineer",
      "Signal Processing Engineer",
      "IoT Developer",
    ],
    industries: [
      "Semiconductor Design",
      "Telecommunications",
      "Consumer Electronics",
      "Embedded Technology",
      "Automotive Electronics",
      "Aerospace and Defence Technology",
    ],
    highlights: [
      "Embedded system prototypes",
      "Electronics design projects",
      "Communication technology demonstrations",
      "Technical project exhibitions",
    ],
  },
  {
    match: ["electrical and electronics", "electrical & electronics", "eee"],
    tagline: "Power the technologies and infrastructure of tomorrow.",
    overview:
      "Electrical and Electronics Engineering studies electrical energy, electronic systems, machines, control systems and power technologies. The discipline contributes to the infrastructure that supports industries, transportation and modern energy systems.",
    subjects: [
      "Electrical Circuit Analysis",
      "Electrical Machines",
      "Power Systems",
      "Power Electronics",
      "Control Systems",
      "Electrical Measurements",
      "Digital Electronics",
      "Microcontrollers",
      "Renewable Energy Systems",
      "Electrical Drives",
    ],
    skills: [
      "Electrical system analysis",
      "Circuit design",
      "Power system fundamentals",
      "Control system modelling",
      "Electrical machine operation",
      "Energy efficiency analysis",
    ],
    projects: [
      {
        title: "Renewable Energy Monitoring",
        description:
          "Create a monitoring application that analyses energy generation and consumption data.",
        skills: "Energy Systems · Data Analysis · Monitoring",
      },
      {
        title: "Intelligent Motor Control",
        description:
          "Explore control strategies for electrical motors through a simulation or prototype.",
        skills: "Electrical Machines · Control Systems",
      },
      {
        title: "Power Consumption Analytics",
        description:
          "Analyse usage patterns and identify opportunities for more efficient energy consumption.",
        skills: "Power Systems · Analytics · Visualisation",
      },
    ],
    exposure: [
      "Explore electrical machines and power systems.",
      "Understand power electronics and control systems.",
      "Study renewable energy technologies.",
      "Work with electrical measurements and simulation-based problems.",
    ],
    careers: [
      "Electrical Design Engineer",
      "Power Systems Engineer",
      "Electrical Maintenance Engineer",
      "Control Systems Engineer",
      "Power Electronics Engineer",
      "Renewable Energy Engineer",
      "Automation Engineer",
    ],
    industries: [
      "Energy and Utilities",
      "Renewable Energy",
      "Industrial Automation",
      "Electrical Manufacturing",
      "Automotive",
      "Infrastructure",
    ],
    highlights: [
      "Electrical system design projects",
      "Energy efficiency studies",
      "Renewable energy demonstrations",
      "Control and automation prototypes",
    ],
  },
  {
    match: ["mechanical"],
    tagline: "Design, analyse and improve the machines around us.",
    overview:
      "Mechanical Engineering applies science, mathematics and engineering principles to the design, development and operation of machines and physical systems. It connects design, manufacturing, materials, thermal science and automation.",
    subjects: [
      "Engineering Mechanics",
      "Engineering Materials",
      "Thermodynamics",
      "Fluid Mechanics",
      "Manufacturing Processes",
      "Machine Design",
      "Heat Transfer",
      "Theory of Machines",
      "CAD and Engineering Graphics",
      "Industrial Engineering",
    ],
    skills: [
      "Mechanical design",
      "Computer-aided design",
      "Manufacturing fundamentals",
      "Thermal system analysis",
      "Material selection",
      "Engineering problem solving",
    ],
    projects: [
      {
        title: "Product Design and Prototyping",
        description:
          "Design a functional product, develop its digital model and evaluate its engineering requirements.",
        skills: "CAD · Product Design · Materials",
      },
      {
        title: "Energy-Efficient Cooling System",
        description:
          "Analyse and propose improvements to a thermal management system.",
        skills: "Thermodynamics · Heat Transfer · Analysis",
      },
      {
        title: "Automation Mechanism",
        description:
          "Develop a mechanical concept that improves a repetitive industrial process.",
        skills: "Machine Design · Automation · Prototyping",
      },
    ],
    exposure: [
      "Explore product design and engineering drawing.",
      "Understand manufacturing and material behaviour.",
      "Study thermal and fluid systems.",
      "Explore automation and modern production methods.",
    ],
    careers: [
      "Mechanical Design Engineer",
      "Production Engineer",
      "Manufacturing Engineer",
      "Quality Engineer",
      "Automotive Engineer",
      "Thermal Engineer",
      "CAD Engineer",
    ],
    industries: [
      "Automotive",
      "Aerospace",
      "Manufacturing",
      "Energy",
      "Industrial Equipment",
      "Product Design",
    ],
    highlights: [
      "Mechanical design projects",
      "Product development prototypes",
      "Manufacturing process studies",
      "Engineering design competitions",
    ],
  },
  {
    match: ["civil"],
    tagline: "Shape the infrastructure and spaces of the future.",
    overview:
      "Civil Engineering focuses on planning, designing, constructing and maintaining the infrastructure used by society. Students explore structures, construction materials, transportation, environmental systems and sustainable development.",
    subjects: [
      "Engineering Mechanics",
      "Surveying",
      "Building Materials",
      "Strength of Materials",
      "Structural Analysis",
      "Geotechnical Engineering",
      "Fluid Mechanics",
      "Transportation Engineering",
      "Environmental Engineering",
      "Concrete Technology",
    ],
    skills: [
      "Structural analysis",
      "Construction planning",
      "Surveying techniques",
      "Material testing",
      "Engineering drawing",
      "Infrastructure design",
    ],
    projects: [
      {
        title: "Sustainable Building Concept",
        description:
          "Develop a conceptual building design that considers material efficiency and environmental impact.",
        skills: "Building Design · Sustainability · Materials",
      },
      {
        title: "Structural Analysis Study",
        description:
          "Evaluate a structural model under different loading conditions using engineering principles.",
        skills: "Structural Engineering · Analysis",
      },
      {
        title: "Urban Drainage Planning",
        description:
          "Study a drainage layout and propose improvements to manage water flow.",
        skills: "Hydraulics · Infrastructure · Planning",
      },
    ],
    exposure: [
      "Explore surveying and site-planning methods.",
      "Understand construction materials and structural behaviour.",
      "Study transportation and environmental systems.",
      "Apply engineering concepts to infrastructure challenges.",
    ],
    careers: [
      "Structural Engineer",
      "Site Engineer",
      "Construction Engineer",
      "Transportation Engineer",
      "Geotechnical Engineer",
      "Environmental Engineer",
      "Project Planning Engineer",
    ],
    industries: [
      "Construction",
      "Infrastructure Development",
      "Consulting",
      "Transportation",
      "Environmental Engineering",
      "Urban Development",
    ],
    highlights: [
      "Structural design studies",
      "Infrastructure planning projects",
      "Sustainable construction concepts",
      "Surveying and field-based activities",
    ],
  },
  {
    match: ["mba", "management studies", "business administration"],
    tagline: "Combine business thinking, leadership and technology.",
    overview:
      "Management education develops the ability to understand organisations, evaluate business challenges and make informed decisions. Students explore finance, marketing, operations, strategy, people management and business analytics.",
    subjects: [
      "Principles of Management",
      "Financial Management",
      "Marketing Management",
      "Human Resource Management",
      "Operations Management",
      "Business Statistics",
      "Business Analytics",
      "Organisational Behaviour",
      "Strategic Management",
      "Entrepreneurship",
    ],
    skills: [
      "Business communication",
      "Analytical decision making",
      "Financial understanding",
      "Project coordination",
      "Leadership and teamwork",
      "Business research",
    ],
    projects: [
      {
        title: "Business Intelligence Dashboard",
        description:
          "Use business data to develop dashboards that help evaluate performance and trends.",
        skills: "Business Analytics · Visualisation · Reporting",
      },
      {
        title: "Market Research Study",
        description:
          "Study customer needs and market trends to develop a structured business recommendation.",
        skills: "Research · Marketing · Data Analysis",
      },
      {
        title: "Startup Business Plan",
        description:
          "Develop a business concept with market analysis, financial planning and an execution strategy.",
        skills: "Entrepreneurship · Finance · Strategy",
      },
    ],
    exposure: [
      "Analyse real-world business scenarios.",
      "Develop presentations and business reports.",
      "Explore financial and marketing decision making.",
      "Work on group projects and management case studies.",
    ],
    careers: [
      "Business Analyst",
      "Marketing Manager",
      "Financial Analyst",
      "Operations Manager",
      "Human Resources Professional",
      "Management Consultant",
      "Entrepreneur",
    ],
    industries: [
      "Consulting",
      "Banking and Finance",
      "Technology",
      "Marketing",
      "Retail",
      "Entrepreneurship",
    ],
    highlights: [
      "Business case competitions",
      "Market research projects",
      "Entrepreneurship initiatives",
      "Management presentations",
    ],
  },
];

const defaultProfile = {
  tagline: "Build knowledge, practical skills and solutions for the future.",
  overview:
    "Explore the academic foundations of this discipline and understand how engineering and technology can be applied to solve practical problems. The department profile combines subject areas, project possibilities and potential career directions to help prospective students make an informed choice.",
  subjects: [
    "Core discipline fundamentals",
    "Engineering mathematics",
    "Programming and computational tools",
    "Applied problem solving",
    "Specialised technical subjects",
    "Project work and practical learning",
  ],
  skills: [
    "Analytical thinking",
    "Technical problem solving",
    "Communication and teamwork",
    "Project development",
    "Research and independent learning",
  ],
  projects: [
    {
      title: "Applied Problem-Solving Project",
      description:
        "Identify a practical problem related to the discipline and develop an engineering or technology-based solution.",
      skills: "Research · Design · Problem Solving",
    },
    {
      title: "Data and Technology Application",
      description:
        "Explore how digital tools and data can improve an existing process or service.",
      skills: "Technology · Analysis · Innovation",
    },
    {
      title: "Student Innovation Prototype",
      description:
        "Develop a prototype or demonstration that applies concepts learned in the department.",
      skills: "Design · Teamwork · Project Development",
    },
  ],
  exposure: [
    "Build a strong foundation in the department's core subjects.",
    "Explore practical applications through guided projects.",
    "Develop technical and communication skills.",
    "Participate in relevant technical events and academic activities.",
  ],
  careers: [
    "Graduate Engineer",
    "Technical Associate",
    "Project Engineer",
    "Research Assistant",
    "Industry Specialist",
  ],
  industries: [
    "Engineering and Technology",
    "Manufacturing",
    "Consulting",
    "Research and Development",
    "Digital Services",
  ],
  highlights: [
    "Student projects",
    "Technical presentations",
    "Workshops and seminars",
    "Innovation and research activities",
  ],
};

function getProfile(departmentName = "") {
  const name = departmentName.toLowerCase();

  return (
    departmentProfiles.find((profile) =>
      profile.match.some((keyword) => name.includes(keyword)),
    ) || defaultProfile
  );
}

function normaliseDepartments(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.departments)) return data.departments;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.departments)) return data.data.departments;
  return [];
}

export default function CampusExperience() {
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadDepartments() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_BASE}/departments/admission-options`,
        );

        if (!response.ok) {
          throw new Error("Unable to load departments. Please try again.");
        }

        const data = await response.json();
        const list = normaliseDepartments(data).filter(
          (department) => department && department.department_name,
        );

        if (!cancelled) {
          setDepartments(list);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load departments.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDepartments();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDepartments = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return departments;

    return departments.filter((department) =>
      [
        department.department_name,
        department.department_code,
        department.description,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(term),
      ),
    );
  }, [departments, search]);

  const profile = selectedDepartment
    ? getProfile(selectedDepartment.department_name)
    : null;

  function openDepartment(department) {
    setSelectedDepartment(department);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToDepartments() {
    setSelectedDepartment(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="campus-experience">
      <style>{`
        .campus-experience {
          --ce-ink: #17243b;
          --ce-muted: #68758a;
          --ce-blue: #2459a6;
          --ce-border: #e4eaf2;
          color: var(--ce-ink);
          width: 100%;
          max-width: 1500px;
          margin: 0 auto;
          padding: 8px 0 40px;
        }

        .campus-experience * { box-sizing: border-box; }

        .ce-hero {
          position: relative;
          overflow: hidden;
          padding: 48px;
          border-radius: 22px;
          background:
            radial-gradient(circle at 85% 15%, rgba(111,169,255,.27), transparent 28%),
            linear-gradient(125deg, #102b52, #1b4d86 65%, #2864a6);
          color: #fff;
          margin-bottom: 30px;
        }

        .ce-hero::after {
          content: "";
          position: absolute;
          width: 260px;
          height: 260px;
          right: -75px;
          bottom: -150px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 50%;
          box-shadow: 0 0 0 35px rgba(255,255,255,.035),
                      0 0 0 70px rgba(255,255,255,.025);
          pointer-events: none;
        }

        .ce-eyebrow {
          margin: 0 0 12px;
          color: #7fa9e6;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1.6px;
          text-transform: uppercase;
        }

        .ce-hero .ce-eyebrow { color: #c1d9ff; }

        .ce-hero h1 {
          max-width: 720px;
          margin: 0;
          font-size: clamp(30px, 4vw, 46px);
          line-height: 1.13;
          letter-spacing: -1.2px;
        }

        .ce-hero p:not(.ce-eyebrow) {
          max-width: 700px;
          margin: 18px 0 0;
          color: #dce9fa;
          font-size: 15px;
          line-height: 1.8;
        }

        .ce-hero-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 25px;
        }

        .ce-hero-pills span {
          padding: 8px 12px;
          border: 1px solid rgba(255,255,255,.22);
          border-radius: 30px;
          color: #e6f0ff;
          font-size: 12px;
          background: rgba(255,255,255,.08);
        }

        /* Video showcase */
        .ce-video-section { margin: 28px 0 36px; }

        .ce-video-heading { margin-bottom: 17px; }

        .ce-video-heading h2 {
          margin: 0;
          font-size: 23px;
          letter-spacing: -.5px;
        }

        .ce-video-heading p {
          margin: 7px 0 0;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-video-grid {
          display: grid;
          grid-template-columns: 1.35fr 1fr 1fr;
          gap: 15px;
        }

        .ce-video {
          position: relative;
          min-width: 0;
          height: 245px;
          overflow: hidden;
          isolation: isolate;
          border-radius: 16px;
          background: #102b52;
          box-shadow: 0 9px 25px rgba(20,43,75,.12);
        }

        .ce-video video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: -2;
        }

        .ce-video-shade {
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
            0deg,
            rgba(7,19,38,.88) 0%,
            rgba(7,19,38,.35) 48%,
            rgba(7,19,38,.05) 100%
          );
        }

        .ce-video-copy {
          position: absolute;
          right: 20px;
          bottom: 19px;
          left: 20px;
          color: white;
        }

        .ce-video-copy > span {
          color: #c6dcff;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.4px;
        }

        .ce-video-copy h2 {
          margin: 8px 0 5px;
          font-size: 19px;
          line-height: 1.25;
        }

        .ce-video-copy p {
          margin: 0;
          color: #e0eafa;
          font-size: 11px;
          line-height: 1.6;
        }

        .ce-section-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 16px;
          margin: 30px 0 17px;
        }

        .ce-section-heading h2 {
          margin: 0;
          font-size: 23px;
          letter-spacing: -.5px;
        }

        .ce-section-heading p {
          margin: 7px 0 0;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.6;
        }

        .ce-count {
          flex-shrink: 0;
          padding: 8px 12px;
          border-radius: 20px;
          background: #edf4ff;
          color: #2459a6;
          font-size: 12px;
          font-weight: 700;
        }

        .ce-search {
          width: 100%;
          max-width: 480px;
          height: 46px;
          margin-bottom: 20px;
          padding: 0 15px;
          border: 1px solid var(--ce-border);
          border-radius: 11px;
          outline: none;
          color: var(--ce-ink);
          background: #fff;
          font-size: 14px;
        }

        .ce-search:focus {
          border-color: #6d9bdb;
          box-shadow: 0 0 0 3px rgba(54,112,190,.1);
        }

        .ce-department-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 17px;
        }

        .ce-department-card {
          display: flex;
          flex-direction: column;
          min-height: 225px;
          padding: 22px;
          border: 1px solid var(--ce-border);
          border-radius: 16px;
          background: #fff;
          text-align: left;
          cursor: pointer;
          transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
        }

        .ce-department-card:hover {
          transform: translateY(-4px);
          border-color: #b6cce9;
          box-shadow: 0 13px 30px rgba(25,55,92,.09);
        }

        .ce-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 20px;
        }

        .ce-card-icon {
          display: grid;
          width: 43px;
          height: 43px;
          place-items: center;
          border-radius: 12px;
          background: #edf4ff;
          color: #2459a6;
          font-size: 21px;
        }

        .ce-card-code {
          color: #8491a5;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .7px;
        }

        .ce-department-card h3 {
          margin: 0;
          color: var(--ce-ink);
          font-size: 17px;
          line-height: 1.4;
        }

        .ce-department-card p {
          margin: 9px 0 17px;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.65;
        }

        .ce-card-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-top: auto;
          color: var(--ce-blue);
          font-size: 12px;
          font-weight: 800;
        }

        .ce-info-banner {
          padding: 16px 18px;
          border: 1px solid #e2eaf5;
          border-radius: 12px;
          background: #f6f9fd;
          color: #596a81;
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-error {
          border-color: #f1d1d1;
          background: #fff7f7;
          color: #a33c3c;
        }

        .ce-back {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 20px;
          padding: 10px 14px;
          border: 1px solid var(--ce-border);
          border-radius: 9px;
          background: #fff;
          color: #35577e;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .ce-back:hover { background: #f4f7fb; }

        .ce-detail-hero {
          padding: 34px;
          border-radius: 19px;
          background: linear-gradient(120deg, #112f57, #245b9b);
          color: #fff;
        }

        .ce-detail-hero .ce-eyebrow { color: #bfd8fa; }

        .ce-detail-hero h1 {
          max-width: 800px;
          margin: 0;
          font-size: clamp(26px, 3vw, 37px);
          line-height: 1.2;
        }

        .ce-detail-hero p:not(.ce-eyebrow) {
          max-width: 780px;
          margin: 13px 0 0;
          color: #dbe9fa;
          font-size: 14px;
          line-height: 1.8;
        }

        .ce-detail-code {
          display: inline-block;
          margin-top: 18px;
          padding: 7px 11px;
          border: 1px solid rgba(255,255,255,.22);
          border-radius: 20px;
          color: #e3efff;
          font-size: 11px;
          letter-spacing: .6px;
        }

        .ce-detail-intro {
          margin: 22px 0;
          padding: 22px;
          border: 1px solid var(--ce-border);
          border-radius: 14px;
          background: #fff;
        }

        .ce-detail-intro h2 { margin: 0 0 10px; font-size: 19px; }

        .ce-detail-intro p {
          margin: 0;
          color: var(--ce-muted);
          font-size: 14px;
          line-height: 1.85;
        }

        .ce-content-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px;
          margin-top: 17px;
        }

        .ce-content-card {
          padding: 23px;
          border: 1px solid var(--ce-border);
          border-radius: 15px;
          background: #fff;
        }

        .ce-content-card h2 {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 16px;
          font-size: 17px;
        }

        .ce-content-card h2 span {
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          border-radius: 10px;
          background: #edf4ff;
          color: #2459a6;
          font-size: 17px;
        }

        .ce-content-card ul {
          display: grid;
          gap: 11px;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .ce-content-card li {
          position: relative;
          padding-left: 19px;
          color: #596a81;
          font-size: 13px;
          line-height: 1.65;
        }

        .ce-content-card li::before {
          content: "";
          position: absolute;
          top: 8px;
          left: 1px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #5b8dc9;
        }

        .ce-project-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .ce-project-card {
          padding: 19px;
          border: 1px solid var(--ce-border);
          border-radius: 14px;
          background: #fff;
        }

        .ce-project-number {
          display: inline-block;
          margin-bottom: 13px;
          color: #6e91bd;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .ce-project-card h3 {
          margin: 0 0 9px;
          font-size: 15px;
          line-height: 1.45;
        }

        .ce-project-card p {
          margin: 0;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-project-skills {
          display: block;
          margin-top: 15px;
          padding-top: 12px;
          border-top: 1px solid #edf0f5;
          color: #426b9f;
          font-size: 11px;
          font-weight: 700;
          line-height: 1.6;
        }

        .ce-highlight-panel {
          padding: 23px;
          border: 1px solid #dfe9f5;
          border-radius: 15px;
          background: linear-gradient(135deg, #f5f9ff, #fff);
        }

        .ce-highlight-panel h2 { margin: 0 0 8px; font-size: 18px; }

        .ce-highlight-panel > p {
          margin: 0 0 16px;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-achievement-notice {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 19px;
          padding: 12px 15px;
          border: 1px solid #f1dfb7;
          border-radius: 10px;
          background: #fffaf0;
          color: #795b24;
          font-size: 12px;
          line-height: 1.6;
        }

        .ce-achievement-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .ce-achievement-card {
          position: relative;
          padding: 19px;
          border: 1px solid #e1e9f3;
          border-radius: 13px;
          background: #fff;
        }

        .ce-achievement-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 15px;
        }

        .ce-achievement-icon {
          display: grid;
          width: 39px;
          height: 39px;
          place-items: center;
          border-radius: 11px;
          background: #edf4ff;
          font-size: 19px;
        }

        .ce-demo-label {
          padding: 5px 9px;
          border-radius: 20px;
          background: #fff3dc;
          color: #93651e;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .5px;
        }

        .ce-achievement-card h3 {
          margin: 0 0 8px;
          color: var(--ce-ink);
          font-size: 15px;
          line-height: 1.45;
        }

        .ce-achievement-card p {
          margin: 0;
          color: var(--ce-muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .ce-achievement-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid #edf0f5;
        }

        .ce-achievement-meta strong {
          color: #315f98;
          font-size: 12px;
        }

        .ce-achievement-meta span {
          color: #8491a5;
          font-size: 10px;
        }

        .ce-achievement-footer {
          margin-top: 16px;
          color: #75849a;
          font-size: 11px;
          line-height: 1.6;
        }

        .ce-career-panel {
          padding: 24px;
          border-radius: 15px;
          background: #172f50;
          color: #fff;
        }

        .ce-career-panel h2 { margin: 0 0 8px; font-size: 19px; }

        .ce-career-panel p {
          margin: 0 0 18px;
          color: #c9d8eb;
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-career-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .ce-career-tags span {
          padding: 9px 12px;
          border: 1px solid rgba(255,255,255,.2);
          border-radius: 20px;
          background: rgba(255,255,255,.08);
          color: #eff5ff;
          font-size: 12px;
        }

        .ce-closing {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-top: 20px;
          padding: 23px;
          border: 1px solid var(--ce-border);
          border-radius: 14px;
          background: #fff;
        }

        .ce-closing h2 { margin: 0 0 7px; font-size: 17px; }

        .ce-closing p {
          margin: 0;
          color: var(--ce-muted);
          font-size: 13px;
          line-height: 1.7;
        }

        .ce-loading {
          padding: 45px 20px;
          border: 1px solid var(--ce-border);
          border-radius: 14px;
          color: var(--ce-muted);
          background: #fff;
          text-align: center;
          font-size: 14px;
        }

        @media (max-width: 1000px) {
          .ce-department-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ce-project-grid { grid-template-columns: 1fr; }
          .ce-video-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .ce-video:first-child { grid-column: 1 / -1; }
        }

        @media (max-width: 700px) {
          .ce-hero { padding: 30px 23px; }
          .ce-detail-hero { padding: 26px 22px; }
          .ce-department-grid,
          .ce-content-grid,
          .ce-achievement-grid,
          .ce-video-grid { grid-template-columns: 1fr; }
          .ce-video:first-child { grid-column: auto; }
          .ce-video { height: 220px; }
          .ce-closing {
            align-items: flex-start;
            flex-direction: column;
          }
          .ce-section-heading {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ce-department-card { transition: none; }
        }
      `}</style>

      {!selectedDepartment ? (
        <>
          <section className="ce-hero">
            <p className="ce-eyebrow">DISCOVER YOUR POSSIBILITIES</p>
            <h1>Find the department where your future begins.</h1>
            <p>
              Explore academic disciplines, understand what you will learn,
              discover the projects you could build and see the career
              directions each field can open up.
            </p>

            <div className="ce-hero-pills">
              <span>Academic exploration</span>
              <span>Practical learning</span>
              <span>Student innovation</span>
              <span>Career pathways</span>
            </div>
          </section>

          <section className="ce-video-section">
            <div className="ce-video-heading">
              <p className="ce-eyebrow">EXPERIENCE THE CAMPUS</p>
              <h2>Where ideas become possibilities.</h2>
              <p>
                Discover a learning environment shaped by technology,
                collaboration, research and innovation.
              </p>
            </div>

            <div className="ce-video-grid">
              <CampusVideo
                src={CAMPUS_VIDEOS.campus}
                title="Campus Life"
                subtitle="Explore the energy of an academic environment."
              />
              <CampusVideo
                src={CAMPUS_VIDEOS.research}
                title="Research & Innovation"
                subtitle="Discover ideas, experimentation and new possibilities."
              />
              <CampusVideo
                src={CAMPUS_VIDEOS.teamwork}
                title="Student Collaboration"
                subtitle="Learn, create and grow together."
              />
            </div>
          </section>

          <div className="ce-section-heading">
            <div>
              <p className="ce-eyebrow">ACADEMIC DEPARTMENTS</p>
              <h2>Explore your academic options</h2>
              <p>
                Select a department to discover its learning areas, project
                possibilities, practical exposure and career pathways.
              </p>
            </div>
            <span className="ce-count">{departments.length} departments</span>
          </div>

          <input
            className="ce-search"
            type="search"
            placeholder="Search departments by name or code..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search departments"
          />

          {loading ? (
            <div className="ce-loading">Loading academic departments...</div>
          ) : error ? (
            <div className="ce-info-banner ce-error">
              {error}
              <button
                type="button"
                className="ce-back"
                style={{ margin: "12px 0 0" }}
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
            </div>
          ) : filteredDepartments.length === 0 ? (
            <div className="ce-info-banner">
              {departments.length === 0
                ? "No active departments are currently available."
                : "No departments match your search. Try another name or department code."}
            </div>
          ) : (
            <div className="ce-department-grid">
              {filteredDepartments.map((department, index) => (
                <button
                  type="button"
                  className="ce-department-card"
                  key={
                    department.department_id ??
                    department.department_code ??
                    department.department_name
                  }
                  onClick={() => openDepartment(department)}
                >
                  <div className="ce-card-top">
                    <span className="ce-card-icon">⌘</span>
                    <span className="ce-card-code">
                      {department.department_code || `DEPT ${index + 1}`}
                    </span>
                  </div>

                  <h3>{department.department_name}</h3>
                  <p>
                    {department.description ||
                      getProfile(department.department_name).tagline}
                  </p>

                  <span className="ce-card-link">
                    Explore department <span>→</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <button type="button" className="ce-back" onClick={backToDepartments}>
            ← Back to all departments
          </button>

          <section className="ce-detail-hero">
            <p className="ce-eyebrow">EXPLORE THIS DEPARTMENT</p>
            <h1>{selectedDepartment.department_name}</h1>
            <p>{profile.tagline}</p>
            {selectedDepartment.department_code && (
              <span className="ce-detail-code">
                {selectedDepartment.department_code}
              </span>
            )}
          </section>

          <section className="ce-detail-intro">
            <h2>About the department</h2>
            <p>{profile.overview}</p>
            {selectedDepartment.description && (
              <p style={{ marginTop: 12 }}>
                <strong>Department information: </strong>
                {selectedDepartment.description}
              </p>
            )}
          </section>

          <section className="ce-video-section">
            <div className="ce-video-heading">
              <p className="ce-eyebrow">LEARNING BEYOND THE CLASSROOM</p>
              <h2>Explore, experiment and innovate.</h2>
              <p>
                A glimpse into the collaborative and research-oriented
                experiences students can explore.
              </p>
            </div>

            <div className="ce-video-grid">
              <CampusVideo
                src={CAMPUS_VIDEOS.research}
                title="Research & Discovery"
                subtitle="Explore ideas and turn curiosity into projects."
              />
              <CampusVideo
                src={CAMPUS_VIDEOS.teamwork}
                title="Collaborative Learning"
                subtitle="Share knowledge and build solutions together."
              />
              <CampusVideo
                src={CAMPUS_VIDEOS.campus}
                title="Campus Experience"
                subtitle="Discover an environment for learning and growth."
              />
            </div>
          </section>

          <div className="ce-section-heading">
            <div>
              <p className="ce-eyebrow">YOUR LEARNING JOURNEY</p>
              <h2>What will you explore?</h2>
              <p>
                Understand the knowledge areas and capabilities you can develop
                in this discipline.
              </p>
            </div>
          </div>

          <div className="ce-content-grid">
            <section className="ce-content-card">
              <h2>
                <span>📚</span> Subjects and knowledge areas
              </h2>
              <ul>
                {profile.subjects.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="ce-content-card">
              <h2>
                <span>🧠</span> Skills you can develop
              </h2>
              <ul>
                {profile.skills.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          <div className="ce-section-heading">
            <div>
              <p className="ce-eyebrow">LEARN BY CREATING</p>
              <h2>What could you build?</h2>
              <p>
                These are illustrative project ideas that show how concepts from
                the discipline can be applied to practical challenges.
              </p>
            </div>
          </div>

          <div className="ce-project-grid">
            {profile.projects.map((project, index) => (
              <article className="ce-project-card" key={project.title}>
                <span className="ce-project-number">
                  PROJECT IDEA 0{index + 1}
                </span>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <span className="ce-project-skills">{project.skills}</span>
              </article>
            ))}
          </div>

          <div className="ce-section-heading">
            <div>
              <p className="ce-eyebrow">BEYOND THE CLASSROOM</p>
              <h2>Practical learning and exposure</h2>
              <p>
                Engineering and professional learning grow through
                experimentation, collaboration and application.
              </p>
            </div>
          </div>

          <div className="ce-content-grid">
            <section className="ce-content-card">
              <h2>
                <span>🔬</span> Practical exposure
              </h2>
              <ul>
                {profile.exposure.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="ce-content-card">
              <h2>
                <span>🏆</span> Activities and highlights to showcase
              </h2>
              <ul>
                {profile.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </div>

          <section className="ce-highlight-panel" style={{ marginTop: 17 }}>
            <p className="ce-eyebrow">STUDENT SUCCESS STORIES</p>
            <h2>Department achievements and student success</h2>
            <p>
              Discover examples of the projects, innovation activities,
              technical challenges and professional development opportunities
              that students can explore during their academic journey.
            </p>

            <div className="ce-achievement-notice">
              <span>ⓘ</span>
              <span>
                <strong>Demonstration content:</strong> The achievements and
                figures below are fictional sample data created to demonstrate
                the portal. They are not verified RNSIT achievements, awards or
                placement records.
              </span>
            </div>

            <div className="ce-achievement-grid">
              <article className="ce-achievement-card">
                <div className="ce-achievement-card-top">
                  <span className="ce-achievement-icon">🏆</span>
                  <span className="ce-demo-label">DEMO DATA</span>
                </div>
                <h3>Student Innovation Showcase</h3>
                <p>
                  A sample department showcase featuring student-developed
                  solutions, prototypes and practical applications. Example
                  focus: {profile.projects[0].title}.
                </p>
                <div className="ce-achievement-meta">
                  <strong>12 projects</strong>
                  <span>Illustrative count</span>
                </div>
              </article>

              <article className="ce-achievement-card">
                <div className="ce-achievement-card-top">
                  <span className="ce-achievement-icon">💡</span>
                  <span className="ce-demo-label">DEMO DATA</span>
                </div>
                <h3>Technical Challenge Participation</h3>
                <p>
                  A sample technical challenge where students collaborate, solve
                  discipline-related problems and present their ideas. Example
                  activity: {profile.highlights[1] || profile.highlights[0]}.
                </p>
                <div className="ce-achievement-meta">
                  <strong>8 teams</strong>
                  <span>Illustrative count</span>
                </div>
              </article>

              <article className="ce-achievement-card">
                <div className="ce-achievement-card-top">
                  <span className="ce-achievement-icon">🔬</span>
                  <span className="ce-demo-label">DEMO DATA</span>
                </div>
                <h3>Project and Research Exhibition</h3>
                <p>
                  A sample exhibition encouraging students to explore research
                  ideas, demonstrate prototypes and apply classroom knowledge to
                  practical problems. Example theme: {profile.projects[1].title}
                  .
                </p>
                <div className="ce-achievement-meta">
                  <strong>5 prototypes</strong>
                  <span>Illustrative count</span>
                </div>
              </article>

              <article className="ce-achievement-card">
                <div className="ce-achievement-card-top">
                  <span className="ce-achievement-icon">🎓</span>
                  <span className="ce-demo-label">DEMO DATA</span>
                </div>
                <h3>Career Readiness and Skill Development</h3>
                <p>
                  A sample student development initiative focused on technical
                  knowledge, communication, teamwork and professional
                  preparation. Example career direction: {profile.careers[0]}.
                </p>
                <div className="ce-achievement-meta">
                  <strong>40 participants</strong>
                  <span>Illustrative count</span>
                </div>
              </article>
            </div>

            <div className="ce-achievement-footer">
              All numbers and activities in these cards are fictional
              demonstration values. Replace them with approved institutional
              records before presenting the portal as an official source of
              achievements.
            </div>
          </section>

          <div className="ce-section-heading">
            <div>
              <p className="ce-eyebrow">LOOKING AHEAD</p>
              <h2>Where can this discipline take you?</h2>
              <p>
                Explore possible career directions and industries connected to
                the knowledge areas of this department.
              </p>
            </div>
          </div>

          <section className="ce-career-panel">
            <h2>Potential career pathways</h2>
            <p>
              These are examples of career directions. Actual opportunities
              depend on skills, experience, specialisation and industry needs.
            </p>
            <div className="ce-career-tags">
              {profile.careers.map((career) => (
                <span key={career}>{career}</span>
              ))}
            </div>

            <h2 style={{ marginTop: 25 }}>Related industries</h2>
            <div className="ce-career-tags">
              {profile.industries.map((industry) => (
                <span key={industry}>{industry}</span>
              ))}
            </div>
          </section>

          <section className="ce-closing">
            <div>
              <h2>Your journey starts with curiosity.</h2>
              <p>
                Explore the subjects, ask questions and learn more about the
                department before making your admission decision.
              </p>
            </div>
            <button
              type="button"
              className="ce-back"
              onClick={backToDepartments}
            >
              Explore other departments →
            </button>
          </section>
        </>
      )}
    </div>
  );
}
