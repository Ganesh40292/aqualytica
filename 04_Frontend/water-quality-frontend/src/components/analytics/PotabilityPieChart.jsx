import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

const PotabilityPieChart = ({ history = [] }) => {
  const isSafe = (p) => {
    const l = p?.toLowerCase();
    return l === "potable" || l === "within bis limit";
  };

  const withinBisCount = history.filter((h) => isSafe(h.prediction)).length;
  const aboveBisCount = history.length - withinBisCount;

  const data = [
    { name: "Within BIS Limit", value: withinBisCount, color: "#10b981" },
    { name: "Above BIS Limit", value: aboveBisCount, color: "#ef4444" }
  ];

  const isEmpty = history.length === 0;

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-none p-6 shadow-xl flex flex-col h-[340px]">
      <div>
        <h3 className="text-base font-bold text-slate-100">BIS Compliance Breakdown</h3>
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
          Proportion of samples within vs exceeding BIS IS 10500 limits
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center relative mt-4">
        {isEmpty ? (
          <div className="text-slate-500 text-sm font-semibold">No dataset history logged yet</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={5}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "#0f172a",
                  borderColor: "#1e293b",
                  borderRadius: "12px",
                  color: "#f8fafc"
                }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default PotabilityPieChart;

