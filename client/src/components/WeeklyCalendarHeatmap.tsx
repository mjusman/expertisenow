import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Clock, Calendar as CalendarIcon, CheckCircle2, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

export default function WeeklyCalendarHeatmap() {
  // State representing available slots: key = "Day-Hour", value = boolean
  const [availableSlots, setAvailableSlots] = useState<Record<string, boolean>>({});

  const { data: savedSlots = [], isLoading } = trpc.expertisenow.getMyAvailability.useQuery();
  const updateSlotMutation = trpc.expertisenow.updateAvailabilitySlot.useMutation();

  // Load saved availability from the backend into local state
  useEffect(() => {
    if (!savedSlots || savedSlots.length === 0) return;
    const loaded: Record<string, boolean> = {};
    for (const slot of savedSlots as any[]) {
      if (slot.isAvailable === 1) {
        loaded[`${slot.day}-${slot.hour}`] = true;
      }
    }
    setAvailableSlots(prev => ({ ...prev, ...loaded }));
  }, [savedSlots]);

  const toggleSlot = async (day: string, hour: string) => {
    const key = `${day}-${hour}`;
    const nextValue = !availableSlots[key] ? 1 : 0;
    // Optimistic update
    setAvailableSlots(prev => ({ ...prev, [key]: nextValue === 1 }));
    try {
      await updateSlotMutation.mutateAsync({ day, hour, isAvailable: nextValue });
      toast.success(`Updated availability for ${day} at ${hour}`);
    } catch (err: any) {
      // Revert on error
      setAvailableSlots(prev => ({ ...prev, [key]: nextValue !== 1 }));
      toast.error(err.message || "Failed to update availability");
    }
  };

  const activeCount = Object.values(availableSlots).filter(Boolean).length;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-600" />
            <span>Weekly Availability Heatmap</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Click time blocks to toggle your availability for 15-to-30 minute micro-consulting sessions.</p>
        </div>
        <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-xs font-semibold px-3 py-1">
          {isLoading ? "Loading..." : `${activeCount} Slots Active`}
        </Badge>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 text-sm">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          Loading your availability...
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[650px] grid grid-cols-8 gap-2 text-center text-xs">
            {/* Header row */}
            <div className="font-bold text-slate-400 py-2">Time</div>
            {DAYS.map(day => (
              <div key={day} className="font-bold text-slate-800 bg-slate-50 py-2 rounded-xl border border-slate-200/60">
                {day}
              </div>
            ))}

            {/* Hour rows */}
            {HOURS.map(hour => (
              <React.Fragment key={hour}>
                <div className="font-mono text-slate-500 py-3 flex items-center justify-center font-semibold">
                  {hour}
                </div>
                {DAYS.map(day => {
                  const key = `${day}-${hour}`;
                  const isAvailable = !!availableSlots[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleSlot(day, hour)}
                      disabled={updateSlotMutation.isPending}
                      className={`h-11 rounded-xl transition-all font-medium text-[11px] flex items-center justify-center border ${
                        isAvailable
                          ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm shadow-indigo-500/20'
                          : 'bg-slate-50 text-slate-400 border-slate-200/80 hover:bg-slate-100'
                      }`}
                    >
                      {isAvailable ? "Available" : "Off"}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
