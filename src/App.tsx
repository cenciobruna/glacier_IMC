import { useState, useEffect } from "react";
import { Sun, Moon, LayoutDashboard as DashboardIcon, PlusCircle, History as HistoryIcon, User as UserIcon, Snowflake, LogOut } from "lucide-react";
import { ActiveTab, AuthScreen, MeasurementRecord, UserProfile } from "./types";
import {
  calculateIMC,
  getIMCCategory,
  calculateTrends,
  DEFAULT_PROFILE,
  DEFAULT_RECORDS,
} from "./utils";
import LoginView from "./components/LoginView";
import RegisterView from "./components/RegisterView";
import DashboardView from "./components/DashboardView";
import AddRecordView from "./components/AddRecordView";
import HistoryView from "./components/HistoryView";
import ProfileView from "./components/ProfileView";
import VerificationRequiredView from "./components/VerificationRequiredView";
import { auth, signOut, db } from "./firebaseconfig";
import { onAuthStateChanged, User, deleteUser } from "firebase/auth";
import { doc, getDoc, setDoc, collection, getDocs, query, orderBy, deleteDoc, updateDoc, deleteField } from "firebase/firestore";

export default function App() {
  // Theme state
  const [theme, setTheme] = useState<"light" | "dark">("light");
  
  // Auth states
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authScreen, setAuthScreen] = useState<AuthScreen>("login");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // App core data states
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [records, setRecords] = useState<MeasurementRecord[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("painel");

  // Function to load data from Firestore (and fallback to localStorage)
  const loadUserData = async (user: User) => {
    const userUid = user.uid;
    try {
      // 1. Fetch Profile
      const profileRef = doc(db, "dados", userUid);
      const profileSnap = await getDoc(profileRef);
      
      let loadedProfile: UserProfile;
      if (profileSnap.exists()) {
        const data = profileSnap.data();
        const isCarolina = data.email === "carolina.silva@exemplo.com" || data.name === "Carolina Silva";
        loadedProfile = {
          name: isCarolina ? (user.displayName || user.email?.split("@")[0] || "Usuário Glacier") : (data.name || "Usuário Glacier"),
          email: isCarolina ? (user.email || "") : (data.email || ""),
          height: data.height || 175,
          targetWeight: data.targetWeight || 70,
        };
        
        // Correct Firestore data if it was previously corrupted by "Carolina Silva" bug
        if (isCarolina) {
          try {
            await updateDoc(profileRef, {
              name: loadedProfile.name,
              email: loadedProfile.email,
            });
          } catch (err) {
            console.error("Erro ao atualizar dados corrigidos no Firestore:", err);
          }
        }

        // Delete avatarUrl field from Firestore if it exists to clean up database
        if (data.avatarUrl !== undefined) {
          try {
            await updateDoc(profileRef, {
              avatarUrl: deleteField(),
            });
          } catch (err) {
            console.error("Erro ao remover avatarUrl do Firestore:", err);
          }
        }
      } else {
        const savedProfile = localStorage.getItem(`glacier_profile_${userUid}`);
        if (savedProfile) {
          const parsed = JSON.parse(savedProfile);
          loadedProfile = {
            name: parsed.name,
            email: parsed.email,
            height: parsed.height,
            targetWeight: parsed.targetWeight,
          };
        } else {
          const registeringName = localStorage.getItem("glacier_registering_name");
          const registeringEmail = localStorage.getItem("glacier_registering_email");
          const legacyProfile = localStorage.getItem("glacier_profile");

          if (registeringName) {
            loadedProfile = {
              name: registeringName,
              email: registeringEmail || user.email || "",
              height: 175,
              targetWeight: 70,
            };
            localStorage.removeItem("glacier_registering_name");
            localStorage.removeItem("glacier_registering_email");
          } else if (legacyProfile) {
            const parsed = JSON.parse(legacyProfile);
            const isCarolina = parsed.email === "carolina.silva@exemplo.com" || parsed.name === "Carolina Silva";
            loadedProfile = {
              name: isCarolina ? (user.displayName || user.email?.split("@")[0] || "Usuário Glacier") : parsed.name,
              email: isCarolina ? (user.email || "") : parsed.email,
              height: parsed.height || 175,
              targetWeight: parsed.targetWeight || 70,
            };
          } else {
            loadedProfile = {
              name: user.displayName || user.email?.split("@")[0] || "Usuário Glacier",
              email: user.email || "",
              height: 175,
              targetWeight: 70,
            };
          }
        }
        loadedProfile.email = user.email || loadedProfile.email;
        if (user.displayName) loadedProfile.name = user.displayName;

        // Save to Firestore so it exists without avatarUrl
        await setDoc(profileRef, {
          name: loadedProfile.name,
          email: loadedProfile.email,
          height: loadedProfile.height,
          targetWeight: loadedProfile.targetWeight,
        });
      }
      setProfile(loadedProfile);
      localStorage.setItem(`glacier_profile_${userUid}`, JSON.stringify(loadedProfile));

      // 2. Fetch Records from "registros" subcollection under document in "dados"
      const recordsRef = collection(db, "dados", userUid, "registros");
      const q = query(recordsRef, orderBy("createdAt", "desc"));
      const recordsSnap = await getDocs(q);

      let loadedRecords: MeasurementRecord[] = [];
      if (!recordsSnap.empty) {
        recordsSnap.forEach((docSnap) => {
          const data = docSnap.data();
          loadedRecords.push({
            id: docSnap.id,
            date: data.data || data.date || "",
            weight: data.peso || data.weight || 0,
            imc: data.IMC || data.imc || 0,
            height: data.height || 175,
            category: data.category || "Saudável",
            trend: data.trend || "stable",
            createdAt: data.createdAt || Date.now(),
          });
        });
        loadedRecords = calculateTrends(loadedRecords);
      } else {
        const savedRecords = localStorage.getItem(`glacier_records_${userUid}`);
        if (savedRecords) {
          loadedRecords = JSON.parse(savedRecords);
        } else {
          const legacyRecords = localStorage.getItem("glacier_records");
          loadedRecords = legacyRecords ? JSON.parse(legacyRecords) : DEFAULT_RECORDS;
        }
        // Save loaded records to Firestore in background
        for (const record of loadedRecords) {
          const recordDocRef = doc(db, "dados", userUid, "registros", record.id);
          setDoc(recordDocRef, {
            Nome: loadedProfile.name,
            data: record.date,
            peso: record.weight,
            IMC: record.imc,
            id: record.id,
            date: record.date,
            weight: record.weight,
            imc: record.imc,
            height: record.height,
            category: record.category,
            trend: record.trend,
            createdAt: record.createdAt,
          }).catch(err => console.error("Erro ao migrar registro para o Firestore:", err));
        }
      }
      setRecords(loadedRecords);
      localStorage.setItem(`glacier_records_${userUid}`, JSON.stringify(loadedRecords));
    } catch (err) {
      console.error("Erro ao carregar dados do Firestore:", err);
      // Fallback
      const savedProfile = localStorage.getItem(`glacier_profile_${userUid}`);
      if (savedProfile) setProfile(JSON.parse(savedProfile));
      const savedRecords = localStorage.getItem(`glacier_records_${userUid}`);
      if (savedRecords) setRecords(JSON.parse(savedRecords));
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Initialize theme and Firebase Auth
  useEffect(() => {
    // Theme setup
    const savedTheme = localStorage.getItem("glacier_theme") || "light";
    setTheme(savedTheme as "light" | "dark");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }

    // Subscribe to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (user) {
        const needsVerification = !user.emailVerified && user.providerData.some(p => p.providerId === "password");
        if (needsVerification) {
          setIsLoggedIn(false);
          setIsAuthLoading(false);
        } else {
          setIsLoggedIn(true);
          loadUserData(user);
        }
      } else {
        setIsLoggedIn(false);
        setProfile(DEFAULT_PROFILE);
        setRecords([]);
        setIsAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Theme Toggler
  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem("glacier_theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }
  };

  // Auth Handlers
  const handleLogin = (email: string) => {
    // Handled reactively by onAuthStateChanged
  };

  const handleRegister = (name: string, email: string) => {
    // Handled reactively by onAuthStateChanged
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setActiveTab("painel");
      setAuthScreen("login");
    } catch (err) {
      console.error("Erro ao deslogar:", err);
    }
  };

  // Data modifications (CRUD)
  const handleAddRecord = (date: string, weight: number, height: number) => {
    const imc = calculateIMC(weight, height);
    const category = getIMCCategory(imc);

    const newRecord: MeasurementRecord = {
      id: Math.random().toString(36).substring(2, 9),
      date,
      weight,
      height,
      imc,
      category,
      trend: "stable", // Re-calculated globally in the trends utility
      createdAt: Date.now(),
    };

    setRecords((prevRecords) => {
      // Keep all records (do not filter out same-day records)
      const updatedWithNew = [newRecord, ...prevRecords];
      
      // Recalculate trends
      const updatedWithTrends = calculateTrends(updatedWithNew);

      const userUid = auth.currentUser?.uid;
      if (userUid) {
        const key = `glacier_records_${userUid}`;
        localStorage.setItem(key, JSON.stringify(updatedWithTrends));

        // Save to Firestore subcollection "registros" under "dados"
        const recordDocRef = doc(db, "dados", userUid, "registros", newRecord.id);
        setDoc(recordDocRef, {
          Nome: profile.name,
          data: newRecord.date,
          peso: newRecord.weight,
          IMC: newRecord.imc,
          id: newRecord.id,
          date: newRecord.date,
          weight: newRecord.weight,
          imc: newRecord.imc,
          height: newRecord.height,
          category: newRecord.category,
          trend: newRecord.trend,
          createdAt: newRecord.createdAt,
        }).catch(err => console.error("Erro ao salvar no Firestore:", err));
      }
      return updatedWithTrends;
    });
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prevRecords) => {
      const filtered = prevRecords.filter((r) => r.id !== id);
      const updatedWithTrends = calculateTrends(filtered);
      
      const userUid = auth.currentUser?.uid;
      if (userUid) {
        const key = `glacier_records_${userUid}`;
        localStorage.setItem(key, JSON.stringify(updatedWithTrends));

        // Delete from Firestore
        const recordDocRef = doc(db, "dados", userUid, "registros", id);
        deleteDoc(recordDocRef).catch(err => console.error("Erro ao excluir do Firestore:", err));
      }
      return updatedWithTrends;
    });
  };

  const handleUpdateRecord = (id: string, date: string, weight: number, height: number) => {
    setRecords((prevRecords) => {
      const updated = prevRecords.map((r) => {
        if (r.id === id) {
          const imc = calculateIMC(weight, height);
          const category = getIMCCategory(imc);
          return {
            ...r,
            date,
            weight,
            height,
            imc,
            category,
          };
        }
        return r;
      });
      // Recalculate trends
      const updatedWithTrends = calculateTrends(updated);
      const userUid = auth.currentUser?.uid;
      if (userUid) {
        const key = `glacier_records_${userUid}`;
        localStorage.setItem(key, JSON.stringify(updatedWithTrends));

        const recordToSave = updatedWithTrends.find(r => r.id === id);
        if (recordToSave) {
          const recordDocRef = doc(db, "dados", userUid, "registros", id);
          setDoc(recordDocRef, {
            Nome: profile.name,
            data: recordToSave.date,
            peso: recordToSave.weight,
            IMC: recordToSave.imc,
            id: recordToSave.id,
            date: recordToSave.date,
            weight: recordToSave.weight,
            imc: recordToSave.imc,
            height: recordToSave.height,
            category: recordToSave.category,
            trend: recordToSave.trend,
            createdAt: recordToSave.createdAt,
          }).catch(err => console.error("Erro ao atualizar no Firestore:", err));
        }
      }
      return updatedWithTrends;
    });
  };

  const handleUpdateProfile = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    
    const userUid = auth.currentUser?.uid;
    if (userUid) {
      const key = `glacier_profile_${userUid}`;
      localStorage.setItem(key, JSON.stringify(updatedProfile));

      // Save updated profile to Firestore
      const profileRef = doc(db, "dados", userUid);
      setDoc(profileRef, {
        name: updatedProfile.name,
        email: updatedProfile.email,
        height: updatedProfile.height,
        targetWeight: updatedProfile.targetWeight,
      }).catch(err => console.error("Erro ao atualizar perfil no Firestore:", err));
    }

    // Update the height of the most recent record if available, for consistency
    setRecords((prevRecords) => {
      if (prevRecords.length > 0) {
        const updatedRecords = prevRecords.map((r, index) => {
          if (index === 0) {
            const newIMC = calculateIMC(r.weight, updatedProfile.height);
            return {
              ...r,
              height: updatedProfile.height,
              imc: newIMC,
              category: getIMCCategory(newIMC),
            };
          }
          return r;
        });
        const withTrends = calculateTrends(updatedRecords);
        if (userUid) {
          const recordKey = `glacier_records_${userUid}`;
          localStorage.setItem(recordKey, JSON.stringify(withTrends));

          const firstRecord = withTrends[0];
          const recordDocRef = doc(db, "dados", userUid, "registros", firstRecord.id);
          setDoc(recordDocRef, {
            Nome: updatedProfile.name,
            data: firstRecord.date,
            peso: firstRecord.weight,
            IMC: firstRecord.imc,
            id: firstRecord.id,
            date: firstRecord.date,
            weight: firstRecord.weight,
            imc: firstRecord.imc,
            height: firstRecord.height,
            category: firstRecord.category,
            trend: firstRecord.trend,
            createdAt: firstRecord.createdAt,
          }).catch(err => console.error("Erro ao atualizar registro inicial no Firestore:", err));
        }
        return withTrends;
      }
      return prevRecords;
    });
  };

  const handleDeleteAccount = async () => {
    const user = auth.currentUser;
    if (!user) return;
    const userUid = user.uid;

    try {
      // 1. Delete all measurement records of this user from Firestore
      const recordsRef = collection(db, "dados", userUid, "registros");
      const recordsSnap = await getDocs(recordsRef);
      for (const recordDoc of recordsSnap.docs) {
        await deleteDoc(doc(db, "dados", userUid, "registros", recordDoc.id));
      }

      // 2. Delete the profile document from Firestore
      await deleteDoc(doc(db, "dados", userUid));

      // 3. Delete local storage data
      localStorage.removeItem(`glacier_profile_${userUid}`);
      localStorage.removeItem(`glacier_records_${userUid}`);

      // 4. Delete user from Firebase Auth
      await deleteUser(user);
      
      // Reset app states
      setIsLoggedIn(false);
      setProfile(DEFAULT_PROFILE);
      setRecords([]);
      setActiveTab("painel");
    } catch (err) {
      console.error("Erro ao deletar conta:", err);
      throw err;
    }
  };

  // Safe navigation mapping of page titles
  const getPageTitle = () => {
    switch (activeTab) {
      case "painel":
        return "Visão Geral";
      case "add":
        return "Adicionar Registro";
      case "historico":
        return "Histórico Completo";
      case "perfil":
        return "Seu Perfil";
      default:
        return "Glacier IMC";
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center relative">
        <div className="fixed inset-0 bg-mesh pointer-events-none -z-10"></div>
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
        <p className="mt-4 font-body text-sm text-on-surface-variant animate-pulse">
          Iniciando Glacier IMC...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col md:flex-row relative selection:bg-primary/20 transition-colors duration-300">
      
      {/* Absolute Background Mesh and Blur Spots */}
      <div className="fixed inset-0 bg-mesh pointer-events-none -z-10"></div>
      <div className="fixed -top-24 -left-24 w-96 h-96 bg-primary/5 dark:bg-primary/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
      <div className="fixed -bottom-24 -right-24 w-96 h-96 bg-tertiary/5 dark:bg-tertiary/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>

      {/* Persistent Theme Toggle (Always visible floating in Auth screen, and in Header in Dashboard) */}
      {!isLoggedIn && (
        <button
          onClick={toggleTheme}
          aria-label="Alternar tema"
          className="fixed top-6 right-6 p-3 rounded-full glass-panel flex items-center justify-center text-on-surface hover:scale-105 hover:bg-surface-container-high/50 transition-all duration-300 z-50 shadow-md cursor-pointer border border-primary/20"
          title={theme === "light" ? "Mudar para Modo Escuro" : "Mudar para Modo Claro"}
        >
          {theme === "light" ? (
            <Moon className="w-5 h-5 text-[#8b5cf6]" />
          ) : (
            <Sun className="w-5 h-5 text-[#f97316]" />
          )}
        </button>
      )}

      {/* --- AUTHENTICATION FLOW --- */}
      {!isLoggedIn ? (
        <main className="w-full min-h-screen flex items-center justify-center p-4">
          {auth.currentUser && !auth.currentUser.emailVerified && auth.currentUser.providerData.some(p => p.providerId === 'password') ? (
            <VerificationRequiredView
              user={auth.currentUser}
              onVerified={() => {
                setIsLoggedIn(true);
                auth.currentUser?.reload().then(() => {
                  if (auth.currentUser) {
                    loadUserData(auth.currentUser);
                  }
                });
              }}
              onLogout={handleLogout}
            />
          ) : authScreen === "login" ? (
            <LoginView
              onLogin={handleLogin}
              onNavigate={setAuthScreen}
            />
          ) : (
            <RegisterView
              onRegister={handleRegister}
              onNavigate={setAuthScreen}
            />
          )}
        </main>
      ) : (
        /* --- CORE APPLICATION FLOW (LOGGED IN) --- */
        <>
          {/* SideNavBar - Desktop only */}
          <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen z-40 bg-surface-container-lowest/80 dark:bg-surface-container-lowest/90 backdrop-blur-2xl border-r border-outline-variant/30 dark:border-white/5 w-64 transition-all duration-300 ease-in-out">
            <div className="p-6">
              <div className="flex items-center gap-2">
                <div className="p-1 bg-primary/10 dark:bg-primary/10 rounded-lg border border-primary/20">
                  <Snowflake className="w-5 h-5 text-primary dark:text-primary" />
                </div>
                <h1 className="text-xl font-bold text-primary dark:text-primary tracking-tight font-headline">
                  Glacier IMC
                </h1>
              </div>
              <p className="text-on-surface-variant dark:text-on-surface/50 text-xs mt-1">
                Monitorando Progresso
              </p>
            </div>

            <nav className="flex-1 space-y-1 mt-4">
              {/* Painel */}
              <button
                onClick={() => setActiveTab("painel")}
                className={`w-full px-6 py-4 flex items-center gap-3 transition-all duration-200 text-left cursor-pointer ${
                  activeTab === "painel"
                    ? "active-tab-glow text-primary dark:text-primary font-semibold"
                    : "text-on-surface-variant hover:bg-primary/5 hover:text-primary dark:text-on-surface/70 dark:hover:text-white"
                }`}
              >
                <svg className={`w-5 h-5 ${activeTab === "painel" ? "fill-primary dark:fill-primary" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="9" rx="1" />
                  <rect x="14" y="3" width="7" height="5" rx="1" />
                  <rect x="14" y="12" width="7" height="9" rx="1" />
                  <rect x="3" y="16" width="7" height="5" rx="1" />
                </svg>
                <span>Painel</span>
              </button>

              {/* Adicionar Registro */}
              <button
                onClick={() => setActiveTab("add")}
                className={`w-full px-6 py-4 flex items-center gap-3 transition-all duration-200 text-left cursor-pointer ${
                  activeTab === "add"
                    ? "active-tab-glow text-primary dark:text-primary font-semibold"
                    : "text-on-surface-variant hover:bg-primary/5 hover:text-primary dark:text-on-surface/70 dark:hover:text-white"
                }`}
              >
                <PlusCircle className="w-5 h-5" />
                <span>Adicionar Registro</span>
              </button>

              {/* Histórico */}
              <button
                onClick={() => setActiveTab("historico")}
                className={`w-full px-6 py-4 flex items-center gap-3 transition-all duration-200 text-left cursor-pointer ${
                  activeTab === "historico"
                    ? "active-tab-glow text-primary dark:text-primary font-semibold"
                    : "text-on-surface-variant hover:bg-primary/5 hover:text-primary dark:text-on-surface/70 dark:hover:text-white"
                }`}
              >
                <HistoryIcon className="w-5 h-5" />
                <span>Histórico</span>
              </button>

              {/* Perfil */}
              <button
                onClick={() => setActiveTab("perfil")}
                className={`w-full px-6 py-4 flex items-center gap-3 transition-all duration-200 text-left cursor-pointer ${
                  activeTab === "perfil"
                    ? "active-tab-glow text-primary dark:text-primary font-semibold"
                    : "text-on-surface-variant hover:bg-primary/5 hover:text-primary dark:text-on-surface/70 dark:hover:text-white"
                }`}
              >
                <UserIcon className="w-5 h-5" />
                <span>Perfil</span>
              </button>
            </nav>

            <div className="p-6 mt-auto">
              <button
                onClick={() => setActiveTab("add")}
                className="w-full py-3 px-4 bg-primary dark:bg-primary text-on-primary dark:text-on-primary font-bold rounded-xl flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all glow-primary cursor-pointer text-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Nova Medição
              </button>
            </div>
          </aside>

          {/* Main Content Wrapper */}
          <div className="flex-1 flex flex-col md:ml-64 min-h-screen relative pb-24 md:pb-12">
            
            {/* TopNavBar */}
            <header className="fixed top-0 right-0 left-0 md:left-64 z-40 flex justify-between items-center px-6 h-16 bg-surface/60 dark:bg-surface/75 backdrop-blur-xl border-b border-outline-variant/20 dark:border-white/5 transition-colors">
              <div className="flex items-center gap-4">
                <span className="md:hidden text-xl font-headline font-bold tracking-tight text-primary dark:text-primary">
                  Glacier IMC
                </span>
                <h2 className="hidden md:block text-on-surface dark:text-white font-semibold text-lg font-headline">
                  {getPageTitle()}
                </h2>
              </div>

              <div className="flex items-center gap-4 sm:gap-5">
                {/* Theme Toggler inside App */}
                <button
                  onClick={toggleTheme}
                  aria-label="Alternar tema"
                  className="p-2 rounded-lg text-on-surface-variant dark:text-on-surface/70 hover:text-primary dark:hover:text-primary hover:bg-surface-container-high/50 dark:hover:bg-white/5 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                  title={theme === "light" ? "Mudar para Modo Escuro" : "Mudar para Modo Claro"}
                >
                  {theme === "light" ? (
                    <Moon className="w-5 h-5 text-[#8b5cf6]" />
                  ) : (
                    <Sun className="w-5 h-5 text-[#f97316]" />
                  )}
                </button>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  aria-label="Deslogar da conta"
                  className="p-1.5 rounded-lg text-on-surface-variant dark:text-on-surface/70 hover:text-error dark:hover:text-error hover:bg-error/10 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                  title="Deslogar da conta"
                >
                  <LogOut className="w-5 h-5" />
                </button>

                {/* Profile shortcut */}
                <button
                  onClick={() => setActiveTab("perfil")}
                  className="w-9 h-9 rounded-full flex items-center justify-center border border-outline-variant/50 hover:border-primary hover:bg-surface-container-high/50 dark:hover:bg-white/5 text-on-surface-variant dark:text-on-surface/70 hover:text-primary dark:hover:text-primary transition-all cursor-pointer active:scale-95"
                  title="Acessar perfil"
                >
                  <UserIcon className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Main view container canvas */}
            <main className="pt-24 px-4 sm:px-6 md:px-8 max-w-5xl w-full mx-auto">
              {activeTab === "painel" && (
                <DashboardView
                  records={records}
                  profile={profile}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === "add" && (
                <AddRecordView
                  profile={profile}
                  onAddRecord={handleAddRecord}
                  latestRecord={records[0] || null}
                />
              )}

              {activeTab === "historico" && (
                <HistoryView
                  records={records}
                  onDeleteRecord={handleDeleteRecord}
                  onUpdateRecord={handleUpdateRecord}
                  profile={profile}
                />
              )}

              {activeTab === "perfil" && (
                <ProfileView
                  profile={profile}
                  onUpdateProfile={handleUpdateProfile}
                  onLogout={handleLogout}
                  onDeleteAccount={handleDeleteAccount}
                />
              )}
            </main>

            {/* Mobile Bottom Navigation Bar (Mobile Only) */}
            <nav className="md:hidden fixed bottom-0 left-0 w-full z-40 flex justify-around items-center px-4 py-3 bg-surface-container-lowest/90 dark:bg-surface-container-lowest/90 backdrop-blur-xl border-t border-outline-variant/20 dark:border-white/5 shadow-2xl">
              {/* Bottom Nav Tab: Dashboard */}
              <button
                onClick={() => setActiveTab("painel")}
                className={`flex flex-col items-center justify-center px-4 py-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                  activeTab === "painel"
                    ? "text-primary dark:text-primary bg-primary/10 dark:bg-primary/15 font-bold"
                    : "text-on-surface-variant dark:text-on-surface/60 font-medium"
                }`}
              >
                <svg className={`w-5 h-5 ${activeTab === "painel" ? "fill-primary dark:fill-primary" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="9" rx="1" />
                  <rect x="14" y="3" width="7" height="5" rx="1" />
                  <rect x="14" y="12" width="7" height="9" rx="1" />
                  <rect x="3" y="16" width="7" height="5" rx="1" />
                </svg>
                <span className="text-[10px] mt-1 font-label">Painel</span>
              </button>

              {/* Bottom Nav Tab: Novo Record */}
              <button
                onClick={() => setActiveTab("add")}
                className={`flex flex-col items-center justify-center px-4 py-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                  activeTab === "add"
                    ? "text-primary dark:text-primary bg-primary/10 dark:bg-primary/15 font-bold"
                    : "text-on-surface-variant dark:text-on-surface/60 font-medium"
                }`}
              >
                <PlusCircle className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-label">Medir</span>
              </button>

              {/* Bottom Nav Tab: History */}
              <button
                onClick={() => setActiveTab("historico")}
                className={`flex flex-col items-center justify-center px-4 py-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                  activeTab === "historico"
                    ? "text-primary dark:text-primary bg-primary/10 dark:bg-primary/15 font-bold"
                    : "text-on-surface-variant dark:text-on-surface/60 font-medium"
                }`}
              >
                <HistoryIcon className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-label">Histórico</span>
              </button>

              {/* Bottom Nav Tab: Perfil */}
              <button
                onClick={() => setActiveTab("perfil")}
                className={`flex flex-col items-center justify-center px-4 py-1.5 rounded-xl active:scale-90 transition-all cursor-pointer ${
                  activeTab === "perfil"
                    ? "text-primary dark:text-primary bg-primary/10 dark:bg-primary/15 font-bold"
                    : "text-on-surface-variant dark:text-on-surface/60 font-medium"
                }`}
              >
                <UserIcon className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-label">Perfil</span>
              </button>
            </nav>

          </div>
        </>
      )}

    </div>
  );
}
