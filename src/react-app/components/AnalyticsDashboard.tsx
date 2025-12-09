import { useEffect, useState } from "react";
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js";
import { Pie, Bar } from "react-chartjs-2";
import { Calendar, TrendingUp } from "lucide-react";
import { format, subDays } from "date-fns";

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface AnalyticsData {
  categoryData: Array<{ category: string | null; total_minutes: number }>;
  dailyData: Array<{ date: string; total_minutes: number }>;
}

export default function AnalyticsDashboard() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [dateRange, setDateRange] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const endDate = format(new Date(), "yyyy-MM-dd");
      const startDate = format(subDays(new Date(), dateRange - 1), "yyyy-MM-dd");

      const response = await fetch(
        `/api/analytics?start_date=${startDate}&end_date=${endDate}`
      );
      const data = await response.json();
      setAnalyticsData(data);
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="text-center py-12 text-gray-500">
        Failed to load analytics data
      </div>
    );
  }

  const categoryColors = [
    "rgba(99, 102, 241, 0.8)",
    "rgba(168, 85, 247, 0.8)",
    "rgba(236, 72, 153, 0.8)",
    "rgba(59, 130, 246, 0.8)",
    "rgba(34, 197, 94, 0.8)",
    "rgba(251, 146, 60, 0.8)",
    "rgba(245, 158, 11, 0.8)",
    "rgba(148, 163, 184, 0.8)",
    "rgba(20, 184, 166, 0.8)",
    "rgba(139, 92, 246, 0.8)",
  ];

  const pieData = {
    labels: analyticsData.categoryData.map((d) => d.category || "Other"),
    datasets: [
      {
        data: analyticsData.categoryData.map((d) => d.total_minutes),
        backgroundColor: categoryColors,
        borderColor: categoryColors.map((c) => c.replace("0.8", "1")),
        borderWidth: 2,
      },
    ],
  };

  const barData = {
    labels: analyticsData.dailyData.map((d) => format(new Date(d.date), "MMM d")),
    datasets: [
      {
        label: "Minutes",
        data: analyticsData.dailyData.map((d) => d.total_minutes),
        backgroundColor: "rgba(99, 102, 241, 0.8)",
        borderColor: "rgba(99, 102, 241, 1)",
        borderWidth: 2,
        borderRadius: 8,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          padding: 15,
          font: {
            size: 12,
          },
        },
      },
    },
  };

  const barOptions = {
    ...chartOptions,
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  const totalMinutes = analyticsData.categoryData.reduce((sum, d) => sum + d.total_minutes, 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const avgMinutesPerDay = analyticsData.dailyData.length > 0 
    ? Math.round(analyticsData.dailyData.reduce((sum, d) => sum + d.total_minutes, 0) / analyticsData.dailyData.length)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center space-x-3">
          <TrendingUp className="w-8 h-8 text-indigo-600" />
          <span>Analytics Dashboard</span>
        </h1>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(Number(e.target.value))}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center space-x-3 mb-2">
            <Calendar className="w-6 h-6" />
            <h3 className="text-sm font-medium opacity-90">Total Time Tracked</h3>
          </div>
          <p className="text-4xl font-bold">{totalHours}h</p>
          <p className="text-sm opacity-75 mt-1">{totalMinutes} minutes</p>
        </div>

        <div className="bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center space-x-3 mb-2">
            <TrendingUp className="w-6 h-6" />
            <h3 className="text-sm font-medium opacity-90">Daily Average</h3>
          </div>
          <p className="text-4xl font-bold">{Math.floor(avgMinutesPerDay / 60)}h {avgMinutesPerDay % 60}m</p>
          <p className="text-sm opacity-75 mt-1">{avgMinutesPerDay} minutes/day</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center space-x-3 mb-2">
            <Calendar className="w-6 h-6" />
            <h3 className="text-sm font-medium opacity-90">Activities Logged</h3>
          </div>
          <p className="text-4xl font-bold">{analyticsData.categoryData.length}</p>
          <p className="text-sm opacity-75 mt-1">Categories tracked</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Time by Category</h2>
          <div className="h-80">
            {analyticsData.categoryData.length > 0 ? (
              <Pie data={pieData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                No data to display
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-6">Daily Activity</h2>
          <div className="h-80">
            {analyticsData.dailyData.length > 0 ? (
              <Bar data={barData} options={barOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                No data to display
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
