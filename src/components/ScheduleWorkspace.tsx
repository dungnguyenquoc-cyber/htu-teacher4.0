'use client';

import React, { useEffect, useState } from 'react';
import WorkspaceHeader from './WorkspaceHeader';
import type { ClientUser } from './HomeClient';

interface EventItem {
  id: string;
  title: string;
  type: string;
  startAt: string;
  endAt: string;
  location?: string | null;
}

interface SlotItem {
  id: string;
  weekday: number;
  periodNo: number;
  startTime: string;
  endTime: string;
  room?: string | null;
}

interface TaskItem {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueAt?: string | null;
}

interface FileItem {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export default function ScheduleWorkspace({ user }: { user: ClientUser }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);

  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evLocation, setEvLocation] = useState('');

  const [weekday, setWeekday] = useState(2);
  const [periodNo, setPeriodNo] = useState(1);
  const [room, setRoom] = useState('');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');

  const [fileNotice, setFileNotice] = useState('');

  const loadAll = async () => {
    const [eRes, sRes, tRes, fRes] = await Promise.all([
      fetch('/api/v1/events'),
      fetch('/api/v1/timetable'),
      fetch('/api/v1/tasks'),
      fetch('/api/v1/files'),
    ]);
    if (eRes.ok) setEvents((await eRes.json()).events || []);
    if (sRes.ok) setSlots((await sRes.json()).slots || []);
    if (tRes.ok) setTasks((await tRes.json()).tasks || []);
    if (fRes.ok) setFiles((await fRes.json()).files || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evStart) return;
    const start = new Date(evStart);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const res = await fetch('/api/v1/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: evTitle.trim(),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        location: evLocation || undefined,
      }),
    });
    if (res.ok) {
      setEvTitle('');
      setEvLocation('');
      loadAll();
    }
  };

  const deleteEvent = async (id: string) => {
    await fetch(`/api/v1/events/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const addSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/timetable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        weekday,
        periodNo,
        startTime: `0${6 + periodNo}:00`.slice(-5),
        endTime: `0${6 + periodNo}:45`.slice(-5),
        room: room || undefined,
      }),
    });
    if (res.ok) {
      setRoom('');
      loadAll();
    }
  };

  const deleteSlot = async (id: string) => {
    await fetch(`/api/v1/timetable/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch('/api/v1/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: taskTitle.trim(), priority: taskPriority }),
    });
    if (res.ok) {
      setTaskTitle('');
      loadAll();
    }
  };

  const toggleTaskDone = async (t: TaskItem) => {
    const nextStatus = t.status === 'done' ? 'todo' : 'done';
    await fetch(`/api/v1/tasks/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    loadAll();
  };

  const deleteTask = async (id: string) => {
    await fetch(`/api/v1/tasks/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileNotice('');
    const res = await fetch('/api/v1/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        originalName: f.name,
        mimeType: f.type || 'text/plain',
        sizeBytes: f.size || 1,
      }),
    });
    if (res.ok) {
      setFileNotice(`Đã ghi nhận tệp "${f.name}" vào kho cá nhân.`);
      loadAll();
    } else {
      const err = await res.json();
      setFileNotice(err.message || 'Không thể lưu tệp.');
    }
    e.target.value = '';
  };

  const deleteFile = async (id: string) => {
    await fetch(`/api/v1/files/${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <WorkspaceHeader user={user} />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Tasks */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">Công việc cá nhân</h2>
          <form onSubmit={addTask} className="flex gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Thêm công việc cần làm..."
              className="flex-grow px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'low' | 'normal' | 'high' | 'urgent')}
              className="px-2 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="normal">Bình thường</option>
              <option value="high">Cao</option>
              <option value="urgent">Khẩn</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
              + Thêm
            </button>
          </form>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {tasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm">
                  <input type="checkbox" checked={t.status === 'done'} onChange={() => toggleTaskDone(t)} />
                  <span className={t.status === 'done' ? 'line-through text-slate-400' : 'text-slate-800'}>
                    {t.title}
                  </span>
                </label>
                <button onClick={() => deleteTask(t.id)} className="text-xs text-slate-400 hover:text-red-600">
                  ✕
                </button>
              </div>
            ))}
            {tasks.length === 0 && <p className="text-xs text-slate-400">Chưa có công việc nào.</p>}
          </div>
        </section>

        {/* 2. Events */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">Lịch sự kiện & Họp</h2>
          <form onSubmit={addEvent} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Tên sự kiện..."
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              type="datetime-local"
              value={evStart}
              onChange={(e) => setEvStart(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
              + Đặt lịch
            </button>
          </form>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(ev.startAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                  </p>
                </div>
                <button onClick={() => deleteEvent(ev.id)} className="text-xs text-slate-400 hover:text-red-600">
                  ✕
                </button>
              </div>
            ))}
            {events.length === 0 && <p className="text-xs text-slate-400">Chưa có sự kiện nào.</p>}
          </div>
        </section>

        {/* 3. Timetable */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">Thời khóa biểu cá nhân</h2>
          <form onSubmit={addSlot} className="flex flex-wrap gap-2">
            <select
              value={weekday}
              onChange={(e) => setWeekday(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              {[2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>Thứ {d}</option>
              ))}
              <option value={8}>Chủ nhật</option>
            </select>
            <input
              type="number"
              min={1}
              max={10}
              value={periodNo}
              onChange={(e) => setPeriodNo(Number(e.target.value))}
              className="w-20 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              placeholder="Tiết"
            />
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Phòng / Lớp (VD: 8A - P.201)"
              className="flex-grow px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
              + Thêm tiết
            </button>
          </form>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {slots.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span>
                  <strong>{s.weekday === 8 ? 'Chủ nhật' : `Thứ ${s.weekday}`}</strong> · Tiết {s.periodNo} ({s.startTime}–{s.endTime}) {s.room ? `· ${s.room}` : ''}
                </span>
                <button onClick={() => deleteSlot(s.id)} className="text-slate-400 hover:text-red-600">✕</button>
              </div>
            ))}
            {slots.length === 0 && <p className="text-xs text-slate-400">Chưa có tiết dạy nào.</p>}
          </div>
        </section>

        {/* 4. Personal Files */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">Kho tệp cá nhân</h2>
            <label className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold cursor-pointer hover:bg-brand-700">
              + Ghi nhận tệp
              <input type="file" className="hidden" onChange={handleFileSelect} />
            </label>
          </div>
          {fileNotice && <p className="text-xs text-brand-700">{fileNotice}</p>}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="truncate pr-3">
                  <p className="font-semibold text-slate-800 truncate">{f.originalName}</p>
                  <p className="text-slate-500">{Math.round(f.sizeBytes / 1024)} KB · {f.mimeType}</p>
                </div>
                <button onClick={() => deleteFile(f.id)} className="text-slate-400 hover:text-red-600">✕</button>
              </div>
            ))}
            {files.length === 0 && <p className="text-xs text-slate-400">Chưa có tệp cá nhân nào.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
