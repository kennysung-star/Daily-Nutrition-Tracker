import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Trash2, Plus, Save, CalendarDays, Utensils, Flame, Beef, Wheat, Droplets } from 'lucide-react';
import './style.css';

const STORAGE_KEY = 'daily_nutrition_tracker_v1';
const mealTypes = ['早餐', '午餐', '晚餐', '點心', '飲料', '其他'];
const defaultTargets = { calories: 2000, protein: 120, carbs: 220, fat: 60 };

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function emptyEntry() {
  return {
    id: crypto.randomUUID(),
    meal: '早餐',
    food: '',
    amount: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    note: '',
  };
}

function toNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function statusText(actual, target, unit = '') {
  if (!target) return '未設定';
  const ratio = actual / target;
  if (ratio < 0.8) return `不足 ${Math.round((target - actual) * 10) / 10}${unit}`;
  if (ratio > 1.15) return `偏高 ${Math.round((actual - target) * 10) / 10}${unit}`;
  return '接近目標';
}

function progressPercent(actual, target) {
  if (!target) return 0;
  return Math.min(120, Math.round((actual / target) * 100));
}

function ProgressBar({ actual, target }) {
  const pct = progressPercent(actual, target);
  return (
    <div className="progress-wrap">
      <div className="progress-bar" style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function DailyNutritionTracker() {
  const [date, setDate] = useState(todayString());
  const [goal, setGoal] = useState('減脂');
  const [weight, setWeight] = useState('');
  const [targets, setTargets] = useState(defaultTargets);
  const [entries, setEntries] = useState([emptyEntry()]);
  const [savedDays, setSavedDays] = useState({});
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setSavedDays(parsed.savedDays || {});
        const today = parsed.savedDays?.[todayString()];
        if (today) {
          setDate(todayString());
          setGoal(today.goal || '減脂');
          setWeight(today.weight || '');
          setTargets(today.targets || defaultTargets);
          setEntries(today.entries?.length ? today.entries : [emptyEntry()]);
        }
      }
    } catch (error) {
      console.error('Load failed', error);
    }
  }, []);

  useEffect(() => {
    const day = savedDays[date];
    if (day) {
      setGoal(day.goal || '減脂');
      setWeight(day.weight || '');
      setTargets(day.targets || defaultTargets);
      setEntries(day.entries?.length ? day.entries : [emptyEntry()]);
    } else {
      setEntries([emptyEntry()]);
      setWeight('');
      setGoal('減脂');
      setTargets(defaultTargets);
    }
  }, [date]);

  const totals = useMemo(() => {
    return entries.reduce(
      (sum, item) => ({
        calories: sum.calories + toNumber(item.calories),
        protein: sum.protein + toNumber(item.protein),
        carbs: sum.carbs + toNumber(item.carbs),
        fat: sum.fat + toNumber(item.fat),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [entries]);

  const grouped = useMemo(() => {
    return mealTypes
      .map((meal) => ({ meal, items: entries.filter((e) => e.meal === meal && e.food.trim()) }))
      .filter((g) => g.items.length > 0);
  }, [entries]);

  function updateEntry(id, key, value) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, [key]: value } : e)));
  }

  function addEntry(meal = '早餐') {
    setEntries((prev) => [...prev, { ...emptyEntry(), meal }]);
  }

  function removeEntry(id) {
    setEntries((prev) => (prev.length === 1 ? [emptyEntry()] : prev.filter((e) => e.id !== id)));
  }

  function saveDay() {
    const nextSavedDays = {
      ...savedDays,
      [date]: { date, goal, weight, targets, entries, totals, updatedAt: new Date().toISOString() },
    };
    setSavedDays(nextSavedDays);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedDays: nextSavedDays }));
    setSavedMessage('已儲存');
    setTimeout(() => setSavedMessage(''), 1800);
  }

  function clearDay() {
    setEntries([emptyEntry()]);
    setWeight('');
  }

  function exportJson() {
    const data = JSON.stringify({ savedDays: { ...savedDays, [date]: { date, goal, weight, targets, entries, totals } } }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nutrition-record-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const cards = [
    { label: '總熱量', value: totals.calories, target: targets.calories, unit: ' kcal', icon: Flame },
    { label: '蛋白質', value: totals.protein, target: targets.protein, unit: ' g', icon: Beef },
    { label: '碳水', value: totals.carbs, target: targets.carbs, unit: ' g', icon: Wheat },
    { label: '脂肪', value: totals.fat, target: targets.fat, unit: ' g', icon: Droplets },
  ];

  return (
    <main className="page">
      <section className="hero">
        <div>
          <div className="pill"><Utensils size={16} /> 每日飲食紀錄</div>
          <h1>卡路里與三大營養素追蹤表</h1>
          <p>每天輸入餐點，自動加總熱量、蛋白質、碳水與脂肪，並與你的每日目標比較。</p>
        </div>
        <div className="actions">
          <button className="primary" onClick={saveDay}><Save size={16} /> 儲存今天</button>
          <button onClick={exportJson}>匯出備份</button>
          <button onClick={clearDay}>清空</button>
        </div>
      </section>

      {savedMessage && <div className="toast">{savedMessage}</div>}

      <section className="grid setup">
        <div className="card">
          <h2><CalendarDays size={20} /> 基本資料</h2>
          <Field label="日期"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="目標">
            <select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option>減脂</option><option>維持</option><option>增肌</option>
            </select>
          </Field>
          <Field label="體重 kg"><input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="例如 78" /></Field>
        </div>

        <div className="card wide">
          <h2>每日目標設定</h2>
          <div className="target-grid">
            {[
              ['calories', '熱量 kcal'], ['protein', '蛋白質 g'], ['carbs', '碳水 g'], ['fat', '脂肪 g'],
            ].map(([key, label]) => (
              <Field label={label} key={key}>
                <input type="number" value={targets[key]} onChange={(e) => setTargets((prev) => ({ ...prev, [key]: toNumber(e.target.value) }))} />
              </Field>
            ))}
          </div>
          <p className="hint">建議：減脂時蛋白質可抓每公斤體重約 1.6–2.2g，再依活動量調整總熱量。</p>
        </div>
      </section>

      <section className="macro-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div className="card macro" key={card.label}>
              <div className="macro-title"><span>{card.label}</span><Icon size={20} /></div>
              <strong>{Math.round(card.value * 10) / 10}{card.unit}</strong>
              <ProgressBar actual={card.value} target={card.target} />
              <small>目標 {card.target}{card.unit}｜{statusText(card.value, card.target, card.unit)}</small>
            </div>
          );
        })}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>飲食明細</h2>
          <div className="meal-actions">
            {mealTypes.slice(0, 5).map((meal) => <button key={meal} onClick={() => addEntry(meal)}><Plus size={15} /> {meal}</button>)}
          </div>
        </div>

        <div className="entries">
          {entries.map((entry) => (
            <div className="entry" key={entry.id}>
              <select value={entry.meal} onChange={(e) => updateEntry(entry.id, 'meal', e.target.value)}>{mealTypes.map((m) => <option key={m}>{m}</option>)}</select>
              <input placeholder="食物名稱，例如 雞腿便當" value={entry.food} onChange={(e) => updateEntry(entry.id, 'food', e.target.value)} />
              <input placeholder="份量，例如 1份/半碗" value={entry.amount} onChange={(e) => updateEntry(entry.id, 'amount', e.target.value)} />
              <input type="number" placeholder="kcal" value={entry.calories} onChange={(e) => updateEntry(entry.id, 'calories', e.target.value)} />
              <input type="number" placeholder="蛋白g" value={entry.protein} onChange={(e) => updateEntry(entry.id, 'protein', e.target.value)} />
              <input type="number" placeholder="碳水g" value={entry.carbs} onChange={(e) => updateEntry(entry.id, 'carbs', e.target.value)} />
              <input type="number" placeholder="脂肪g" value={entry.fat} onChange={(e) => updateEntry(entry.id, 'fat', e.target.value)} />
              <input placeholder="備註" value={entry.note} onChange={(e) => updateEntry(entry.id, 'note', e.target.value)} />
              <button className="icon" onClick={() => removeEntry(entry.id)} aria-label="刪除"><Trash2 size={17} /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid bottom">
        <div className="card">
          <h2>今日摘要</h2>
          {grouped.length === 0 ? <p className="empty">尚未輸入飲食資料。</p> : grouped.map((group) => (
            <div className="summary" key={group.meal}>
              <h3>{group.meal}</h3>
              {group.items.map((item) => <p key={item.id}>• {item.food} {item.amount && `｜${item.amount}`}｜{toNumber(item.calories)} kcal｜P {toNumber(item.protein)}g / C {toNumber(item.carbs)}g / F {toNumber(item.fat)}g</p>)}
            </div>
          ))}
        </div>
        <div className="card">
          <h2>飲食評估</h2>
          <textarea readOnly value={`目標：${goal}\n體重：${weight || '未填'} kg\n\n熱量：${Math.round(totals.calories)} / ${targets.calories} kcal，${statusText(totals.calories, targets.calories, ' kcal')}\n蛋白質：${Math.round(totals.protein * 10) / 10} / ${targets.protein} g，${statusText(totals.protein, targets.protein, ' g')}\n碳水：${Math.round(totals.carbs * 10) / 10} / ${targets.carbs} g，${statusText(totals.carbs, targets.carbs, ' g')}\n脂肪：${Math.round(totals.fat * 10) / ${targets.fat} g，${statusText(totals.fat, targets.fat, ' g')}\n\n建議：若蛋白質不足，優先補雞胸、魚、蛋、豆腐或無糖高蛋白；若脂肪偏高，下一餐減少油炸、奶油、堅果與肥肉。`} />
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<DailyNutritionTracker />);
