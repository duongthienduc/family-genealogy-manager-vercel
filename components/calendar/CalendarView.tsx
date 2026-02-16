import React, { useState, useEffect } from 'react';
import { CeremonialEvent } from '../../types';
import * as familyService from '../../services/familyService';
import { useLanguage } from '../../contexts/LanguageContext';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus } from 'lucide-react';
import Button from '../ui/Button';
import EventModal from './EventModal';
import { Solar, Lunar } from 'lunar-javascript';

interface CalendarViewProps {
  isAdmin: boolean;
}

const CalendarView: React.FC<CalendarViewProps> = ({ isAdmin }) => {
  const { t } = useLanguage();
  const [currentLunarYear, setCurrentLunarYear] = useState<number>(new Date().getFullYear()); // Default to roughly current year
  const [events, setEvents] = useState<CeremonialEvent[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CeremonialEvent | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Initialize current lunar year based on current date
    const today = new Date();
    try {
        const solar = Solar.fromYmd(today.getFullYear(), today.getMonth() + 1, today.getDate());
        const lunar = Lunar.fromSolar(solar);
        setCurrentLunarYear(lunar.getYear());
    } catch (e) {
        console.error("Error initializing lunar date", e);
        // Fallback to simple solar year if library fails
        setCurrentLunarYear(today.getFullYear());
    }
    
    loadEvents();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await familyService.getEvents();
      setEvents(data);
    } catch (e) {
      console.error("Failed to load events", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (event: CeremonialEvent) => {
    setIsSaving(true);
    try {
      await familyService.saveEvent(event);
      await loadEvents();
      setIsModalOpen(false);
      setEditingEvent(null);
    } catch (e) {
      alert(t('toast.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('form.deleteEventConfirm'))) return;
    setIsSaving(true);
    try {
      await familyService.deleteEvent(id);
      await loadEvents();
      setIsModalOpen(false);
      setEditingEvent(null);
    } catch (e) {
      alert(t('toast.deleteError'));
    } finally {
      setIsSaving(false);
    }
  };

  // Group events by month
  const eventsByMonth = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    return {
      month,
      events: events.filter(e => {
        // Filter out if it has a specific year and it doesn't match current viewing year
        if (e.lunarYear && e.lunarYear !== currentLunarYear) return false;
        return e.lunarMonth === month;
      }).sort((a, b) => a.lunarDay - b.lunarDay)
    };
  });

  const getGregorianDateString = (lunarDay: number, lunarMonth: number, lunarYear: number) => {
    try {
      // Lunar.fromYmd(year, month, day)
      // Handles conversion. Note: assumes non-leap month unless specified, which fits our simple data model
      const lunar = Lunar.fromYmd(lunarYear, lunarMonth, lunarDay);
      const solar = lunar.getSolar();
      return `${solar.getDay()}/${solar.getMonth()}/${solar.getYear()}`;
    } catch (e) {
      return '?';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'ANNIVERSARY': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-800';
      case 'FESTIVAL': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800';
      default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'ANNIVERSARY': return t('calendar.type.anniversary');
      case 'FESTIVAL': return t('calendar.type.festival');
      default: return t('calendar.type.other');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-4">
           <Button variant="ghost" onClick={() => setCurrentLunarYear(p => p - 1)}>
             <ChevronLeft size={20} />
           </Button>
           <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
             <CalendarIcon className="text-blue-500" />
             {t('calendar.lunarYear')} {currentLunarYear}
           </h2>
           <Button variant="ghost" onClick={() => setCurrentLunarYear(p => p + 1)}>
             <ChevronRight size={20} />
           </Button>
        </div>
        
        {isAdmin && (
          <Button onClick={() => { setEditingEvent(null); setIsModalOpen(true); }}>
            <Plus size={18} className="mr-2" /> {t('btn.addEvent')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {eventsByMonth.map(({ month, events }) => (
          <div key={month} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col h-full">
            <div className="bg-slate-50 dark:bg-slate-700/50 p-3 border-b border-slate-100 dark:border-slate-700 font-semibold text-center text-slate-700 dark:text-slate-200">
              {t('calendar.lunarMonth')} {month}
            </div>
            <div className="p-3 flex-1 overflow-y-auto min-h-[120px] space-y-2">
              {events.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">
                  -
                </div>
              ) : (
                events.map(event => (
                  <div 
                    key={event.id} 
                    className={`p-2 rounded-lg border text-sm cursor-pointer transition-transform hover:scale-[1.02] ${getTypeColor(event.type)}`}
                    onClick={() => {
                       if (isAdmin) {
                         setEditingEvent(event);
                         setIsModalOpen(true);
                       }
                    }}
                  >
                    <div className="font-semibold flex justify-between items-start">
                      <span>{event.title}</span>
                      <span className="text-xs opacity-75 whitespace-nowrap ml-2">
                        {event.lunarDay}/{event.lunarMonth} (Âm)
                      </span>
                    </div>
                    
                    <div className="mt-1 flex justify-between items-center text-xs opacity-80">
                       <span>{getTypeLabel(event.type)}</span>
                       <span>
                         {t('calendar.gregorianDate')}: {getGregorianDateString(event.lunarDay, event.lunarMonth, currentLunarYear)}
                       </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      <EventModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
        initialData={editingEvent}
        isSaving={isSaving}
        isDeleting={isSaving}
      />
    </div>
  );
};

export default CalendarView;