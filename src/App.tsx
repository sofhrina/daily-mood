import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Legend, AreaChart, Area
} from 'recharts';
import { 
  format, 
  isSameDay, 
  parseISO, 
  subDays, 
  differenceInDays
} from 'date-fns';
import { enUS } from 'date-fns/locale';
import { 
  Heart, 
  Brain, 
  Compass, 
  Plus, 
  History, 
  TrendingUp, 
  Trash2,
  Smile,
  Frown,
  Meh,
  Trophy,
  CheckCircle2,
  BarChart3,
  BookOpen,
  Sparkles,
  Target,
  Search
} from 'lucide-react';
import { cn } from './lib/utils';
import { MoodEntry, STORAGE_KEY, Achievement, ACHIEVEMENTS_KEY, DailyTask, TASKS_KEY } from './types';

// --- Constants & Helpers ---

const DEFAULT_TASKS = [
  "Do one thing that makes you happy today",
  "Record three small moments of gratitude",
  "Focus on study or work for 45 minutes",
  "Send a warm message to someone you like",
  "Take 5 deep breaths and feel the peace"
];

const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: 'streak_3', title: 'Beginner', description: 'Log your mood for 3 consecutive days', icon: '🔥' },
  { id: 'streak_7', title: 'Persistent', description: 'Log your mood for 7 consecutive days', icon: '🌟' },
  { id: 'streak_30', title: 'Self-Disciplined', description: 'Log your mood for 30 consecutive days', icon: '👑' },
  { id: 'positive_vibes', title: 'Sunny Mindset', description: 'Average learning satisfaction > 8', icon: '☀️' },
  { id: 'zen_master', title: 'Zen Master', description: 'Average anxiety level < 3', icon: '🧘' },
  { id: 'love_expert', title: 'Full of Love', description: 'Average crush level > 7', icon: '💖' },
];

// --- Components ---

const MoodSlider = ({ 
  label, 
  value, 
  onChange, 
  icon: Icon, 
  colorClass,
  minLabel,
  maxLabel
}: { 
  label: string; 
  value: number; 
  onChange: (val: number) => void; 
  icon: any;
  colorClass: string;
  minLabel: string;
  maxLabel: string;
}) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className={cn("p-2 rounded-xl", colorClass)}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <span className="font-medium text-lg">{label}</span>
      </div>
      <span className="text-2xl font-serif font-bold">{value}</span>
    </div>
    <input
      type="range"
      min="0"
      max="10"
      step="1"
      value={value}
      onChange={(e) => onChange(parseInt(e.target.value))}
      className="w-full h-2 bg-garden-cream rounded-lg appearance-none cursor-pointer accent-garden-sage"
    />
    <div className="flex justify-between text-xs text-gray-400 font-medium uppercase tracking-wider">
      <span>{minLabel}</span>
      <span>{maxLabel}</span>
    </div>
  </div>
);

