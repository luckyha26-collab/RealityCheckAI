import {
  Newspaper,
  Link2,
  Mail,
  ScanFace,
} from "lucide-react";

const activities = [
  {
    icon: Newspaper,
    title: "News scanned",
    time: "5 min ago",
  },
  {
    icon: Link2,
    title: "URL checked",
    time: "12 min ago",
  },
  {
    icon: Mail,
    title: "Email analyzed",
    time: "25 min ago",
  },
  {
    icon: ScanFace,
    title: "Deepfake detected",
    time: "1 hour ago",
  },
];

const RecentActivity = () => {
  return (
    <div className="rounded-3xl border border-[#334155] bg-[#0F172A] p-6">

      <h2 className="mb-6 text-2xl font-bold text-slate-100">
        Recent Activity
      </h2>

      <div className="space-y-5">

        {activities.map((item) => {

          const Icon = item.icon;

          return (

            <div
              key={item.title}
              className="flex items-center gap-4"
            >

              <div className="rounded-xl bg-[#A78BFA]/20 p-3">

                <Icon className="text-[#A78BFA]"/>

              </div>

              <div>

                <p className="text-slate-100">

                  {item.title}

                </p>

                <p className="text-sm text-[#94A3B8]">

                  {item.time}

                </p>

              </div>

            </div>

          );

        })}

      </div>

    </div>
  );
};

export default RecentActivity;























