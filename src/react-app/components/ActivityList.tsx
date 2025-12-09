import { useState } from "react";
import { Clock, Edit2, Trash2, Check, X } from "lucide-react";
import type { Activity } from "@/shared/types";

interface ActivityListProps {
  activities: Activity[];
  onActivityUpdated: () => void;
  onActivityDeleted: () => void;
}

export default function ActivityList({
  activities,
  onActivityUpdated,
  onActivityDeleted,
}: ActivityListProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<Activity>>({});

  const totalMinutes = activities.reduce((sum, a) => sum + a.duration_minutes, 0);
  const remainingMinutes = 1440 - totalMinutes;

  const handleEdit = (activity: Activity) => {
    setEditingId(activity.id);
    setEditData({
      activity_name: activity.activity_name,
      duration_minutes: activity.duration_minutes,
      category: activity.category || undefined,
      notes: activity.notes || undefined,
    });
  };

  const handleSave = async (id: number) => {
    try {
      const response = await fetch(`/api/activities/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });

      if (response.ok) {
        setEditingId(null);
        setEditData({});
        onActivityUpdated();
      }
    } catch (err) {
      console.error("Failed to update activity:", err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this activity?")) return;

    try {
      const response = await fetch(`/api/activities/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        onActivityDeleted();
      }
    } catch (err) {
      console.error("Failed to delete activity:", err);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const getCategoryColor = (category: string | null) => {
    const colors: Record<string, string> = {
      Work: "bg-blue-100 text-blue-800 border-blue-200",
      Exercise: "bg-green-100 text-green-800 border-green-200",
      Learning: "bg-purple-100 text-purple-800 border-purple-200",
      Social: "bg-pink-100 text-pink-800 border-pink-200",
      Entertainment: "bg-yellow-100 text-yellow-800 border-yellow-200",
      Sleep: "bg-indigo-100 text-indigo-800 border-indigo-200",
      Meals: "bg-orange-100 text-orange-800 border-orange-200",
      Commute: "bg-gray-100 text-gray-800 border-gray-200",
      Household: "bg-teal-100 text-teal-800 border-teal-200",
      Other: "bg-slate-100 text-slate-800 border-slate-200",
    };
    return colors[category || "Other"] || colors.Other;
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-100">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-800">Today's Activities</h2>
          <div className="text-right">
            <div className="text-sm text-gray-600">Total Time</div>
            <div className="text-2xl font-bold text-indigo-600">{formatDuration(totalMinutes)}</div>
            <div className="text-xs text-gray-500">
              {remainingMinutes} minutes remaining
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {activities.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No activities logged yet</p>
            <p className="text-gray-400 text-sm mt-2">Add your first activity to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div
                key={activity.id}
                className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-all"
              >
                {editingId === activity.id ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editData.activity_name || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, activity_name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        value={editData.duration_minutes || 0}
                        onChange={(e) =>
                          setEditData({ ...editData, duration_minutes: parseInt(e.target.value) })
                        }
                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                      <button
                        onClick={() => handleSave(activity.id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingId(null);
                          setEditData({});
                        }}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="font-semibold text-gray-800">{activity.activity_name}</h3>
                        <span
                          className={`px-3 py-1 text-xs font-medium rounded-full border ${getCategoryColor(
                            activity.category
                          )}`}
                        >
                          {activity.category || "Other"}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{formatDuration(activity.duration_minutes)}</span>
                        </span>
                        {activity.notes && (
                          <span className="text-gray-500 italic">{activity.notes}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(activity)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(activity.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
