import { AlertTriangle } from "lucide-react";

const alerts = [
  {
    title: "Phishing Email Detected",
    severity: "High",
    color: "bg-red-500",
  },
  {
    title: "Fake News Shared",
    severity: "Medium",
    color: "bg-yellow-500",
  },
  {
    title: "Malicious URL Blocked",
    severity: "Critical",
    color: "bg-red-600",
  },
];

const ThreatAlerts = () => {
  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6">

      <div className="mb-6 flex items-center gap-3">

        <AlertTriangle className="text-red-400"/>

        <h2 className="text-2xl font-bold text-slate-100">
          Threat Alerts
        </h2>

      </div>

      <div className="space-y-4">

        {alerts.map((alert) => (

          <div
            key={alert.title}
            className="flex items-center justify-between rounded-xl bg-[#111C33] p-4"
          >

            <div className="flex items-center gap-3">

              <div className={`h-3 w-3 rounded-full ${alert.color}`} />

              <p className="text-slate-100">

                {alert.title}

              </p>

            </div>

            <span className="text-sm text-[#94A3B8]">

              {alert.severity}

            </span>

          </div>

        ))}

      </div>

    </div>
  );
};

export default ThreatAlerts;























