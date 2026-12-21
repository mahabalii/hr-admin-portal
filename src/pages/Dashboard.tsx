import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

import {
  Users,
  BriefcaseBusiness,
  Building2,
  Clock,
} from "lucide-react";

import { getDashboardSummary } from "../services/dashboardService";

function Dashboard() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isActionUser =
    user?.role === "MAKER" || user?.role === "CHECKER";

  const [totalEmployees, setTotalEmployees] = useState(0);
  const [totalEmployeeTypes, setTotalEmployeeTypes] = useState(0);
  const [totalDepartments, setTotalDepartments] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchDashboardData = async () => {
      try {
        const response = await getDashboardSummary(user?.username);
        const data = response.data;

        if (!cancelled) {
          setTotalEmployees(data.totalEmployees ?? 0);
          setTotalEmployeeTypes(data.employeeTypes ?? 0);
          setTotalDepartments(data.departments ?? 0);
          setPendingRequests(
            isActionUser ? (data.pendingRequests ?? 0) : 0
          );
        }
      } catch (error) {
        console.error("Dashboard Summary API Error:", error);
      }
    };

    void fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [user?.username, isActionUser]);

  const cards = [
    {
      title: "Total Employees",
      value: totalEmployees,
      icon: Users,
    },
    {
      title: "Employee Types",
      value: totalEmployeeTypes,
      icon: BriefcaseBusiness,
    },
    {
      title: "Departments",
      value: totalDepartments,
      icon: Building2,
    },
    ...(isActionUser
      ? [
          {
            title: "Pending Requests",
            value: pendingRequests,
            icon: Clock,
          },
        ]
      : []),
  ];

  return (
    <div className="dashboard-home">
      <div className="dashboard-title">
        <h1>Dashboard</h1>
        <p>Welcome back, {user?.name}!</p>
      </div>

      <div className="dashboard-cards">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="dashboard-card" key={card.title}>
              <div className="card-info">
                <p>{card.title}</p>
                <h2>{card.value}</h2>
              </div>

              <div className="card-icon">
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Dashboard;