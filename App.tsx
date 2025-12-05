
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { User, AppState, Task, LeaderboardEntry } from './types';
import { FUNNY_FACTS, BADGES } from './constants';
import { generateScheduleFromAI, getMotivatingMessage } from './services/geminiService';
import Confetti from './components/Confetti';
import { StudyCharts } from './components/Charts';
import { 
  User as UserIcon, 
  BookOpen, 
  Clock, 
  Trophy, 
  Lock, 
  Play, 
  CheckCircle, 
  AlertTriangle,
  Calendar,
  Medal,
  Settings,
  LogOut,
  Save,
  UserCog,
  PenTool,
  Coffee
} from 'lucide-react';

// --- MAIN COMPONENT ---
const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [appState, setAppState] = useState<AppState>(AppState.AUTH);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [congratsMessage, setCongratsMessage] = useState<string>('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  
  // Random Fact State - Updated to change more frequently/dynamic
  const [dailyFact, setDailyFact] = useState('');
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [authError, setAuthError] = useState('');

  // Planner State
  const [planSubjects, setPlanSubjects] = useState('');
  const [planHardest, setPlanHardest] = useState('');
  const [planHours, setPlanHours] = useState('');
  const [planStart, setPlanStart] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  // Profile Edit State
  const [editName, setEditName] = useState('');

  // --- INITIALIZATION ---
  useEffect(() => {
    // Generate random fact on mount
    refreshFact();

    // Check Local Storage for active session
    const savedUser = localStorage.getItem('omar_app_active_user');
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      checkBanStatus();
      updateLeaderboard(parsedUser);
    } else {
        // Initialize fake leaderboard if new user
        initializeFakeLeaderboard();
    }
  }, []);

  const refreshFact = () => {
     const fact = FUNNY_FACTS[Math.floor(Math.random() * FUNNY_FACTS.length)];
     setDailyFact(fact);
  };

  const initializeFakeLeaderboard = () => {
      const existing = localStorage.getItem('omar_app_leaderboard');
      if (!existing) {
          const fakeUsers = [
              { name: 'أحمد مصطفى', hours: 45, isCurrentUser: false },
              { name: 'سارة علي', hours: 32.5, isCurrentUser: false },
              { name: 'محمود جمال', hours: 28, isCurrentUser: false },
              { name: 'نور الدين', hours: 15, isCurrentUser: false },
          ];
          localStorage.setItem('omar_app_leaderboard', JSON.stringify(fakeUsers));
          setLeaderboard(fakeUsers);
      } else {
          setLeaderboard(JSON.parse(existing));
      }
  };

  const updateLeaderboard = (currentUser: User) => {
      const storedLb = localStorage.getItem('omar_app_leaderboard');
      let lb: LeaderboardEntry[] = storedLb ? JSON.parse(storedLb) : [];
      
      // Remove previous entry of current user if exists (to update it)
      lb = lb.filter(u => !u.isCurrentUser);
      
      // Add current user
      lb.push({
          name: currentUser.name + " (أنت)",
          hours: currentUser.totalStudyHours,
          isCurrentUser: true
      });

      // Sort by hours desc
      lb.sort((a, b) => b.hours - a.hours);
      
      setLeaderboard(lb);
      localStorage.setItem('omar_app_leaderboard', JSON.stringify(lb));
  };

  const checkBanStatus = () => {
    const banExp = localStorage.getItem('omar_app_ban_exp');
    if (banExp) {
      if (Date.now() < parseInt(banExp)) {
        setAppState(AppState.BANNED);
      } else {
        localStorage.removeItem('omar_app_ban_exp');
        setAppState(AppState.ONBOARDING);
      }
    } else {
      setAppState(AppState.ONBOARDING);
    }
  };

  // --- AUTH LOGIC (LOCAL DB) ---
  const getUsersDB = (): User[] => {
    const db = localStorage.getItem('omar_app_users_db');
    return db ? JSON.parse(db) : [];
  };

  const saveUsersDB = (users: User[]) => {
    localStorage.setItem('omar_app_users_db', JSON.stringify(users));
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const users = getUsersDB();

    if (isLogin) {
      // Login Logic
      const foundUser = users.find(u => u.email === email && u.password === password);
      
      if (foundUser) {
        localStorage.setItem('omar_app_active_user', JSON.stringify(foundUser));
        setUser(foundUser);
        updateLeaderboard(foundUser);
        checkBanStatus();
        refreshFact(); // New fact for new login
      } else {
        setAuthError('أنا كعمر دورت في الدفاتر وملقتش الحساب ده. يا كلمة المرور غلط يا إنت لسه معملتش حساب!');
      }
    } else {
      // Register Logic
      const existingUser = users.find(u => u.email === email);
      
      if (existingUser) {
        setAuthError('الحساب ده موجود يا غالي! اعمل تسجيل دخول علطول ووفر وقتك للمذاكرة.');
        return;
      }

      // Create NEW user with 0 hours strictly
      const newUser: User = { 
        email, 
        name: name || 'طالب مجتهد', 
        password, 
        totalStudyHours: 0, // Starts fresh
        studySessions: [] 
      };

      users.push(newUser);
      saveUsersDB(users);
      
      localStorage.setItem('omar_app_active_user', JSON.stringify(newUser));
      setUser(newUser);
      updateLeaderboard(newUser);
      checkBanStatus();
      refreshFact();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('omar_app_active_user');
    setUser(null);
    setAppState(AppState.AUTH);
    setEmail('');
    setPassword('');
    setName('');
    setAuthError('');
    setTasks([]);
  };

  // --- ONBOARDING LOGIC ---
  const handleCurriculumCheck = (finished: boolean) => {
    if (!finished) {
      const tomorrow = Date.now() + 24 * 60 * 60 * 1000;
      localStorage.setItem('omar_app_ban_exp', tomorrow.toString());
      setAppState(AppState.BANNED);
    } else {
      setAppState(AppState.PLANNING);
    }
  };

  // --- PLANNER LOGIC ---
  const generatePlan = async () => {
    setLoadingAI(true);
    const generatedTasks = await generateScheduleFromAI(planSubjects, planHardest, planHours, planStart);
    
    const newTasks: Task[] = generatedTasks.map((t: any, idx: number) => ({
      id: `task-${idx}`,
      subject: t.subject,
      description: t.description,
      durationMinutes: t.durationMinutes,
      remainingSeconds: t.durationMinutes * 60,
      isCompleted: false,
      isTimerRunning: false
    }));

    setTasks(newTasks);
    setLoadingAI(false);
    setAppState(AppState.DASHBOARD);
  };

  // --- DASHBOARD LOGIC ---
  const toggleTimer = (taskId: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === taskId) return { ...t, isTimerRunning: !t.isTimerRunning };
      return { ...t, isTimerRunning: false }; // Only one timer at a time
    }));
  };

  const completeTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.isCompleted) return;

    const isBreak = task.subject.includes("استراحة") || task.subject.includes("Break") || task.subject === "راحة";

    // Trigger Success (Only for study tasks, maybe just small celebration for break)
    setShowConfetti(true);
    
    let msg = '';
    if (isBreak) {
        msg = "استراحة الهنا يا بطل! ريح شوية وارجع أقوى.";
    } else {
        msg = await getMotivatingMessage(user?.name || 'يا بطل', task.subject);
    }
    setCongratsMessage(msg);

    // Update Tasks
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, isCompleted: true, isTimerRunning: false } : t));

    // Update User Stats (Persistent) -> ONLY if it's NOT a break
    if (user && !isBreak) {
        const hoursToAdd = parseFloat((task.durationMinutes / 60).toFixed(2));
        const updatedUser = {
            ...user,
            totalStudyHours: user.totalStudyHours + hoursToAdd,
            studySessions: [...user.studySessions, {
                date: new Date().toISOString(),
                hours: hoursToAdd,
                subject: task.subject
            }]
        };
        
        // Update State
        setUser(updatedUser);
        
        // Update Active Session
        localStorage.setItem('omar_app_active_user', JSON.stringify(updatedUser));
        
        // Update Database
        const users = getUsersDB();
        const userIndex = users.findIndex(u => u.email === user.email);
        if (userIndex !== -1) {
            users[userIndex] = updatedUser;
            saveUsersDB(users);
        }

        updateLeaderboard(updatedUser); // Update global ranking
    }

    setTimeout(() => {
        setShowConfetti(false);
        setCongratsMessage('');
    }, 5000);
  };

  const handleUpdateProfile = () => {
    if (!user) return;
    
    const updatedUser = { ...user, name: editName };
    setUser(updatedUser);
    localStorage.setItem('omar_app_active_user', JSON.stringify(updatedUser));
    
    // Update DB
    const users = getUsersDB();
    const userIndex = users.findIndex(u => u.email === user.email);
    if (userIndex !== -1) {
        users[userIndex] = updatedUser;
        saveUsersDB(users);
    }
    
    updateLeaderboard(updatedUser);
    alert('أنا كعمر سجلت اسمك الجديد خلاص يا كبير!');
  };

  // --- TIMER EFFECT ---
  useEffect(() => {
    const interval = setInterval(() => {
      setTasks(prev => prev.map(t => {
        if (t.isTimerRunning && t.remainingSeconds > 0) {
          return { ...t, remainingSeconds: t.remainingSeconds - 1 };
        }
        return t;
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- RENDER HELPERS ---
  const renderAuth = () => (
    <div className="flex items-center justify-center min-h-screen bg-indigo-50">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-indigo-100">
        <h1 className="text-3xl font-bold text-center text-indigo-900 mb-2">منظم عمر للمذاكرة 🚀</h1>
        <p className="text-center text-gray-500 mb-6 text-sm">أنا كعمر بظبطلك وقتك، بس إنت ابدأ</p>
        
        {authError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4 text-sm" role="alert">
                <span className="block sm:inline font-bold">🛑 {authError}</span>
            </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          {!isLogin && (
             <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسمك ايه يا بطل؟</label>
                <input required type="text" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none" 
                       value={name} onChange={e => setName(e.target.value)} placeholder="اكتب اسمك هنا" />
             </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">البريد الإلكتروني</label>
            <input required type="email" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none" 
                   value={email} onChange={e => setEmail(e.target.value)} placeholder="example@email.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">كلمة المرور</label>
            <input required type="password" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-400 outline-none" 
                   value={password} onChange={e => setPassword(e.target.value)} placeholder="******" />
          </div>
          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-all">
            {isLogin ? 'يالا نذاكر (دخول)' : 'لسه جديد؟ (حساب جديد)'}
          </button>
        </form>
        <p className="mt-4 text-center text-gray-600 cursor-pointer hover:underline text-sm" onClick={() => {
            setIsLogin(!isLogin);
            setAuthError('');
        }}>
            {isLogin ? 'لسه معملتش حساب؟ دوس هنا يا هندسة' : 'عندك حساب؟ طب ما تخش علطول من هنا'}
        </p>
      </div>
    </div>
  );

  const renderOnboarding = () => {
      const topUser = leaderboard.length > 0 ? leaderboard[0] : { name: '؟؟؟', hours: 0 };
      const myRank = leaderboard.findIndex(u => u.isCurrentUser) + 1;
      
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-indigo-500 to-purple-600 text-white p-6 text-center">
        <h2 className="text-4xl font-extrabold mb-4">أهلاً {user?.name} 👋</h2>
        
        {/* Funny Fact */}
        <div className="bg-white/20 backdrop-blur-md p-6 rounded-xl mb-6 max-w-lg w-full transform hover:scale-105 transition duration-300">
            <p className="text-xl mb-2 font-light">💡 حكمة اليوم من عمر:</p>
            <p className="text-lg font-bold text-yellow-300 leading-relaxed">"{dailyFact}"</p>
        </div>
        
        {/* Leaderboard Teaser */}
        <div className="bg-white text-gray-800 p-6 rounded-2xl shadow-2xl max-w-lg w-full mb-8 border-4 border-yellow-400 relative">
            <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-yellow-400 text-indigo-900 px-4 py-1 rounded-full font-bold shadow-md">
                مين الدحيح النهاردة؟ 🏆
            </div>
            <div className="mt-4 flex flex-col gap-3">
                <div className="flex justify-between items-center bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                    <span className="flex items-center gap-2 font-bold text-indigo-900"><Medal className="text-yellow-500"/> الأول: {topUser.name}</span>
                    <span className="font-mono font-bold text-indigo-600">{topUser.hours} ساعة</span>
                </div>
                {myRank > 1 && (
                    <div className="text-sm text-gray-500 mt-1">
                        أنا كعمر بقولك شد حيلك، أنت رقم <span className="font-bold text-indigo-600">{myRank}</span>، مش بعيدة عليك!
                    </div>
                )}
            </div>
        </div>
        
        {/* The Big Question */}
        <div className="bg-white text-gray-800 p-8 rounded-2xl shadow-2xl max-w-md w-full">
            <h3 className="text-2xl font-bold mb-6">سؤال رفيع... خلصت المنهج؟ 🤨</h3>
            <div className="flex gap-4">
            <button onClick={() => handleCurriculumCheck(false)} className="flex-1 bg-red-100 text-red-600 border-2 border-red-200 hover:bg-red-200 py-4 rounded-xl font-bold text-lg transition-colors">
                لا لسه 😢
            </button>
            <button onClick={() => handleCurriculumCheck(true)} className="flex-1 bg-green-100 text-green-700 border-2 border-green-200 hover:bg-green-200 py-4 rounded-xl font-bold text-lg transition-colors">
                حصل 💪
            </button>
            </div>
        </div>
        </div>
      );
  };

  const renderBanned = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-red-900 text-white p-6 text-center">
      <AlertTriangle size={80} className="mb-6 text-yellow-400" />
      <h1 className="text-5xl font-black mb-4">بلوك! ⛔</h1>
      <p className="text-2xl mb-8 max-w-2xl leading-relaxed">
        أنا كعمر مبهزرش في المذاكرة. <br/>
        إنت قلت مخلصتش المنهج، يبقى ملكش مكان هنا لمدة 24 ساعة. <br/>
        روح ذاكر وتعالى بكره يا شاطر! 😡
      </p>
    </div>
  );

  const renderPlanner = () => (
    <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-2xl">
        {loadingAI ? (
            <div className="flex flex-col items-center py-12">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-indigo-600 mb-4"></div>
                <p className="text-xl text-indigo-800 font-bold">أنا كعمر بظبطلك الجدول بالذكاء الاصطناعي... اصبر ثانية</p>
            </div>
        ) : (
            <>
                <h2 className="text-2xl font-bold text-indigo-900 mb-6 flex items-center gap-2">
                    <Calendar className="w-8 h-8"/> خطة اليوم
                </h2>
                <div className="space-y-6">
                    <div>
                        <label className="block text-lg font-medium text-gray-800 mb-2 flex items-center gap-2">
                            <PenTool size={20} className="text-indigo-500"/> ناوي تذاكر ايه النهاردة؟
                        </label>
                        {/* Styled Textarea like a lined paper with big dots */}
                        <div className="relative">
                            <textarea 
                                placeholder="• فيزياء الفصل الأول&#10;• كيمياء عضوية&#10;• نصوص عربي" 
                                className="w-full p-4 border-2 border-indigo-200 rounded-xl focus:border-indigo-500 outline-none text-lg leading-loose h-40 resize-none bg-indigo-50/30 shadow-inner"
                                style={{
                                    backgroundImage: 'linear-gradient(transparent, transparent 31px, #e0e7ff 31px)',
                                    backgroundSize: '100% 32px',
                                    lineHeight: '32px',
                                    paddingTop: '0px'
                                }}
                                value={planSubjects} 
                                onChange={e => setPlanSubjects(e.target.value)} 
                            />
                            <div className="absolute top-2 left-2 text-xs text-gray-400 pointer-events-none">
                                اكتب كل مادة في سطر
                            </div>
                        </div>
                    </div>
                    <div>
                        <label className="block text-lg font-medium text-gray-800 mb-2">• ايه المادة اللي معقداك؟ (الأصعب)</label>
                        <input type="text" placeholder="عشان أركزلك عليها" 
                               className="w-full p-4 border-2 border-indigo-100 rounded-xl focus:border-indigo-500 outline-none text-lg"
                               value={planHardest} onChange={e => setPlanHardest(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-lg font-medium text-gray-800 mb-2">• هتذاكر كام ساعة؟</label>
                            <input type="number" placeholder="5" 
                                   className="w-full p-4 border-2 border-indigo-100 rounded-xl focus:border-indigo-500 outline-none text-lg"
                                   value={planHours} onChange={e => setPlanHours(e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-lg font-medium text-gray-800 mb-2">• هتبدأ امتى؟</label>
                            <select className="w-full p-4 border-2 border-indigo-100 rounded-xl focus:border-indigo-500 outline-none text-lg"
                                    value={planStart} onChange={e => setPlanStart(e.target.value)}>
                                <option value="">اختار يا بطل</option>
                                <option value="now">دلوقتي حالاً (عاش)</option>
                                <option value="15min">كمان ربع ساعة (ماشي)</option>
                                <option value="1hour">كمان ساعة (متتأخرش)</option>
                            </select>
                        </div>
                    </div>
                    <button onClick={generatePlan} disabled={!planSubjects || !planHardest} 
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xl font-bold py-4 rounded-xl shadow-lg transform transition hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed">
                        دوس هنا وسيب الجدول عليا 🪄
                    </button>
                    {tasks.length > 0 && (
                        <button onClick={() => setAppState(AppState.DASHBOARD)} className="w-full text-gray-500 mt-2 hover:underline">
                            العودة للجدول الحالي
                        </button>
                    )}
                </div>
            </>
        )}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-indigo-700 text-white p-6 rounded-b-3xl shadow-lg mb-6 relative overflow-hidden">
        <div className="relative z-10 flex justify-between items-center max-w-5xl mx-auto">
            <div className="flex items-center gap-3">
                <div onClick={() => {
                    setEditName(user?.name || '');
                    setAppState(AppState.PROFILE);
                }} className="bg-white/20 p-2 rounded-full cursor-pointer hover:bg-white/30 transition border border-white/30" title="الملف الشخصي">
                   <UserCog size={24} />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold mb-1">يا هلا بـ {user?.name} 👋</h1>
                    <p className="opacity-90 text-sm">أنا كعمر واثق فيك!</p>
                </div>
            </div>
            <button onClick={() => setAppState(AppState.STATS)} className="bg-white/20 p-3 rounded-full hover:bg-white/30 transition">
                <Trophy size={28} />
            </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4">
        {congratsMessage && (
            <div className="fixed top-0 left-0 right-0 bottom-0 flex items-center justify-center z-50 bg-black/60 backdrop-blur-sm p-4">
                <div className="bg-white rounded-3xl p-10 text-center shadow-2xl animate-bounce border-4 border-yellow-400">
                    <h2 className="text-4xl font-black text-indigo-600 mb-4">🎉 الله عليك! 🎉</h2>
                    <p className="text-2xl text-gray-800 font-bold mb-6">{congratsMessage}</p>
                    <p className="text-gray-500">كمل يا وحش، الحلم بيقرب! 😉</p>
                </div>
            </div>
        )}

        <div className="flex justify-between items-center mb-4 border-r-4 border-indigo-600 pr-3">
            <h2 className="text-2xl font-bold text-gray-800">جدول مذاكرة اليوم</h2>
            <button onClick={() => setAppState(AppState.PLANNING)} className="text-indigo-600 font-bold hover:underline bg-indigo-50 px-3 py-1 rounded-lg">
                + أعمل جدول جديد
            </button>
        </div>
        
        <div className="space-y-4">
            {tasks.map((task) => {
                const isBreak = task.subject.includes('استراحة') || task.subject.includes('Break');
                
                return (
                    <div key={task.id} className={`bg-white rounded-xl p-5 shadow-md flex flex-col md:flex-row items-center justify-between gap-4 border-2 transition-all ${task.isCompleted ? 'border-green-200 bg-green-50 opacity-75' : isBreak ? 'border-blue-200 bg-blue-50' : 'border-transparent hover:border-indigo-100'}`}>
                        <div className="flex-1 w-full">
                            <div className="flex items-center gap-3 mb-2">
                                <div className={`w-3 h-3 rounded-full ${task.isCompleted ? 'bg-green-500' : isBreak ? 'bg-blue-500' : 'bg-indigo-500'}`}></div>
                                <h3 className={`text-xl font-bold ${task.isCompleted ? 'line-through text-gray-500' : 'text-gray-900'} flex items-center gap-2`}>
                                    {isBreak && <Coffee size={20} className="text-blue-500"/>}
                                    {task.subject}
                                </h3>
                            </div>
                            <p className={`text-gray-600 mr-6 ${task.isCompleted ? 'line-through' : ''}`}>{task.description}</p>
                        </div>

                        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                            <div className={`text-2xl font-mono font-bold ${task.remainingSeconds < 600 ? 'text-red-500' : isBreak ? 'text-blue-600' : 'text-indigo-600'} bg-gray-100 px-4 py-2 rounded-lg`}>
                                {formatTime(task.remainingSeconds)}
                            </div>
                            
                            {!task.isCompleted && (
                                <div className="flex gap-2">
                                    <button onClick={() => toggleTimer(task.id)} className={`p-3 rounded-full text-white transition shadow-md ${task.isTimerRunning ? 'bg-yellow-500 hover:bg-yellow-600' : isBreak ? 'bg-blue-600 hover:bg-blue-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                                        {task.isTimerRunning ? <span className="font-bold text-sm">إيقاف</span> : <Play size={20} fill="currentColor" />}
                                    </button>
                                    <button onClick={() => completeTask(task.id)} className="p-3 bg-white border-2 border-green-500 text-green-600 rounded-full hover:bg-green-50 transition shadow-sm" title={isBreak ? "خلصت الراحة؟" : "خلصت!"}>
                                        <CheckCircle size={24} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
            {tasks.length === 0 && (
                <div className="text-center py-10 bg-white rounded-xl shadow-sm border border-gray-100">
                    <Calendar size={48} className="mx-auto text-gray-300 mb-3"/>
                    <p className="text-gray-500 text-lg">مفيش مهام حالياً</p>
                    <button onClick={() => setAppState(AppState.PLANNING)} className="mt-4 bg-indigo-100 text-indigo-700 px-6 py-2 rounded-full font-bold hover:bg-indigo-200 transition">
                        يلا نعمل جدول
                    </button>
                </div>
            )}
        </div>
      </main>

      <button onClick={() => setAppState(AppState.PLANNING)} className="fixed bottom-6 left-6 bg-indigo-900 text-white p-4 rounded-full shadow-2xl hover:bg-indigo-800 transition z-40 animate-pulse">
        <Calendar size={28} />
      </button>
    </div>
  );

  const renderStats = () => (
    <div className="min-h-screen bg-gray-50">
        <div className="bg-indigo-800 p-6 text-white rounded-b-3xl mb-6">
            <button onClick={() => setAppState(AppState.DASHBOARD)} className="mb-4 flex items-center gap-2 text-indigo-200 hover:text-white transition">
                ➡️ العودة للجدول
            </button>
            <h1 className="text-3xl font-bold mb-2">إنجازاتك يا بطل 🏆</h1>
            <p className="text-indigo-200">ذاكرت لحد دلوقتي: <span className="text-white font-bold text-2xl">{user?.totalStudyHours}</span> ساعة</p>
        </div>

        <div className="max-w-5xl mx-auto px-4 pb-12">
            {user && <StudyCharts user={user} />}

            <h2 className="text-2xl font-bold text-gray-800 mb-6 border-r-4 border-indigo-600 pr-3">ألقابك (Badges)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {BADGES.map((badge) => {
                    const isUnlocked = (user?.totalStudyHours || 0) >= badge.requiredHours;
                    return (
                        <div key={badge.id} className={`relative p-4 rounded-xl border-2 flex flex-col items-center text-center transition-all ${isUnlocked ? 'bg-white border-yellow-400 shadow-lg scale-105' : 'bg-gray-100 border-gray-200 opacity-60 grayscale'}`}>
                            <div className="text-4xl mb-2">{badge.icon}</div>
                            <h3 className="font-bold text-gray-800 mb-1">{badge.name}</h3>
                            <p className="text-xs text-gray-500">{badge.requiredHours} ساعة</p>
                            {!isUnlocked && <div className="absolute top-2 right-2 text-gray-400"><Lock size={16} /></div>}
                        </div>
                    )
                })}
            </div>
        </div>
    </div>
  );

  const renderProfile = () => (
    <div className="min-h-screen bg-gray-50 flex flex-col">
        <header className="bg-indigo-700 text-white p-6 shadow-lg">
            <button onClick={() => setAppState(AppState.DASHBOARD)} className="flex items-center gap-2 text-indigo-200 hover:text-white transition">
                ➡️ العودة للرئيسية
            </button>
        </header>
        
        <div className="flex-1 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl p-8 border border-gray-100">
                <div className="flex justify-center mb-6">
                    <div className="bg-indigo-100 p-6 rounded-full border-4 border-white shadow-md">
                        <UserCog size={56} className="text-indigo-600" />
                    </div>
                </div>
                
                <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">الملف الشخصي</h2>
                <p className="text-center text-gray-500 mb-8">بياناتك الشخصية هنا</p>
                
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-500 mb-1">البريد الإلكتروني (مقفول)</label>
                        <div className="p-4 bg-gray-100 rounded-xl text-gray-600 border border-gray-200 flex items-center gap-3">
                            <Lock size={18} className="text-gray-400" />
                            {user?.email}
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">اسم العرض</label>
                        <input 
                            type="text" 
                            className="w-full p-4 border-2 border-indigo-100 rounded-xl focus:border-indigo-500 outline-none transition text-lg"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-500 mb-1">إجمالي تعبك ومذاكرتك</label>
                        <div className="p-4 bg-green-50 rounded-xl text-green-800 border border-green-200 font-bold flex justify-between items-center">
                            <span>{user?.totalStudyHours} ساعة</span>
                            <Trophy size={20} className="text-yellow-500"/>
                        </div>
                    </div>

                    <button 
                        onClick={handleUpdateProfile}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl shadow-md transition flex items-center justify-center gap-2 mt-4"
                    >
                        <Save size={20} /> حفظ التغييرات
                    </button>

                    <div className="border-t border-gray-100 my-4 pt-4">
                        <button 
                            onClick={handleLogout}
                            className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-bold py-4 rounded-xl transition flex items-center justify-center gap-2"
                        >
                            <LogOut size={20} /> تسجيل الخروج
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );

  return (
    <>
      {showConfetti && <Confetti />}
      {appState === AppState.AUTH && renderAuth()}
      {appState === AppState.ONBOARDING && renderOnboarding()}
      {appState === AppState.BANNED && renderBanned()}
      {appState === AppState.PLANNING && renderPlanner()}
      {appState === AppState.DASHBOARD && renderDashboard()}
      {appState === AppState.STATS && renderStats()}
      {appState === AppState.PROFILE && renderProfile()}
    </>
  );
};

// --- ENTRY POINT ---
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Root element not found");
const root = createRoot(rootElement);
root.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);

export default App;
