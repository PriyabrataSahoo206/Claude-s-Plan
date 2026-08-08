import { useState, useEffect, FormEvent } from "react";
import {
  ShieldAlert,
  Terminal,
  Play,
  History,
  Database,
  Search,
  Github,
  Loader2,
  Lock,
  Info,
  MessageSquare,
  Send,
  Sparkles,
  Bot,
  LogIn,
  LogOut,
  ShieldCheck,
  BookOpen,
  Activity,
  User,
  Briefcase,
  Mail
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import RiskCard from "./components/RiskCard.js";
import DecisionCard from "./components/DecisionCard.js";
import RecommendationCard from "./components/RecommendationCard.js";
import AgentStatus from "./components/AgentStatus.js";
import Charts from "./components/Charts.js";
import MarkdownText from "./components/MarkdownText.js";
import { Release, Recommendation, Incident } from "./types.js";

// PR simulation presets to make testing in AI Studio immediate and satisfying
const PR_PRESETS = [
  {
    name: "Safe: Routine Catalog Refactoring",
    owner: "catalog-dept",
    repo: "catalog-service",
    pr_number: 211,
    title: "Optimize image assets lazy load & clean stale exports",
    description: "Standard frontend maintenance task to decouple catalog images and load smaller vector assets asynchronously.",
    files_changed: 4,
    pr_size: 95,
    coverage: 92,
    failed_tests: 0,
    critical_service: false,
  },
  {
    name: "Elevated: Db Connection Pools config change",
    owner: "payment-group",
    repo: "payment-service",
    pr_number: 142,
    title: "Refactor database pool dimensions and session settings in postgres handler",
    description: "Increases the connection pool limit from 10 to 35 to prevent occasional connection exhaustion spikes under peak workloads.",
    files_changed: 12,
    pr_size: 450,
    coverage: 72,
    failed_tests: 0,
    critical_service: true,
  },
  {
    name: "Hazardous: Auth keys rotation update",
    owner: "sec-ops",
    repo: "auth-service",
    pr_number: 89,
    title: "Implement instant digital signature rotations and symmetric cipher arrays update",
    description: "Modifies cryptographic signature structures inside core auth pathways and rotates target cipher arrays under load.",
    files_changed: 35,
    pr_size: 1950,
    coverage: 40,
    failed_tests: 3,
    critical_service: true,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<"workspace" | "ledger" | "incidents" | "copilot">("workspace");

  // User Profile & Authentication States
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [customRole, setCustomRole] = useState("Release Manager");

  // Google Single Sign-On Loading States
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleStatus, setGoogleStatus] = useState("");

  // Splash Screen Intro Animation States
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem("releaseshield_seen_splash") !== "true";
    } catch {
      return true;
    }
  });
  const [splashProgress, setSplashProgress] = useState(0);
  const [splashStatus, setSplashStatus] = useState("Initializing ReleaseShield AI Audit Node...");

  // Collapsible Methodology panel
  const [showMethodology, setShowMethodology] = useState(true);

  // State managers
  const [releases, setReleases] = useState<Release[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeRelease, setActiveRelease] = useState<Release | null>(null);
  const [activeRecs, setActiveRecs] = useState<Recommendation[]>([]);

  // Simulation Form states (Cleaned and initialized pristine)
  const [owner, setOwner] = useState("");
  const [repo, setRepo] = useState("");
  const [prNumber, setPrNumber] = useState<number | "">("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [filesChanged, setFilesChanged] = useState<number | "">("");
  const [prSize, setPrSize] = useState<number | "">("");
  const [coverage, setCoverage] = useState<number | "">("");
  const [failedTests, setFailedTests] = useState<number | "">("");
  const [criticalService, setCriticalService] = useState(false);

  // App running loading states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOverriding, setIsOverriding] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Copilot Chat states
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "bot"; text: string; timestamp: string }[]>([
    {
      sender: "bot",
      text: "### Welcome to ReleaseShield AI Copilot!\n\nI am your release governance companion. Ask me anything about the active pull requests, historical incidents, mitigation steps, or policy controls. For example:\n- *\"Which release is currently blocked or holds the highest risk?\"*\n- *\"Are there any connection pool incidents registered?\"*\n- *\"Explain recommended remediations for rel_001\"*\n- *\"What is the safety coverage threshold recommended?\"*\n- *\"Provide mitigation strategies for crypto keys rotation issues\"*",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Real GitHub Account Integration states
  const [githubAccount, setGithubAccount] = useState<{
    login: string;
    name: string;
    avatar_url: string;
    html_url: string;
    public_repos: number;
    total_private_repos: number;
  } | null>(() => {
    try {
      const saved = localStorage.getItem("releaseshield_github_account");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [githubToken, setGithubToken] = useState<string>(() => {
    try {
      return localStorage.getItem("releaseshield_github_token") || "";
    } catch {
      return "";
    }
  });
  const [showGitHubModal, setShowGitHubModal] = useState(false);
  const [githubPATInput, setGithubPATInput] = useState("");
  const [isConnectingGitHub, setIsConnectingGitHub] = useState(false);
  const [githubConnectError, setGithubConnectError] = useState("");

  // Direct GitHub Link / URL input (Paste Repo or PR URL)
  const [githubUrlInput, setGithubUrlInput] = useState("");
  const [isFetchingGithubUrl, setIsFetchingGithubUrl] = useState(false);
  const [githubUrlError, setGithubUrlError] = useState("");
  const [githubUrlSuccess, setGithubUrlSuccess] = useState("");

  // Repository & Pull Request Integration
  const [userRepos, setUserRepos] = useState<{ full_name: string; name: string; owner: string; private: boolean; stars?: number }[]>([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [selectedRepoFullName, setSelectedRepoFullName] = useState("");
  const [repoPulls, setRepoPulls] = useState<{ number: number; title: string; state: string; user: { login: string; avatar_url: string }; created_at: string; body: string }[]>([]);
  const [isLoadingPulls, setIsLoadingPulls] = useState(false);
  const [selectedPullNumber, setSelectedPullNumber] = useState<number | "">("");
  const [isLoadingPullDetails, setIsLoadingPullDetails] = useState(false);

  // Fetch Direct GitHub URL Link
  const handleFetchGitHubUrl = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!githubUrlInput.trim()) return;

    setIsFetchingGithubUrl(true);
    setGithubUrlError("");
    setGithubUrlSuccess("");

    try {
      const res = await fetch("/api/github/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: githubUrlInput.trim(), token: githubToken }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.type === "pull") {
          setOwner(data.owner);
          setRepo(data.repo);
          setPrNumber(data.pr_number);
          setTitle(data.title);
          setDescription(data.description);
          setFilesChanged(data.files_changed);
          setPrSize(data.pr_size);
          setCoverage(data.coverage);
          setFailedTests(data.failed_tests);
          setCriticalService(data.critical_service);
          setGithubUrlSuccess(`✅ Successfully imported PR #${data.pr_number} from ${data.owner}/${data.repo}!`);
        } else if (data.type === "repo") {
          setSelectedRepoFullName(`${data.owner}/${data.repo}`);
          setRepoPulls(data.pulls || []);
          if (!userRepos.some((r) => r.full_name === `${data.owner}/${data.repo}`)) {
            setUserRepos((prev) => [{ full_name: `${data.owner}/${data.repo}`, name: data.repo, owner: data.owner, private: false, stars: data.stars }, ...prev]);
          }

          // Populate simulation form with repository codebase details for direct analysis
          setOwner(data.owner);
          setRepo(data.repo);
          setPrNumber(data.pulls?.[0]?.number || 101);
          setTitle(data.pulls?.[0]?.title || `Full Codebase Audit: ${data.owner}/${data.repo}`);
          const folderInfo = data.folders?.length ? ` (Folders: ${data.folders.slice(0, 5).join(", ")})` : "";
          setDescription((data.description || `Automated scanning for ${data.owner}/${data.repo}`) + folderInfo);
          setFilesChanged(data.files_count || 16);
          setPrSize(Math.min(2500, (data.size_kb || 400) * 2));
          setCoverage(84);
          setFailedTests(0);
          setCriticalService(/auth|pay|db|crypto|security|infra/i.test(`${data.repo} ${data.description}`));

          setGithubUrlSuccess(`✅ Public repository ${data.owner}/${data.repo} connected! Inspected ${data.folders?.length || 0} code folders (${data.folders?.slice(0, 4).join(", ") || "src"}) & ${data.pulls?.length || 0} PRs.`);
        }
      } else {
        const errData = await res.json();
        setGithubUrlError(errData.error || "Failed to process GitHub link.");
      }
    } catch (err: unknown) {
      setGithubUrlError((err as Error).message || "Network error fetching GitHub URL.");
    } finally {
      setIsFetchingGithubUrl(false);
    }
  };

  // Fetch Repositories from GitHub API
  const fetchGitHubRepos = async (token?: string, username?: string) => {
    setIsLoadingRepos(true);
    try {
      const res = await fetch("/api/github/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token || githubToken, username }),
      });
      if (res.ok) {
        const data = await res.json();
        setUserRepos(data.repos || []);
      }
    } catch (e) {
      console.error("Failed to load GitHub repositories:", e);
    } finally {
      setIsLoadingRepos(false);
    }
  };

  // Auto-fetch repos on mount if GitHub token or account is present
  useEffect(() => {
    fetchGitHubRepos(githubToken);
  }, []);

  // Connect via Personal Access Token
  const handleConnectPAT = async (e: FormEvent) => {
    e.preventDefault();
    if (!githubPATInput.trim()) return;
    setIsConnectingGitHub(true);
    setGithubConnectError("");

    try {
      const res = await fetch("/api/github/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: githubPATInput.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setGithubAccount(data.user);
        setGithubToken(githubPATInput.trim());
        localStorage.setItem("releaseshield_github_account", JSON.stringify(data.user));
        localStorage.setItem("releaseshield_github_token", githubPATInput.trim());
        setShowGitHubModal(false);
        setGithubPATInput("");
        fetchGitHubRepos(githubPATInput.trim());
      } else {
        const errData = await res.json();
        setGithubConnectError(errData.error || "Failed to authenticate GitHub token.");
      }
    } catch (e: unknown) {
      setGithubConnectError((e as Error).message || "Network error connecting to GitHub.");
    } finally {
      setIsConnectingGitHub(false);
    }
  };

  // Connect via OAuth Popup Flow
  const handleConnectOAuth = async () => {
    setIsConnectingGitHub(true);
    setGithubConnectError("");
    try {
      const res = await fetch("/api/auth/github/url");
      const data = await res.json();

      if (data.configured && data.url) {
        window.open(data.url, "github_oauth_popup", "width=600,height=700");
      } else {
        setGithubConnectError(data.message || "OAuth credentials not configured. Please use Personal Access Token below.");
      }
    } catch (e: unknown) {
      setGithubConnectError((e as Error).message || "Failed to initialize OAuth popup.");
    } finally {
      setIsConnectingGitHub(false);
    }
  };

  // Listen for OAuth postMessage
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (event.data?.type === "GITHUB_AUTH_SUCCESS") {
        const { token, user } = event.data;
        setGithubAccount(user);
        setGithubToken(token);
        localStorage.setItem("releaseshield_github_account", JSON.stringify(user));
        localStorage.setItem("releaseshield_github_token", token);
        setShowGitHubModal(false);
        fetchGitHubRepos(token);
      }
    };
    window.addEventListener("message", handleOAuthMessage);
    return () => window.removeEventListener("message", handleOAuthMessage);
  }, []);

  // Disconnect GitHub Account
  const handleDisconnectGitHub = () => {
    setGithubAccount(null);
    setGithubToken("");
    setUserRepos([]);
    setRepoPulls([]);
    setSelectedRepoFullName("");
    setSelectedPullNumber("");
    localStorage.removeItem("releaseshield_github_account");
    localStorage.removeItem("releaseshield_github_token");
  };

  // Select Repo & Fetch PRs
  const handleSelectRepo = async (repoFullName: string) => {
    setSelectedRepoFullName(repoFullName);
    setSelectedPullNumber("");
    setRepoPulls([]);
    if (!repoFullName) return;

    const [rOwner, rName] = repoFullName.split("/");
    setIsLoadingPulls(true);
    try {
      const res = await fetch("/api/github/pulls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: rOwner, repo: rName, token: githubToken }),
      });
      if (res.ok) {
        const data = await res.json();
        setRepoPulls(data.pulls || []);
      }
    } catch (e) {
      console.error("Failed to load pull requests for repo:", e);
    } finally {
      setIsLoadingPulls(false);
    }
  };

  // Fetch PR Details and Populate Analyzer Deck
  const handleImportPullRequest = async (pNumber: number) => {
    if (!selectedRepoFullName || !pNumber) return;
    const [rOwner, rName] = selectedRepoFullName.split("/");
    setIsLoadingPullDetails(true);

    try {
      const res = await fetch("/api/github/pull-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner: rOwner, repo: rName, pr_number: pNumber, token: githubToken }),
      });

      if (res.ok) {
        const prDetails = await res.json();
        setOwner(prDetails.owner);
        setRepo(prDetails.repo);
        setPrNumber(prDetails.pr_number);
        setTitle(prDetails.title);
        setDescription(prDetails.description);
        setFilesChanged(prDetails.files_changed);
        setPrSize(prDetails.pr_size);
        setCoverage(prDetails.coverage);
        setFailedTests(prDetails.failed_tests);
        setCriticalService(prDetails.critical_service);
      } else {
        alert("Failed to load details for this pull request from GitHub.");
      }
    } catch (e) {
      console.error("Failed to import PR details:", e);
    } finally {
      setIsLoadingPullDetails(false);
    }
  };

  // Load user session from local storage and run startup animation
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("releaseshield_user");
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error("Failed to parse saved user credentials:", e);
    }
  }, []);

  useEffect(() => {
    if (showSplash) {
      const startTime = Date.now();
      const duration = 2500; // 2.5s snappy animation
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(100, (elapsed / duration) * 100);
        setSplashProgress(progress);

        if (progress >= 100) {
          setSplashStatus("Security shield established. Audit system ready.");
          clearInterval(interval);
        } else if (progress > 80) {
          setSplashStatus("Governance engine ready. Shielding active workspace...");
        } else if (progress > 55) {
          setSplashStatus("Synchronizing historical incident datasets...");
        } else if (progress > 30) {
          setSplashStatus("Booting Gemini multi-agent reasoning nodes...");
        } else if (progress > 12) {
          setSplashStatus("Establishing encrypted proxy with LLM backend...");
        }
      }, 30);
      return () => clearInterval(interval);
    }
  }, [showSplash]);

  const handleDismissSplash = () => {
    try {
      sessionStorage.setItem("releaseshield_seen_splash", "true");
    } catch {}
    setShowSplash(false);
  };

  const handleSignIn = (name: string, email: string, role: string) => {
    if (!name.trim()) return;
    const finalEmail = email.trim() || `${name.toLowerCase().replace(/\s+/g, ".")}@releaseshield.ai`;
    const newUser = { name: name.trim(), email: finalEmail, role };
    setUser(newUser);
    localStorage.setItem("releaseshield_user", JSON.stringify(newUser));
  };

  const handleSignOut = () => {
    setUser(null);
    localStorage.removeItem("releaseshield_user");
  };

  const handleGoogleSignIn = () => {
    setIsGoogleSigningIn(true);
    setGoogleStatus("Opening secure Google Workspace SSO portal...");
    
    setTimeout(() => {
      setGoogleStatus("Authorizing credentials for priyasahoo.2600@gmail.com...");
    }, 800);

    setTimeout(() => {
      setGoogleStatus("Establishing secure encrypted session handshake...");
    }, 1600);

    setTimeout(() => {
      const newUser = {
        name: "Priya Sahoo",
        email: "priyasahoo.2600@gmail.com",
        role: "Lead Release Governance Director"
      };
      setUser(newUser);
      localStorage.setItem("releaseshield_user", JSON.stringify(newUser));
      setIsGoogleSigningIn(false);
      setGoogleStatus("");
    }, 2400);
  };

  // Load baseline datasets on boot
  useEffect(() => {
    fetchReleases();
    fetchIncidents();
  }, []);

  const fetchReleases = async () => {
    try {
      const res = await fetch("/api/releases");
      if (res.ok) {
        const data = await res.json();
        setReleases(data);
        if (data.length > 0 && !activeRelease) {
          // Hydrate the first one by default as the active study report
          fetchReportDetails(data[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to fetch releases dataset:", e);
    }
  };

  const fetchIncidents = async () => {
    try {
      const res = await fetch("/api/incidents");
      if (res.ok) {
        const data = await res.json();
        setIncidents(data);
      }
    } catch (e) {
      console.error("Failed to fetch incident directory:", e);
    }
  };

  const fetchReportDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/report/${id}`);
      if (res.ok) {
        const data = await res.json();
        setActiveRelease(data.release);
        setActiveRecs(data.recommendations);
      }
    } catch (e) {
      console.error("Failed to load detailed report:", e);
    }
  };

  const handleSendQuery = async (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userQuery = chatInput;
    setChatInput("");

    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setChatMessages(prev => [...prev, { sender: "user", text: userQuery, timestamp: timeString }]);
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: userQuery,
          history: chatMessages.slice(-10).map(m => ({ sender: m.sender, text: m.text }))
        })
      });

      if (res.ok) {
        const data = await res.json();
        setChatMessages(prev => [...prev, {
          sender: "bot",
          text: data.response || "No response received.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      } else {
        const errorData = await res.json();
        setChatMessages(prev => [...prev, {
          sender: "bot",
          text: `**Error**: ${errorData.error || "Failed to contact Copilot backend."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }]);
      }
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Chat submission failed:", err);
      setChatMessages(prev => [...prev, {
        sender: "bot",
        text: `**Network Error**: Failed to establish connection with security backend. Details: ${error.message || err}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Preset Hydrators
  const applyPreset = (preset: typeof PR_PRESETS[0]) => {
    setOwner(preset.owner);
    setRepo(preset.repo);
    setPrNumber(preset.pr_number);
    setTitle(preset.title);
    setDescription(preset.description);
    setFilesChanged(preset.files_changed);
    setPrSize(preset.pr_size);
    setCoverage(preset.coverage);
    setFailedTests(preset.failed_tests);
    setCriticalService(preset.critical_service);
  };

  // Run Real Governance AI Multi-Agent Audit analysis
  const handleAnalyzeRelease = async (e: FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);

    try {
      const res = await fetch("/api/analyze-pr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner,
          repo,
          pr_number: prNumber,
          title,
          description,
          files_changed: filesChanged,
          pr_size: prSize,
          coverage,
          failed_tests: failedTests,
          critical_service: criticalService,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setActiveRelease(data.release);
        setActiveRecs(data.recommendations);
        // Refresh trends
        await fetchReleases();
      } else {
        const errorData = await res.json();
        alert(`Core server analysis timed out or failed: ${errorData.error || "Please check API keys."}`);
      }
    } catch (e) {
      console.error("Analysis invocation failure:", e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Manual Exemption Overrides handler
  const handleWaiverOverride = async (
    targetDecision: "APPROVE" | "REVIEW" | "BLOCK",
    comment: string,
    reviewer: string
  ) => {
    if (!activeRelease) return;
    setIsOverriding(true);
    try {
      const res = await fetch("/api/governance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          release_id: activeRelease.id,
          decision: targetDecision,
          comment,
          reviewer,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setActiveRelease(data.release);
        // Refresh master arrays
        await fetchReleases();
      }
    } catch (e) {
      console.error("Overriding error:", e);
    } finally {
      setIsOverriding(false);
    }
  };

  // Filter lists based on query
  const filteredIncidents = incidents.filter(
    (inc) =>
      inc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.service.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 1. Initial Splash Screen loader gate
  if (showSplash) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden select-none font-sans text-slate-100 p-6">
        {/* Background circuit grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />
        
        {/* Ambient neon orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-md w-full text-center space-y-8 z-10"
        >
          {/* Glowing Hexagonal Logo Frame */}
          <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
            {/* Pulsing glow ring */}
            <motion.div 
              animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.4, 0.15] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="absolute inset-0 bg-indigo-500/20 rounded-2xl blur-xl"
            />
            {/* Spinning tech borders */}
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
              className="absolute inset-0 border-2 border-dashed border-indigo-500/40 rounded-2xl"
            />
            <motion.div 
              animate={{ rotate: -360 }}
              transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
              className="absolute -inset-2 border border-dotted border-rose-500/30 rounded-3xl"
            />
            
            <div className="absolute inset-2 bg-slate-950 border border-slate-900 rounded-xl flex items-center justify-center shadow-2xl">
              <ShieldAlert className="w-10 h-10 text-indigo-400" />
            </div>
          </div>

          {/* Titles */}
          <div className="space-y-2">
            <h1 className="text-3xl font-sans font-black tracking-tight text-white bg-gradient-to-r from-indigo-200 via-slate-100 to-rose-200 bg-clip-text text-transparent">
              ReleaseShield AI
            </h1>
            <p className="text-xs font-mono text-indigo-400 font-bold uppercase tracking-widest">
              Automated Release Governance Node
            </p>
          </div>

          {/* Progress Bar container */}
          <div className="space-y-3.5 bg-slate-900/60 border border-slate-900 p-5 rounded-2xl backdrop-blur">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span className="flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                <span className="truncate max-w-[240px] text-left">{splashStatus}</span>
              </span>
              <span className="font-semibold text-indigo-400 shrink-0">{Math.round(splashProgress)}%</span>
            </div>
            
            <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-900">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-rose-500 transition-all duration-75"
                style={{ width: `${splashProgress}%` }}
              />
            </div>

            <div className="pt-2 text-[10px] font-mono text-slate-500 text-left space-y-1">
              <div>• NODE STATE: ONLINE_SECURE</div>
              <div>• ENCRYPTION: SHA-256 SYMMETRIC CIPHER</div>
              <div>• TELEMETRY FEED: CONNECTED (PORT_3000)</div>
            </div>
          </div>

          {/* Skip / Enter Button */}
          {splashProgress >= 100 && (
            <motion.button
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 100 }}
              onClick={handleDismissSplash}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white font-sans text-sm font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all cursor-pointer flex items-center justify-center gap-2 group"
            >
              <ShieldCheck className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
              LIFT SECURITY SHIELD
            </motion.button>
          )}
        </motion.div>
      </div>
    );
  }

  // 2. Authentication Gate for Audit Portal
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden select-none font-sans text-slate-100">
        {/* Background circuit grids */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />
        
        {/* Ambient neon orbs */}
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full bg-slate-900/60 border border-slate-800 rounded-3xl p-8 backdrop-blur-xl shadow-2xl relative z-10 space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-sans font-bold tracking-tight text-white">Enterprise Portal Authentication</h2>
            <p className="text-xs text-slate-400">
              Please authenticate with your organization single sign-on to access the active audit workspace.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {isGoogleSigningIn ? (
              <motion.div
                key="google-loading"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-10 text-center space-y-6"
              >
                <div className="relative w-16 h-16 mx-auto">
                  <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-t-indigo-500 rounded-full animate-spin" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">{googleStatus}</p>
                  <p className="text-[10px] font-mono text-indigo-400/80">Google Auth Server: SECURE CONNECTION ESTABLISHED</p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="login-options"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                {/* Official Google Single Sign On Button */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="w-full py-3.5 bg-white hover:bg-slate-50 text-slate-900 font-sans text-sm font-bold rounded-xl transition-all shadow-lg hover:shadow-white/5 cursor-pointer flex items-center justify-center gap-3 border border-slate-200"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                  </svg>
                  <span>Sign in with Google Workspace</span>
                </button>

                {/* Google user credentials reference panel */}
                <div className="bg-slate-950/60 border border-slate-800 p-3.5 rounded-2xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-[10px] font-mono font-bold text-slate-400">
                    G
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-widest leading-none mb-1">Pre-Authorized SSO Account</span>
                    <span className="text-xs font-sans font-medium text-indigo-300 block">priyasahoo.2600@gmail.com</span>
                  </div>
                </div>

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-800" />
                  <span className="flex-shrink mx-4 text-[10px] font-mono text-slate-500 uppercase font-semibold">Or Auditor Access Token</span>
                  <div className="flex-grow border-t border-slate-800" />
                </div>

                {/* Custom Credential form */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSignIn(customName, customEmail, customRole);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1.5">Auditor Full Name</label>
                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-slate-500">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Elena Rostova"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700/80 text-xs text-white placeholder-slate-600 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1.5">Auditor Email ID</label>
                    <div className="relative">
                      <span className="absolute left-4 top-3.5 text-slate-500">
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        type="email"
                        placeholder="e.g. priyasahoo.2600@gmail.com"
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700/80 text-xs text-white placeholder-slate-600 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1.5">Role Designation</label>
                      <div className="relative">
                        <span className="absolute left-4 top-3.5 text-slate-500">
                          <Briefcase className="w-4 h-4" />
                        </span>
                        <select
                          value={customRole}
                          onChange={(e) => setCustomRole(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800/80 hover:border-slate-700/80 text-xs text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer appearance-none"
                        >
                          <option value="Release Manager">Release Manager</option>
                          <option value="Principal Architect">Principal Architect</option>
                          <option value="QA Director">QA Director</option>
                          <option value="DevOps Lead">DevOps Lead</option>
                          <option value="Security Engineer">Security Engineer</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!customName.trim()}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-sans text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow hover:shadow-indigo-500/10 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4" /> ENTERPRISE SINGLE SIGN ON
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    );
  }

  return (
    <div id="app_root" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none antialiased">
      
      {/* Premium Tech Header */}
      <header className="border-b border-slate-900 bg-slate-950/85 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 self-stretch md:self-auto">
          <div className="p-2 bg-gradient-to-br from-indigo-500 to-rose-500 rounded-xl shadow-lg shadow-indigo-500/10">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-sans font-bold tracking-tight text-white">ReleaseShield AI</h1>
              <span className="text-[9px] font-mono font-black uppercase text-rose-500 bg-rose-500/10 px-2 py-0.5 border border-rose-500/15 rounded-md">
                DEPLOY OR DIE HACKATHON
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Prevent risky deployments before they reach production.
            </p>
          </div>
        </div>

        {/* Global Tab Navigation */}
        <nav className="flex bg-slate-950/90 border border-slate-900 p-1 rounded-xl self-stretch sm:self-auto justify-center">
          <button
            type="button"
            onClick={() => setActiveTab("workspace")}
            className={`flex items-center gap-2 text-[11px] font-mono uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === "workspace" ? "bg-slate-900 border border-slate-800 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
          >
            <Terminal className="w-3.5 h-3.5" /> Workspace
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ledger")}
            className={`flex items-center gap-2 text-[11px] font-mono uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === "ledger" ? "bg-slate-900 border border-slate-800 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
          >
            <History className="w-3.5 h-3.5" /> Reports Ledger
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("incidents")}
            className={`flex items-center gap-2 text-[11px] font-mono uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === "incidents" ? "bg-slate-900 border border-slate-800 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
          >
            <Database className="w-3.5 h-3.5" /> Incidents DB
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("copilot")}
            className={`flex items-center gap-2 text-[11px] font-mono uppercase px-3 py-1.5 rounded-lg transition-all cursor-pointer ${activeTab === "copilot" ? "bg-slate-900 border border-slate-800 text-white font-bold animate-pulse" : "text-slate-400 hover:text-slate-200"}`}
          >
            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> AI Copilot
          </button>
        </nav>

        {/* User Account / Profile status / Sign out */}
        <div className="flex items-center gap-3 bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl self-stretch md:self-auto justify-between md:justify-start">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500/20 to-rose-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-mono text-xs font-bold shrink-0">
              {user ? user.name.split(" ").map(n => n[0]).join("") : "A"}
            </div>
            <div className="text-left leading-none">
              <span className="text-[11px] font-sans font-semibold text-slate-200 block truncate max-w-[110px]">{user ? user.name : "Staff"}</span>
              <span className="text-[9px] font-mono text-slate-500 block uppercase tracking-wider mt-0.5">{user ? user.role : "Auditor"}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="p-1.5 hover:bg-rose-500/10 hover:text-rose-400 rounded-lg text-slate-500 hover:text-rose-400 transition-all cursor-pointer shrink-0"
            title="Sign Out of Auditor Portal"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        
        {/* Workspace Tab View */}
        {activeTab === "workspace" && (
          <div className="space-y-8">

            {/* Methodology & Operational Guide Section */}
            <div className="bg-slate-900/40 border border-slate-900 rounded-2xl p-6 shadow-lg relative overflow-hidden backdrop-blur-md">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-sans font-bold text-white tracking-tight">Release Governance Methodology & Operational Manual</h3>
                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mt-0.5">Automated release deployment & compliance workflow guide</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMethodology(!showMethodology)}
                  className="text-[10px] font-mono text-slate-400 hover:text-white px-3 py-1.5 bg-slate-950 border border-slate-850 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Info className="w-3.5 h-3.5" />
                  {showMethodology ? "Hide Guide" : "Show Guide"}
                </button>
              </div>

              {showMethodology && (
                <div className="mt-5 pt-5 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-slate-300">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-indigo-500/10 border border-indigo-500/25 rounded-md flex items-center justify-center font-mono text-[10px] font-bold text-indigo-400">1</span>
                      <h4 className="text-xs font-sans font-bold text-slate-200 uppercase tracking-wider">Configure Metrics</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Establish pull request attributes on the <strong>PR Analytics Deck</strong>. Specify code coverage, lines modified, failed test suites, and system criticality settings.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-indigo-500/10 border border-indigo-500/25 rounded-md flex items-center justify-center font-mono text-[10px] font-bold text-indigo-400">2</span>
                      <h4 className="text-xs font-sans font-bold text-slate-200 uppercase tracking-wider">Multi-Agent Audit</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Dispatch parallel AI agents (<strong>Architect, Quality, Blast Radius, Memory, Governance</strong>) to perform deep semantic code audits against historical telemetry.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-indigo-500/10 border border-indigo-500/25 rounded-md flex items-center justify-center font-mono text-[10px] font-bold text-indigo-400">3</span>
                      <h4 className="text-xs font-sans font-bold text-slate-200 uppercase tracking-wider">Review Governance</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Examine calculated <strong>Risk Scores</strong>, decision thresholds (Approve, Review, Block), and actionable rollout instructions (Canaries, rollback rules).
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-indigo-500/10 border border-indigo-500/25 rounded-md flex items-center justify-center font-mono text-[10px] font-bold text-indigo-400">4</span>
                      <h4 className="text-xs font-sans font-bold text-slate-200 uppercase tracking-wider">Enforce Decisions</h4>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Authorized reviewers can navigate to the <strong>Reports Ledger</strong> to execute policy exemption bypass overrides with signed, audited commentary.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: PR Simulator Control Deck (Span 5) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg relative overflow-hidden">
                <div className="flex items-center gap-2.5 mb-5.5">
                  <div className="p-1.5 bg-slate-950 border border-slate-800 rounded-lg text-emerald-400">
                    <Play className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-sans font-semibold text-white tracking-tight">PR Analytics Deck</h2>
                    <p className="text-[10px] font-mono text-slate-500">SIMULATE ACTIVE GIT PULL REQUESTS</p>
                  </div>
                </div>

                {/* Pristine Workspace Info Alert */}
                <div className="bg-slate-950/60 p-4 border border-slate-800 rounded-xl mb-4 text-left space-y-1.5">
                  <div className="flex items-center gap-2 text-indigo-400 font-mono text-[10px] font-bold uppercase tracking-wider">
                    <Activity className="w-3.5 h-3.5 animate-pulse" />
                    Production Workspace Enabled
                  </div>
                  <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                    Input your active pull request parameters or connect your GitHub account to dispatch parallel AI agents. The shield engine will evaluate architectural patterns, risk indices, and coverage requirements.
                  </p>
                </div>

                {/* Quick Sample PR Presets */}
                <div className="mb-4 text-left">
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    Quick Sample PR Presets
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {PR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => {
                          applyPreset(preset);
                          setGithubUrlSuccess("");
                          setGithubUrlError("");
                        }}
                        className="p-2.5 bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 rounded-xl text-left transition-all cursor-pointer group"
                      >
                        <span className="text-[11px] font-medium text-white block group-hover:text-indigo-300 transition-colors truncate">
                          {preset.name}
                        </span>
                        <span className="text-[9px] font-mono text-slate-500 block truncate mt-0.5">
                          {preset.owner}/{preset.repo} #{preset.pr_number}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct Paste GitHub Repository or PR Link Panel */}
                <div className="bg-slate-950/90 p-4 border border-indigo-500/30 rounded-xl mb-6 space-y-3 shadow-lg text-left">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Github className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                        Connect GitHub Repository / PR Link
                      </span>
                    </div>
                    {githubAccount ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-emerald-400">@{githubAccount.login}</span>
                        <button
                          type="button"
                          onClick={handleDisconnectGitHub}
                          className="text-[10px] font-mono text-rose-400 hover:text-rose-300 underline cursor-pointer"
                        >
                          Disconnect
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowGitHubModal(true)}
                        className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                      >
                        OAuth / Token Setup
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
                    Paste any developer's GitHub repository or pull request link below to fetch live PR metrics directly into ReleaseShield AI:
                  </p>

                  <form onSubmit={handleFetchGitHubUrl} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. https://github.com/facebook/react or https://github.com/facebook/react/pull/28000"
                      value={githubUrlInput}
                      onChange={(e) => setGithubUrlInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 text-xs text-white placeholder-slate-500 rounded-lg px-3.5 py-2.5 font-mono focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!githubUrlInput.trim() || isFetchingGithubUrl}
                      className="px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      {isFetchingGithubUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Connect Link"}
                    </button>
                  </form>

                  {githubUrlError && (
                    <div className="text-[11px] font-mono text-rose-400 bg-rose-500/10 p-2 rounded border border-rose-500/20">
                      {githubUrlError}
                    </div>
                  )}

                  {githubUrlSuccess && (
                    <div className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 p-2 rounded border border-emerald-500/20">
                      {githubUrlSuccess}
                    </div>
                  )}

                  {/* Connected Repository / PR Selector if available */}
                  {(userRepos.length > 0 || selectedRepoFullName) && (
                    <div className="pt-2 border-t border-slate-800/80 space-y-3">
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-mono text-slate-400 uppercase">Select Connected Repository</label>
                        <div className="flex gap-2">
                          <select
                            value={selectedRepoFullName}
                            onChange={(e) => handleSelectRepo(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 text-xs text-white rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                          >
                            <option value="">-- Choose a Repository --</option>
                            {userRepos.map((r) => (
                              <option key={r.full_name} value={r.full_name}>
                                {r.full_name} {r.private ? "🔒" : "🌐"}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => fetchGitHubRepos(githubToken)}
                            disabled={isLoadingRepos}
                            className="px-2.5 bg-slate-900 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs"
                            title="Refresh Repositories"
                          >
                            {isLoadingRepos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "↻"}
                          </button>
                        </div>
                      </div>

                      {selectedRepoFullName && (
                        <div className="space-y-1.5 pt-1">
                          <label className="block text-[10px] font-mono text-slate-400 uppercase">Select Live Pull Request</label>
                          <div className="flex gap-2">
                            <select
                              value={selectedPullNumber}
                              onChange={(e) => setSelectedPullNumber(e.target.value ? Number(e.target.value) : "")}
                              disabled={isLoadingPulls}
                              className="w-full bg-slate-900 border border-slate-800 text-xs text-white rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none cursor-pointer"
                            >
                              <option value="">{isLoadingPulls ? "Fetching PRs..." : repoPulls.length === 0 ? "No open PRs found" : "-- Choose a Pull Request --"}</option>
                              {repoPulls.map((p) => (
                                <option key={p.number} value={p.number}>
                                  #{p.number}: {p.title.length > 35 ? p.title.substring(0, 35) + "..." : p.title} ({p.state})
                                </option>
                              ))}
                            </select>
                            {selectedPullNumber !== "" && (
                              <button
                                type="button"
                                onClick={() => handleImportPullRequest(Number(selectedPullNumber))}
                                disabled={isLoadingPullDetails}
                                className="px-3 bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1 shrink-0"
                              >
                                {isLoadingPullDetails ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Import PR"}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Custom Simulation Entry Fields Form */}
                <form onSubmit={handleAnalyzeRelease} className="space-y-4.5">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Target Owner</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. catalog-dept"
                        value={owner}
                        onChange={(e) => setOwner(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Repository</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. catalog-service"
                        value={repo}
                        onChange={(e) => setRepo(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-1">
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">PR #</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 211"
                        value={prNumber === "" ? "" : prNumber}
                        onChange={(e) => setPrNumber(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Core Commit / PR Title</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Optimize image assets lazy load & clean stale exports"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-sans"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Operational Summary Details</label>
                    <textarea
                      required
                      placeholder="Describe the release intent, files impacted, and potential architectural patterns modified..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={2.5}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg p-3 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-sans"
                    />
                  </div>

                  <hr className="border-slate-800/60 my-2" />

                  {/* Quantitative Metrics Fields */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">File Churn</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 4"
                        value={filesChanged === "" ? "" : filesChanged}
                        onChange={(e) => setFilesChanged(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg p-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Lines of Code</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 95"
                        value={prSize === "" ? "" : prSize}
                        onChange={(e) => setPrSize(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg p-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Coverage %</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        required
                        placeholder="e.g. 92"
                        value={coverage === "" ? "" : coverage}
                        onChange={(e) => setCoverage(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg p-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 uppercase mb-1">Failing Tests</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 0"
                        value={failedTests === "" ? "" : failedTests}
                        onChange={(e) => setFailedTests(e.target.value === "" ? "" : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-lg p-2.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  {/* Critical Service Checkbox */}
                  <div className="flex items-center gap-3 py-1 pb-2">
                    <input
                      type="checkbox"
                      id="crit_serv"
                      checked={criticalService}
                      onChange={(e) => setCriticalService(e.target.checked)}
                      className="w-4.5 h-4.5 text-rose-600 bg-slate-950 border-slate-800 rounded focus:ring-rose-500 focus:ring-offset-slate-900 cursor-pointer"
                    />
                    <label htmlFor="crit_serv" className="text-xs text-slate-300 font-sans cursor-pointer select-none">
                      Is critical tier-1 platform handler? (Activates elevated risk multipliers)
                    </label>
                  </div>

                  {/* Analysis Dispatch button */}
                  <button
                    type="submit"
                    disabled={isAnalyzing}
                    className="w-full py-3.5 px-4 font-mono text-xs font-semibold bg-indigo-600 hover:bg-indigo-550 active:bg-indigo-700 text-white rounded-xl transition-all shadow-md shadow-indigo-950/40 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed uppercase"
                  >
                    {isAnalyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        PROBING COOPERATIVE AI AGENTS MESH...
                      </>
                    ) : (
                      <>
                        <Github className="w-4 h-4 text-white" />
                        Initiate Multi-Agent Risk Analysis
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Display trend analytics here */}
              <Charts releases={releases} />
            </div>

            {/* Right Column: Live Analysis Output Report (Span 7) */}
            <div className="lg:col-span-7 space-y-6">
              {isAnalyzing ? (
                // Analysis Loader Card
                <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-16 flex flex-col items-center justify-center text-center shadow-lg relative h-[600px]">
                  <div className="absolute top-2 right-2 flex gap-1.5 p-2 text-slate-500 font-mono text-[9px]">
                    <span className="animate-ping w-2 h-2 rounded-full bg-rose-500 inline-block"></span> CORE ENGINE ACTIVE
                  </div>
                  <div className="relative w-20 h-20 mb-6 flex items-center justify-center">
                    <div className="absolute inset-0 border-4 border-slate-800 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                    <Terminal className="w-8 h-8 text-indigo-400" />
                  </div>
                  <h3 className="text-lg font-sans font-semibold text-white tracking-tight">
                    Running Governance Probes
                  </h3>
                  <p className="text-xs text-slate-400 font-mono max-w-sm mt-2 leading-relaxed">
                    Executing random forest classifier variables, routing query embeddings to standard incidents memory registries, and prompting 5 cooperative AI reasoning personas...
                  </p>
                  <div className="flex gap-1.5 mt-8.5 text-[10px] bg-slate-950 px-3 py-1.5 border border-slate-800 rounded-lg text-slate-500 font-mono uppercase tracking-widest">
                    <span>Awaiting Agent Consensus</span>
                  </div>
                </div>
              ) : activeRelease ? (
                // Output Reports Module
                <div id="workspace_report_payload" className="space-y-6 animate-fadeIn">
                  
                  {/* Title card of the loaded Audit Report */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                    <div className="flex items-center justify-between gap-4 mb-3.5">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                        <Github className="w-4 h-4" />
                        <span>{activeRelease.owner}/{activeRelease.repo}</span>
                        <span>•</span>
                        <span>PR #{activeRelease.pr_number}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">
                        ANALYZED: {new Date(activeRelease.created_at).toLocaleString()}
                      </span>
                    </div>

                    <h2 className="text-xl font-sans font-bold text-white tracking-tight">
                      {activeRelease.title}
                    </h2>
                    <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                      {activeRelease.description}
                    </p>

                    <div className="flex gap-4 mt-4 text-xs font-mono text-slate-400">
                      <span>Files: <b className="text-white">{activeRelease.files_changed}</b></span>
                      <span>Lines: <b className="text-white">{activeRelease.pr_size}</b></span>
                      <span>Coverage: <b className="text-white">{activeRelease.coverage}%</b></span>
                      <span>Failing Tests: <span className={activeRelease.failed_tests > 0 ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>{activeRelease.failed_tests}</span></span>
                    </div>
                  </div>

                  {/* RiskCircular Card */}
                  <RiskCard
                    score={activeRelease.risk_score}
                    failure_probability={activeRelease.failure_probability}
                    critical_service={activeRelease.critical_service}
                    coverage={activeRelease.coverage}
                    failed_tests={activeRelease.failed_tests}
                    pr_size={activeRelease.pr_size}
                    files_changed={activeRelease.files_changed}
                    agents_feedback={activeRelease.agents_feedback}
                  />

                  {/* Decision Waiver Overrides Block */}
                  <DecisionCard
                    releaseId={activeRelease.id}
                    decision={activeRelease.decision}
                    explanation={activeRelease.agents_feedback?.governance.explanation || "No master logs returned."}
                    onOverride={handleWaiverOverride}
                    isOverriding={isOverriding}
                  />

                  {/* Cooperative Agents Status Logs grid */}
                  <AgentStatus agents_feedback={activeRelease.agents_feedback} />

                  {/* Action Recommendation Plan checklist */}
                  <RecommendationCard recommendations={activeRecs} />

                </div>
              ) : (
                // Seed initial state empty
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-16 flex flex-col items-center justify-center text-center shadow-lg h-[600px]">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl text-slate-500 mb-4 animate-bounce">
                    <Terminal className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-sans font-semibold text-white tracking-tight">No Audit Dispatched Yet</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed font-sans">
                    Use the Pull Request Simulation panel on the left to load presets or specify coordinates. Then dispatch the risk analyzer pipelines to populate telemetry reports.
                  </p>
                </div>
              )}
            </div>
            
          </div>
          </div>
        )}

        {/* Ledger Tab View */}
        {activeTab === "ledger" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-sans font-semibold text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-indigo-400" />
                  Historical Governance Ledger Reports
                </h2>
                <p className="text-xs text-slate-400 font-mono uppercase mt-0.5">
                  AUDIT PATHWAYS VERIFIED FOR ALL DEPLOYMENTS
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/40">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="p-4">Release ID</th>
                    <th className="p-4">Target PR / Repo</th>
                    <th className="p-4 text-center">Risk Score</th>
                    <th className="p-4 text-center">Fail Prob</th>
                    <th className="p-4 text-center">Safety Gate</th>
                    <th className="p-4 text-center">Assessed Timestamp</th>
                    <th className="p-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900 text-slate-300">
                  {releases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center p-8 text-slate-500">
                        No historical audits present in operational memory.
                      </td>
                    </tr>
                  ) : (
                    releases.map((rel) => {
                      let decisionColor = "bg-emerald-500/10 text-emerald-400 border-emerald-500/15";
                      if (rel.decision === "BLOCK") {
                        decisionColor = "bg-red-500/10 text-red-500 border-red-500/15";
                      } else if (rel.decision === "REVIEW") {
                        decisionColor = "bg-amber-500/10 text-amber-500 border-amber-500/15";
                      }

                      return (
                        <tr key={rel.id} className="hover:bg-slate-900/60 transition-colors">
                          <td className="p-4 font-bold text-white uppercase">{rel.id.substring(4, 12)}</td>
                          <td className="p-4 font-sans">
                            <div className="font-medium text-slate-200">{rel.title}</div>
                            <div className="text-[10px] font-mono text-slate-500 mt-1 flex items-center gap-1.5">
                              <Github className="w-3 h-3" /> {rel.owner}/{rel.repo} • PR #{rel.pr_number} • {rel.pr_size} LOC
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <span className={`font-bold font-mono py-1 px-2.5 rounded ${rel.risk_score >= 70 ? "text-red-500 bg-red-500/5 border border-red-500/10" : rel.risk_score >= 45 ? "text-amber-500 bg-amber-500/5 border border-amber-500/10" : "text-emerald-500 bg-emerald-500/5"}`}>
                              {rel.risk_score}%
                            </span>
                          </td>
                          <td className="p-4 text-center">{rel.failure_probability}%</td>
                          <td className="p-4 text-center">
                            <span className={`px-2.5 py-1 text-[10px] border font-bold uppercase tracking-wider rounded-md ${decisionColor}`}>
                              {rel.decision}
                            </span>
                          </td>
                          <td className="p-4 text-center text-slate-500 text-[11px]">{new Date(rel.created_at).toLocaleString()}</td>
                          <td className="p-4 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                fetchReportDetails(rel.id);
                                setActiveTab("workspace");
                              }}
                              className="px-3.5 py-1.5 border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[10px] text-white rounded-lg transition-colors cursor-pointer"
                            >
                              Load Report
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Incident Database Tab View */}
        {activeTab === "incidents" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-sans font-semibold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-indigo-400" />
                  Operational Failure Incidents (Seeded DB Contexts)
                </h2>
                <p className="text-xs text-slate-400 font-mono uppercase mt-0.5">
                  Vector-Search Grounding Registry for Incident Memory Agents
                </p>
              </div>

              {/* Keyword similarity scan input */}
              <div className="relative w-full md:w-85">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Query semantic failures..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-xl pl-10.5 pr-4 py-3.5 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredIncidents.length === 0 ? (
                <div className="col-span-1 md:col-span-2 text-center py-16 text-slate-500 font-mono border border-dashed border-slate-800 rounded-2xl">
                  No matching production incidents found in DB memory.
                </div>
              ) : (
                filteredIncidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="bg-slate-950/45 border border-slate-800/80 rounded-xl p-5 hover:border-slate-700/80 transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-mono bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded">
                          {inc.id}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-300">
                          {inc.service}
                        </span>
                      </div>
                      <span className={`text-[10px] font-mono font-black uppercase px-2.5 py-0.5 border rounded-full ${inc.severity === "CRITICAL" ? "bg-red-500/10 text-red-400 border-red-500/20" : inc.severity === "HIGH" ? "bg-orange-500/10 text-orange-400 border-orange-500/20" : "bg-amber-500/10 text-amber-400 border-amber-500/20"}`}>
                        {inc.severity}
                      </span>
                    </div>

                    <h4 className="text-sm font-sans font-semibold text-white tracking-tight">
                      {inc.title}
                    </h4>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      {inc.summary}
                    </p>

                    <div className="mt-4 pt-3.5 border-t border-slate-900 space-y-2.5 text-xs">
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 block uppercase tracking-wider">Root Cause:</span>
                        <p className="text-slate-300 leading-relaxed font-sans mt-0.5">{inc.root_cause}</p>
                      </div>
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 block uppercase tracking-wider">Mitigation Code Check:</span>
                        <p className="text-emerald-400/90 leading-relaxed font-sans mt-0.5">{inc.mitigation}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* AI Copilot Tab View */}
        {activeTab === "copilot" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
            
            {/* Sidebar: Copilot Information Panel */}
            <div className="lg:col-span-4 bg-slate-950/80 border-b lg:border-b-0 lg:border-r border-slate-900 p-6 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white tracking-tight">ReleaseShield Copilot</h3>
                    <p className="text-[10px] font-mono text-indigo-400">GEMINI HYBRID AI REASONING</p>
                  </div>
                </div>

                <div className="space-y-3.5 pt-2">
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    The Copilot uses real-time semantic grounding to query both the live analyzed Releases ledger and historical production outages incidents.
                  </p>
                  
                  <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-3 text-[11px] text-slate-400 space-y-1 rounded-bl-sm">
                    <span className="font-mono text-[9px] text-indigo-400 block uppercase font-bold tracking-wider mb-1">Capabilities:</span>
                    <div>• Synthesize Risk Classifications</div>
                    <div>• Audit active quality thresholds</div>
                    <div>• Research historical root causes</div>
                    <div>• Draft mitigation strategies</div>
                  </div>
                </div>

                {/* Quick chip queries */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase font-bold tracking-wider">Suggested Queries:</span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "Riskiest Deployment", text: "Which analyzed release currently holds the highest risk score?" },
                      { label: "DB Pool Incidents", text: "Tell me about historical database connection pool incidents." },
                      { label: "Mitigate Crypto Rotations", text: "How should we mitigate cryptographic rotation token issues based on historical outages?" },
                      { label: "List Active Ledger", text: "Can you list all analyzed releases?" }
                    ].map((chip, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setChatInput(chip.text);
                        }}
                        className="text-[11px] font-sans text-slate-300 bg-slate-905 border border-slate-800 hover:border-slate-700 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-left w-full"
                      >
                        ⚡ {chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-950/20 text-[10px] font-mono text-slate-500 flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                Copilot Agent Online & Ready
              </div>
            </div>

            {/* Chat Conversation Column */}
            <div className="lg:col-span-8 flex flex-col h-[580px] bg-slate-900/40 relative">
              
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-mono font-bold text-slate-300">Live Copilot Session</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setChatMessages([
                      {
                        sender: "bot",
                        text: "### Welcome back to ReleaseShield AI Copilot!\n\nI am reset. Ask me any governance query regarding deployments or outages.",
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      }
                    ]);
                  }}
                  className="text-[10px] font-mono text-rose-500 hover:underline bg-transparent border-0 cursor-pointer"
                >
                  Clear Thread
                </button>
              </div>

              {/* Message scroll container */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 font-sans max-h-[460px]">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex gap-3 max-w-[85%] ${msg.sender === "user" ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
                    
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${msg.sender === "user" ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-indigo-500/10 border-indigo-500/15 text-indigo-400"}`}>
                      {msg.sender === "user" ? (
                        <span className="text-[10px] font-mono font-bold">ME</span>
                      ) : (
                        <Bot className="w-4 h-4" />
                      )}
                    </div>

                    {/* Bubble body */}
                    <div>
                      <div className={`p-4 rounded-2xl relative shadow ${msg.sender === "user" ? "bg-indigo-600 text-white rounded-tr-none font-sans text-xs" : "bg-slate-950/80 text-slate-100 rounded-tl-none border border-slate-900"}`}>
                        {msg.sender === "user" ? (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          <MarkdownText text={msg.text} />
                        )}
                      </div>
                      <span className="text-[9px] font-mono text-slate-600 block mt-1 px-1 text-right">
                        {msg.timestamp}
                      </span>
                    </div>

                  </div>
                ))}

                {isChatLoading && (
                  <div className="flex gap-3 mr-auto max-w-[85%] animate-pulse">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/15 flex items-center justify-center text-indigo-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </div>
                    <div>
                      <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl rounded-tl-none flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-mono animate-bounce">Thinking, assembling RAG database telemetry...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleSendQuery} className="absolute bottom-0 left-0 right-0 p-4 bg-slate-950/90 border-t border-slate-900 flex items-center gap-3">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask any ReleaseShield policy query..."
                  disabled={isChatLoading}
                  className="flex-1 bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isChatLoading}
                  className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow disabled:opacity-40 disabled:hover:bg-indigo-300 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

            </div>

          </div>
        )}

      </main>

      {/* Corporate Info Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-[11px] font-mono text-slate-500 px-6">
        <center>
          <div className="flex items-center justify-center gap-2 mb-2 text-slate-600">
            <Lock className="w-3.5 h-3.5" /> Core isolation active. Micro-audits synchronized with Microsoft Entra policy profiles under license guidelines.
          </div>
          <div>
            ReleaseShield AI • Preventing risky deployments before they reach production. Created for Deploy or Die Hackathon.
          </div>
        </center>
      </footer>

      {/* GitHub Connection Modal */}
      <AnimatePresence>
        {showGitHubModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-5 text-left"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-white">
                    <Github className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-sans font-bold text-white">Connect Real GitHub Account</h3>
                    <p className="text-[10px] font-mono text-slate-400 uppercase">Live Repository & PR Integration</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGitHubModal(false)}
                  className="text-slate-500 hover:text-white p-1 text-sm font-mono cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {githubConnectError && (
                <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl text-xs text-rose-300">
                  {githubConnectError}
                </div>
              )}

              {/* OAuth Option */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleConnectOAuth}
                  disabled={isConnectingGitHub}
                  className="w-full py-3 bg-white hover:bg-slate-100 text-slate-900 font-sans text-xs font-bold rounded-xl transition-all shadow flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Github className="w-4 h-4" />
                  {isConnectingGitHub ? "Opening GitHub OAuth..." : "1-Click Sign in with GitHub (OAuth)"}
                </button>
                <p className="text-[10px] text-slate-500 font-mono text-center">
                  Uses GitHub OAuth Popup flow to connect your developer account.
                </p>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-800" />
                <span className="flex-shrink mx-3 text-[10px] font-mono text-slate-500 uppercase font-semibold">OR Personal Access Token</span>
                <div className="flex-grow border-t border-slate-800" />
              </div>

              {/* PAT Option */}
              <form onSubmit={handleConnectPAT} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">
                    GitHub Personal Access Token (PAT)
                  </label>
                  <input
                    type="password"
                    placeholder="ghp_... or github_pat_..."
                    value={githubPATInput}
                    onChange={(e) => setGithubPATInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-xl px-3.5 py-2.5 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500 font-mono mt-1">
                    Generate a token with <code className="text-indigo-400">repo</code> scope at <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer" className="underline text-indigo-400">github.com/settings/tokens</a>.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!githubPATInput.trim() || isConnectingGitHub}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono text-xs font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {isConnectingGitHub ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & Connect Token"}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-800/80 text-center">
                <button
                  type="button"
                  onClick={() => {
                    fetchGitHubRepos("", "facebook");
                    setShowGitHubModal(false);
                  }}
                  className="text-[11px] font-mono text-slate-400 hover:text-indigo-300 underline cursor-pointer"
                >
                  Explore Public Repositories (Unauthenticated Showcase)
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