export default function App() {
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [showInput, setShowInput] = useState(false);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form State
  const [learning, setLearning] = useState(5);
  const [anxiety, setAnxiety] = useState(5);
  const [love, setLove] = useState(5);
  const [note, setNote] = useState('');
  const [events, setEvents] = useState('');

  // Load Data
  useEffect(() => {
    const savedEntries = localStorage.getItem(STORAGE_KEY);
    const savedAchievements = localStorage.getItem(ACHIEVEMENTS_KEY);
    const savedTasks = localStorage.getItem(TASKS_KEY);

    if (savedEntries) setEntries(JSON.parse(savedEntries));
    if (savedAchievements) setAchievements(JSON.parse(savedAchievements));
    
    // Initialize or load tasks
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    if (savedTasks) {
      const { date, tasks } = JSON.parse(savedTasks);
      if (date === todayStr) {
        setDailyTasks(tasks);
      } else {
        const newTasks = DEFAULT_TASKS.map((t, i) => ({ id: `task-${i}`, text: t, completed: false }));
        setDailyTasks(newTasks);
      }
    } else {
      const newTasks = DEFAULT_TASKS.map((t, i) => ({ id: `task-${i}`, text: t, completed: false }));
      setDailyTasks(newTasks);
    }
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
    localStorage.setItem(TASKS_KEY, JSON.stringify({
      date: format(new Date(), 'yyyy-MM-dd'),
      tasks: dailyTasks
    }));
  }, [entries, achievements, dailyTasks]);

  // Achievement Logic
  useEffect(() => {
    if (entries.length === 0) return;

    const newUnlocked: Achievement[] = [...achievements];
    let changed = false;

    // Streak Logic
    const sortedEntries = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    let streak = 0;
    let lastDate = new Date();
    
    for (const entry of sortedEntries) {
      const entryDate = parseISO(entry.date);
      const diff = differenceInDays(lastDate, entryDate);
      if (diff <= 1) {
        streak++;
        lastDate = entryDate;
      } else {
        break;
      }
    }

    const checkStreak = (id: string, threshold: number) => {
      if (streak >= threshold && !newUnlocked.find(a => a.id === id)) {
        const ach = ALL_ACHIEVEMENTS.find(a => a.id === id);
        if (ach) {
          newUnlocked.push({ ...ach, unlockedAt: new Date().toISOString() });
          changed = true;
        }
      }
    };

    checkStreak('streak_3', 3);
    checkStreak('streak_7', 7);
    checkStreak('streak_30', 30);

    // Average Logic
    const avg = (key: keyof MoodEntry) => entries.reduce((acc, e) => acc + (e[key] as number), 0) / entries.length;
    
    const checkAvg = (id: string, condition: boolean) => {
      if (condition && !newUnlocked.find(a => a.id === id)) {
        const ach = ALL_ACHIEVEMENTS.find(a => a.id === id);
        if (ach) {
          newUnlocked.push({ ...ach, unlockedAt: new Date().toISOString() });
          changed = true;
        }
      }
    };

    checkAvg('positive_vibes', avg('learning') >= 8);
    checkAvg('zen_master', avg('anxiety') <= 3);
    checkAvg('love_expert', avg('love') >= 7);

    if (changed) {
      setAchievements(newUnlocked);
    }
  }, [entries]);

  const handleAddEntry = () => {
    const newEntry: MoodEntry = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      learning,
      anxiety,
      love,
      note,
      events,
      completedTasks: dailyTasks.filter(t => t.completed).map(t => t.id)
    };
    
    const today = new Date();
    const filtered = entries.filter(e => !isSameDay(parseISO(e.date), today));
    setEntries([newEntry, ...filtered].sort((a, b) => b.date.localeCompare(a.date)));
    
    setShowInput(false);
    setNote('');
    setEvents('');
    setLearning(5);
    setAnxiety(5);
    setLove(5);
  };

  const toggleTask = (id: string) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const chartData = useMemo(() => {
    const now = new Date();
    let start: Date;
    let formatStr: string;

    if (timeRange === 'week') {
      start = subDays(now, 7);
      formatStr = 'EEE';
    } else if (timeRange === 'month') {
      start = subDays(now, 30);
      formatStr = 'MM/dd';
    } else {
      start = subDays(now, 365);
      formatStr = 'MMM';
    }

    const filtered = entries.filter(e => parseISO(e.date) >= start).reverse();
    
    if (timeRange === 'year') {
      const months: Record<string, { count: number, learning: number, anxiety: number, love: number }> = {};
      filtered.forEach(e => {
        const m = format(parseISO(e.date), 'MMM');
        if (!months[m]) months[m] = { count: 0, learning: 0, anxiety: 0, love: 0 };
        months[m].count++;
        months[m].learning += e.learning;
        months[m].anxiety += e.anxiety;
        months[m].love += e.love;
      });
      return Object.entries(months).map(([name, data]) => ({
        name,
        'Learning': Math.round(data.learning / data.count),
        'Anxiety': Math.round(data.anxiety / data.count),
        'Crush': Math.round(data.love / data.count)
      }));
    }

    return filtered.map(e => ({
      name: format(parseISO(e.date), formatStr, { locale: enUS }),
      'Learning': e.learning,
      'Anxiety': e.anxiety,
      'Crush': e.love
    }));
  }, [entries, timeRange]);

  const filteredEntries = useMemo(() => {
    if (!searchQuery) return entries;
    const q = searchQuery.toLowerCase();
    return entries.filter(e => 
      e.note.toLowerCase().includes(q) || 
      (e.events && e.events.toLowerCase().includes(q)) ||
      format(parseISO(e.date), 'yyyy-MM-dd').includes(q) ||
      format(parseISO(e.date), 'MMMM dd', { locale: enUS }).toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  const moodStatus = useMemo(() => {
    if (entries.length === 0) return { icon: Meh, text: "Start logging your mood today", color: "text-gray-400" };
    const latest = entries[0];
    const score = (latest.learning + (10 - latest.anxiety) + latest.love) / 3;
    if (score > 7) return { icon: Smile, text: "Great state today! Keep it up.", color: "text-garden-sage" };
    if (score < 4) return { icon: Frown, text: "Feeling a bit down? Give yourself a hug.", color: "text-garden-blush" };
    return { icon: Meh, text: "A steady day is also a blessing.", color: "text-blue-400" };
  }, [entries]);

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 py-8 md:py-12 space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="p-3 bg-garden-sage rounded-2xl shadow-lg shadow-garden-sage/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-garden-ink">Mood Space</h1>
          </motion.div>
          <p className="text-gray-500 font-medium tracking-wide">Record · Awareness · Growth</p>
        </div>
        
        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowInput(true)}
            className="flex items-center justify-center gap-2 bg-garden-sage text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-garden-sage/20 transition-all"
          >
            <Plus className="w-5 h-5" />
            Log Now
          </motion.button>
        </div>
      </header>

      {/* Main Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar: Status & Achievements & Tasks */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-400">
              <TrendingUp className="w-4 h-4" />
              Current Status
            </h3>
            <div className="flex flex-col items-center text-center py-4 space-y-3">
              <div className="relative">
                <motion.div
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 0.2, 0.5],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className={cn("absolute inset-0 rounded-full blur-xl", moodStatus.color.replace('text-', 'bg-'))}
                />
                <div className={cn("relative p-4 rounded-full bg-white shadow-inner z-10", moodStatus.color)}>
                  <moodStatus.icon className="w-12 h-12" />
                </div>
              </div>
              <p className="font-serif text-xl font-medium">{moodStatus.text}</p>
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-400">
              <Target className="w-4 h-4" />
              Daily Tasks
            </h3>
            <div className="space-y-3">
              {dailyTasks.map(task => (
                <button
                  key={task.id}
                  onClick={() => toggleTask(task.id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left group",
                    task.completed ? "bg-garden-sage/10 text-garden-sage" : "bg-garden-cream/30 text-gray-600 hover:bg-garden-cream/50"
                  )}
                >
                  <CheckCircle2 className={cn("w-5 h-5 shrink-0 transition-transform group-active:scale-90", task.completed ? "fill-garden-sage text-white" : "text-gray-300")} />
                  <span className={cn("text-sm font-medium", task.completed && "line-through opacity-70")}>{task.text}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-400">
              <Trophy className="w-4 h-4" />
              Achievements
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {ALL_ACHIEVEMENTS.map(ach => {
                const isUnlocked = achievements.find(a => a.id === ach.id);
                return (
                  <div 
                    key={ach.id} 
                    className={cn(
                      "aspect-square rounded-2xl flex items-center justify-center text-2xl transition-all relative group",
                      isUnlocked ? "bg-white shadow-md" : "bg-gray-100 opacity-30 grayscale"
                    )}
                  >
                    {ach.icon}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 p-2 bg-garden-ink text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-center">
                      <p className="font-bold">{ach.title}</p>
                      <p className="opacity-70">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Visualization */}
        <div className="lg:col-span-3 space-y-6">
          <div className="glass-card p-6 flex flex-col min-h-[450px]">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-400">
                <BarChart3 className="w-4 h-4" />
                Mood Trend Analysis
              </h3>
              <div className="flex bg-garden-cream/50 p-1 rounded-xl">
                {(['week', 'month', 'year'] as const).map(range => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={cn(
                      "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                      timeRange === range ? "bg-white shadow-sm text-garden-sage" : "text-gray-400 hover:text-gray-600"
                    )}
                  >
                    {range.charAt(0).toUpperCase() + range.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorLearning" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8ba888" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8ba888" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorAnxiety" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e8b4b8" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#e8b4b8" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorLove" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis hide domain={[0, 10]} />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '16px', 
                      border: 'none', 
                      boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                      padding: '12px'
                    }} 
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Area 
                    type="monotone" 
                    dataKey="Learning" 
                    stroke="#8ba888" 
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorLearning)"
                    activeDot={{ r: 6 }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Anxiety" 
                    stroke="#e8b4b8" 
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorAnxiety)"
                    activeDot={{ r: 6 }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Crush" 
                    stroke="#60a5fa" 
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorLove)"
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            {/* Insight */}
            <div className="mt-6 p-4 bg-garden-sage/5 rounded-2xl border border-garden-sage/10 flex items-center gap-3">
              <div className="p-2 bg-garden-sage/20 rounded-lg">
                <TrendingUp className="w-4 h-4 text-garden-sage" />
              </div>
              <p className="text-sm text-garden-ink/70">
                {chartData.length > 1 ? (
                  <>
                    Compared to the previous period, your positive emotion (Learning) increased by 
                    <span className="font-bold text-garden-sage mx-1">
                      {Math.max(0, chartData[chartData.length-1]['Learning'] - chartData[0]['Learning'])}
                    </span> 
                    points. Keep it up!
                  </>
                ) : "Record more data to get deep insights."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Diary Section */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-gray-400">
            <BookOpen className="w-4 h-4" />
            Mood Diary
          </h3>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text"
              placeholder="Search by keyword or date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-garden-sage/20 transition-all shadow-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEntries.length === 0 ? (
            <div className="md:col-span-3 py-20 text-center glass-card space-y-4">
              <div className="p-4 bg-gray-50 rounded-full w-fit mx-auto">
                <History className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-400 font-serif italic">No matching diary entries found...</p>
            </div>
          ) : (
            filteredEntries.map((entry) => (
              <motion.div
                layout
                key={entry.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card flex flex-col overflow-hidden group"
              >
                <div className="p-6 space-y-4 flex-1">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <p className="font-bold text-lg">{format(parseISO(entry.date), 'MMM dd', { locale: enUS })}</p>
                      <p className="text-xs text-gray-400 uppercase tracking-widest">
                        {format(parseISO(entry.date), 'yyyy · EEEE', { locale: enUS })}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <div className={cn("w-2 h-2 rounded-full", entry.learning > 7 ? "bg-garden-sage" : "bg-gray-200")} />
                      <div className={cn("w-2 h-2 rounded-full", entry.anxiety < 4 ? "bg-blue-400" : "bg-gray-200")} />
                      <div className={cn("w-2 h-2 rounded-full", entry.love > 7 ? "bg-garden-blush" : "bg-gray-200")} />
                    </div>
                  </div>

                  <div className="space-y-3">
                    {entry.events && (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">What Happened</p>
                        <p className="text-sm text-garden-ink font-medium">{entry.events}</p>
                      </div>
                    )}
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Inner Dialogue</p>
                      <p className="text-sm text-gray-600 italic leading-relaxed">
                        {entry.note || "No words left for this day..."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-garden-cream/20 border-t border-garden-cream/30 flex justify-between items-center">
                  <div className="flex gap-3">
                    <div className="flex items-center gap-1 text-[10px] font-bold text-garden-sage">
                      <Brain className="w-3 h-3" /> {entry.learning}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-garden-blush">
                      <Compass className="w-3 h-3" /> {entry.anxiety}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-blue-400">
                      <Heart className="w-3 h-3" /> {entry.love}
                    </div>
                  </div>
                  <button 
                    onClick={() => setEntries(entries.filter(e => e.id !== entry.id))}
                    className="p-2 text-gray-300 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Input Modal */}
      <AnimatePresence>
        {showInput && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowInput(false)}
              className="absolute inset-0 bg-garden-ink/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-garden-bg rounded-[2.5rem] shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="p-8 md:p-12 space-y-10">
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold">Log Today's Mood</h2>
                  <p className="text-gray-500">Being honest with yourself is the first step to getting better.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-8">
                    <MoodSlider 
                      label="Learning Satisfaction" 
                      value={learning} 
                      onChange={setLearning} 
                      icon={Brain}
                      colorClass="bg-garden-sage"
                      minLabel="Nothing"
                      maxLabel="Productive"
                    />
                    <MoodSlider 
                      label="Future Anxiety" 
                      value={anxiety} 
                      onChange={setAnxiety} 
                      icon={Compass}
                      colorClass="bg-garden-blush"
                      minLabel="Calm"
                      maxLabel="Anxious"
                    />
                    <MoodSlider 
                      label="Crush Level" 
                      value={love} 
                      onChange={setLove} 
                      icon={Heart}
                      colorClass="bg-blue-400"
                      minLabel="Still"
                      maxLabel="Flutter"
                    />
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-400 ml-1">What happened today?</label>
                      <textarea 
                        value={events}
                        onChange={(e) => setEvents(e.target.value)}
                        placeholder="Record specific events..."
                        className="w-full p-4 rounded-2xl bg-garden-cream/50 border-none focus:ring-2 focus:ring-garden-sage/50 min-h-[100px] resize-none transition-all text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-400 ml-1">Inner Thoughts</label>
                      <textarea 
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Write your inner dialogue..."
                        className="w-full p-4 rounded-2xl bg-garden-cream/50 border-none focus:ring-2 focus:ring-garden-sage/50 min-h-[100px] resize-none transition-all text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setShowInput(false)}
                    className="flex-1 py-4 rounded-2xl font-bold text-gray-500 hover:bg-gray-100 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleAddEntry}
                    className="flex-[2] py-4 rounded-2xl font-bold bg-garden-sage text-white shadow-lg shadow-garden-sage/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Save Entry
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="pt-12 pb-8 text-center space-y-2">
        <div className="flex items-center justify-center gap-2 text-garden-sage/40">
          <div className="h-px w-8 bg-current" />
          <Heart className="w-4 h-4 fill-current" />
          <div className="h-px w-8 bg-current" />
        </div>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">May you have a good mood every day</p>
      </footer>
    </div>
  );
}
